/**
 * DRAG X calibration engine — deterministic and hardware-aware.
 * No randomness: identical input + identical engine version => identical output.
 */

export const ENGINE_VERSION = "v1.0";

export type PlayStyle = "BALANCED" | "RUSHER" | "DRAG HEADSHOT" | "ONE TAP" | "PVP" | "LONG RANGE";
export const PLAY_STYLES: PlayStyle[] = [
  "BALANCED",
  "RUSHER",
  "DRAG HEADSHOT",
  "ONE TAP",
  "PVP",
  "LONG RANGE",
];

export type SensProfile = "RANK" | "PVP" | "DRAG HEADSHOT";
export type PerformanceClass = "ENTRY" | "LOW" | "MID" | "HIGH" | "FLAGSHIP";
export type DataSource = "API" | "UPLOAD" | "VERIFIED" | "ESTIMATED";

export type DeviceProfile = {
  brand: string | null;
  model: string | null;
  ram_gb: number | null;
  chipset: string | null;
  cpu: string | null;
  gpu: string | null;
  resolution: string | null;
  refresh_hz: number | null;
  os: string | null;
  touch_sampling_hz: number | null;
  year: number | null;
};

export const EMPTY_PROFILE: DeviceProfile = {
  brand: null,
  model: null,
  ram_gb: null,
  chipset: null,
  cpu: null,
  gpu: null,
  resolution: null,
  refresh_hz: null,
  os: null,
  touch_sampling_hz: null,
  year: null,
};

export type Sensitivity = {
  general: number;
  red_dot: number;
  scope_2x: number;
  scope_4x: number;
  sniper: number;
  free_look: number;
};

export type CalibrationResult = {
  device: string;
  profile_data: DeviceProfile;
  performance_class: PerformanceClass;
  performance_score: number;
  profile: SensProfile;
  play_style: PlayStyle;
  sensitivity: Sensitivity;
  fps_recommendation: {
    recommended: "NORMAL FPS" | "ENHANCED FPS" | "HIGH FPS";
    options: string[];
    experimental_boost: boolean;
    note: string;
  };
  aim_precision: string;
  dpi_hint: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  confidence_score: number;
  data_source: DataSource;
  reasons: string[];
  engine_version: string;
  refinement: number;
};

const clamp = (v: number, min = 1, max = 200) => Math.max(min, Math.min(max, Math.round(v)));

/** Coarse chipset tier from the chipset/CPU string. Returns 0-100 or null when unknown. */
export function chipsetTier(chipset: string | null, cpu: string | null): number | null {
  const s = `${chipset ?? ""} ${cpu ?? ""}`.toLowerCase();
  if (!s.trim()) return null;
  const num = (re: RegExp) => {
    const m = s.match(re);
    return m?.[1] ? parseInt(m[1]!, 10) : null;
  };
  if (/snapdragon\s*8\s*(gen|elite)/.test(s)) return 96;
  if (/snapdragon\s*8\+/.test(s)) return 92;
  const sd = num(/snapdragon\s*(\d{3})/);
  if (sd !== null) {
    if (sd >= 855) return 88;
    if (sd >= 765) return 74;
    if (sd >= 720) return 66;
    if (sd >= 660) return 55;
    if (sd >= 460) return 40;
    return 30;
  }
  if (/apple\s*a1[5-9]|a1[5-9]\s*bionic/.test(s)) return 97;
  if (/bionic/.test(s)) return 85;
  const dim = num(/dimensity\s*(\d{3,4})/);
  if (dim !== null) {
    if (dim >= 9000) return 94;
    if (dim >= 8000) return 86;
    if (dim >= 1000) return 72;
    if (dim >= 800) return 64;
    if (dim >= 700) return 55;
    return 45;
  }
  const helio = s.match(/helio\s*([gpax])(\d{2})/);
  if (helio) {
    const letter = helio[1];
    const n = parseInt(helio[2]!, 10);
    if (letter === "g") return n >= 95 ? 58 : n >= 85 ? 52 : n >= 70 ? 45 : 38;
    return n >= 60 ? 40 : 32;
  }
  const exy = num(/exynos\s*(\d{3,4})/);
  if (exy !== null) return exy >= 2100 ? 90 : exy >= 1200 ? 72 : exy >= 900 ? 58 : 42;
  const uni = num(/unisoc[^\d]*(\d{3,4})/);
  if (uni !== null) return uni >= 700 ? 42 : 32;
  const tensor = /tensor/.test(s);
  if (tensor) return 85;
  return null;
}

export function performanceScore(p: DeviceProfile): { score: number; known: number } {
  let known = 0;
  const parts: Array<{ w: number; v: number }> = [];

  const tier = chipsetTier(p.chipset, p.cpu);
  if (tier !== null) {
    parts.push({ w: 40, v: tier });
    known++;
  }
  if (p.ram_gb) {
    const ramScore = Math.min(100, (Math.min(p.ram_gb, 16) / 12) * 100);
    parts.push({ w: 25, v: ramScore });
    known++;
  }
  if (p.refresh_hz) {
    const r = Math.min(100, ((p.refresh_hz - 60) / 84) * 100 + 45);
    parts.push({ w: 20, v: Math.max(30, r) });
    known++;
  }
  if (p.touch_sampling_hz) {
    const t = Math.min(100, ((p.touch_sampling_hz - 60) / 300) * 100 + 40);
    parts.push({ w: 15, v: Math.max(30, t) });
    known++;
  }
  if (parts.length === 0) return { score: 50, known: 0 };
  const totalW = parts.reduce((a, b) => a + b.w, 0);
  const score = parts.reduce((a, b) => a + b.w * b.v, 0) / totalW;
  return { score: Math.round(score), known };
}

export function classify(score: number): PerformanceClass {
  if (score < 30) return "ENTRY";
  if (score < 48) return "LOW";
  if (score < 66) return "MID";
  if (score < 84) return "HIGH";
  return "FLAGSHIP";
}

export function profileForStyle(style: PlayStyle): SensProfile {
  switch (style) {
    case "RUSHER":
    case "PVP":
      return "PVP";
    case "DRAG HEADSHOT":
    case "ONE TAP":
      return "DRAG HEADSHOT";
    default:
      return "RANK";
  }
}

const STYLE_ADJ: Record<PlayStyle, Partial<Record<keyof Sensitivity, number>>> = {
  BALANCED: {},
  RUSHER: { general: 12, red_dot: 10, scope_2x: 6, free_look: 8, scope_4x: -2, sniper: -4 },
  "DRAG HEADSHOT": { general: 16, red_dot: 14, scope_2x: 10, scope_4x: 4, sniper: -6, free_look: 6 },
  "ONE TAP": { general: 6, red_dot: 12, scope_2x: 8, scope_4x: 2, sniper: -8, free_look: 2 },
  PVP: { general: 10, red_dot: 12, scope_2x: 8, scope_4x: 0, sniper: -5, free_look: 6 },
  "LONG RANGE": { general: -8, red_dot: -4, scope_2x: 2, scope_4x: 8, sniper: 10, free_look: -6 },
};

/**
 * Hardware -> sensitivity mapping.
 * Weaker/slower panels need more travel per swipe, faster panels need less.
 */
export function calibrate(input: {
  deviceLabel: string;
  profileData: DeviceProfile;
  playStyle: PlayStyle;
  dataSource: DataSource;
  refinement?: number;
  engineVersion?: string;
}): CalibrationResult {
  const { deviceLabel, profileData: p, playStyle, dataSource } = input;
  const refinement = input.refinement ?? 0;
  const { score, known } = performanceScore(p);
  const cls = classify(score);
  const sensProfile = profileForStyle(playStyle);

  const refresh = p.refresh_hz ?? (cls === "FLAGSHIP" ? 120 : cls === "HIGH" ? 90 : 60);
  const touch = p.touch_sampling_hz ?? Math.round(refresh * 2);

  // Base curve: lower performance => higher raw sensitivity to compensate latency.
  const perfComp = (100 - score) * 0.30; // 0 .. 30
  const refreshComp = (120 - Math.min(refresh, 144)) * 0.18; // 0 .. ~11
  const touchComp = (360 - Math.min(touch, 360)) * 0.02; // 0 .. 6

  const base: Sensitivity = {
    general: 88 + perfComp + refreshComp + touchComp,
    red_dot: 82 + perfComp * 0.9 + refreshComp,
    scope_2x: 74 + perfComp * 0.8 + refreshComp * 0.8,
    scope_4x: 60 + perfComp * 0.7 + refreshComp * 0.6,
    sniper: 42 + perfComp * 0.5 + refreshComp * 0.4,
    free_look: 66 + perfComp * 0.6,
  };

  const profileAdj: Record<SensProfile, Partial<Record<keyof Sensitivity, number>>> = {
    RANK: { general: 0, sniper: 4, scope_4x: 4, free_look: -2 },
    PVP: { general: 8, red_dot: 8, free_look: 6, sniper: -4 },
    "DRAG HEADSHOT": { general: 12, red_dot: 10, scope_2x: 8, sniper: -6 },
  };

  const styleAdj = STYLE_ADJ[playStyle];
  const pAdj = profileAdj[sensProfile];
  const refineFactor = 1 + refinement * 0.06;

  const sensitivity: Sensitivity = {
    general: clamp((base.general + (styleAdj.general ?? 0) + (pAdj.general ?? 0)) * refineFactor),
    red_dot: clamp((base.red_dot + (styleAdj.red_dot ?? 0) + (pAdj.red_dot ?? 0)) * refineFactor),
    scope_2x: clamp((base.scope_2x + (styleAdj.scope_2x ?? 0) + (pAdj.scope_2x ?? 0)) * refineFactor),
    scope_4x: clamp((base.scope_4x + (styleAdj.scope_4x ?? 0) + (pAdj.scope_4x ?? 0)) * refineFactor),
    sniper: clamp((base.sniper + (styleAdj.sniper ?? 0) + (pAdj.sniper ?? 0)) * refineFactor),
    free_look: clamp((base.free_look + (styleAdj.free_look ?? 0) + (pAdj.free_look ?? 0)) * refineFactor),
  };

  // FPS recommendation from verified capability only.
  const recommended: "NORMAL FPS" | "ENHANCED FPS" | "HIGH FPS" =
    score >= 78 ? "HIGH FPS" : score >= 55 ? "ENHANCED FPS" : "NORMAL FPS";
  const experimental = score >= 84 && (p.refresh_hz ?? 60) >= 90;

  // Confidence from how much of the hardware profile is actually verified.
  let confidenceScore = 30 + known * 15;
  if (dataSource === "API" || dataSource === "VERIFIED") confidenceScore += 15;
  if (dataSource === "UPLOAD") confidenceScore += 10;
  if (dataSource === "ESTIMATED") confidenceScore -= 15;
  confidenceScore = Math.max(20, Math.min(94, confidenceScore));
  const confidence: "HIGH" | "MEDIUM" | "LOW" =
    confidenceScore >= 80 ? "HIGH" : confidenceScore >= 55 ? "MEDIUM" : "LOW";

  const reasons: string[] = [];
  if (p.refresh_hz) reasons.push(`${p.refresh_hz} Hz refresh rate detected`);
  if (p.chipset) reasons.push(`Chipset detected: ${p.chipset}`);
  if (p.ram_gb) reasons.push(`${p.ram_gb} GB RAM detected`);
  if (p.touch_sampling_hz) reasons.push(`${p.touch_sampling_hz} Hz touch sampling detected`);
  if (p.resolution) reasons.push(`Display resolution ${p.resolution}`);
  reasons.push(`Performance class calculated: ${cls}`);
  reasons.push(`${playStyle} play style selected`);
  reasons.push(`${sensProfile} sensitivity profile applied`);
  if (dataSource === "ESTIMATED")
    reasons.push("No verified hardware profile available — estimated calibration");
  if (refinement !== 0)
    reasons.push(`Refinement step ${refinement > 0 ? "+" : ""}${refinement} applied from your feedback`);

  return {
    device: deviceLabel,
    profile_data: p,
    performance_class: cls,
    performance_score: score,
    profile: sensProfile,
    play_style: playStyle,
    sensitivity,
    fps_recommendation: {
      recommended,
      options: ["NORMAL FPS", "ENHANCED FPS", "HIGH FPS"],
      experimental_boost: experimental,
      note: experimental
        ? "Experimental frame rate boost may be available on this hardware. Enable it only if your build of the game supports it; disable it if you see instability or heat."
        : "Keep the highest stable option your device sustains without thermal throttling.",
    },
    aim_precision:
      cls === "FLAGSHIP" || cls === "HIGH"
        ? "HIGH — low input latency headroom, small controlled swipes"
        : cls === "MID"
          ? "MEDIUM — balance swipe distance against frame pacing"
          : "CONTROLLED — favour slower, deliberate drags to absorb input latency",
    dpi_hint:
      cls === "FLAGSHIP" || cls === "HIGH" ? "Standard DPI, no scaling change needed" : "Reduce in-game graphics to Smooth for steadier aim response",
    confidence,
    confidence_score: confidenceScore,
    data_source: dataSource,
    reasons,
    engine_version: input.engineVersion ?? ENGINE_VERSION,
    refinement,
  };
}
