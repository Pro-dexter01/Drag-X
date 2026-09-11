/**
 * DRAG X DEVICE RESPONSE ALGORITHM V2
 * Deterministic and hardware-aware. No random generation:
 * identical input + identical engine version => identical output.
 */

export const ENGINE_VERSION = "v2.0";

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
export type DevicePlatform = "ANDROID" | "IPHONE";

export type ResponseTier =
  | "LOW_RESPONSE"
  | "LOWER_MID_RESPONSE"
  | "MID_RESPONSE"
  | "HIGH_RESPONSE"
  | "FLAGSHIP_RESPONSE";

export type ProfileShape = "A" | "B" | "C";

export type TestWeapon = "M1887" | "M1014" | "UMP" | "DESERT EAGLE";
export const TEST_WEAPONS: TestWeapon[] = ["M1887", "M1014", "UMP", "DESERT EAGLE"];
export type TestOutcome = "TOO SLOW" | "OVERSHOOTS" | "PERFECT" | "INCONSISTENT";
export const TEST_OUTCOMES: TestOutcome[] = ["TOO SLOW", "OVERSHOOTS", "PERFECT", "INCONSISTENT"];
export type WeaponTest = { weapon: TestWeapon; outcome: TestOutcome };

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

export type Environment = {
  platform: DevicePlatform;
  fps: string | null;
  aim_precision: string | null;
  smallest_width: number | null;
};

export type CalibrationResult = {
  device: string;
  profile_data: DeviceProfile;
  drs: number;
  drs_breakdown: {
    chipset: number;
    gpu: number;
    touch: number;
    refresh: number;
    ram: number;
    software: number;
  };
  response_tier: ResponseTier;
  profile_shape: ProfileShape;
  performance_class: PerformanceClass;
  performance_score: number;
  profile: SensProfile;
  play_style: PlayStyle;
  fingers: number;
  sensitivity: Sensitivity;
  environment: Environment;
  tests: WeaponTest[];
  fps_recommendation: {
    recommended: "NORMAL FPS" | "ENHANCED FPS" | "HIGH FPS";
    options: string[];
    experimental_boost: boolean;
    note: string;
  };
  aim_precision: string;
  suggested_dpi: number | null;
  dpi_hint: string | null;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  confidence_score: number;
  data_source: DataSource;
  learned: boolean;
  reasons: string[];
  engine_version: string;
  refinement: number;
  cached: boolean;
};

const clampNum = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const clampSlider = (v: number) => Math.round(clampNum(v, 1, 200));

/* ------------------------------------------------------------------ */
/* DRS components (0-100 each)                                          */
/* ------------------------------------------------------------------ */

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
  if (/tensor/.test(s)) return 85;
  return null;
}

/** GPU performance 0-100 from the GPU string, falling back to the chipset tier. */
export function gpuTier(gpu: string | null, chipsetScore: number | null): number | null {
  const s = (gpu ?? "").toLowerCase();
  if (s.trim()) {
    const adreno = s.match(/adreno[^\d]*(\d{3})/);
    if (adreno) {
      const n = parseInt(adreno[1]!, 10);
      if (n >= 740) return 96;
      if (n >= 730) return 92;
      if (n >= 660) return 86;
      if (n >= 640) return 78;
      if (n >= 618) return 66;
      if (n >= 610) return 50;
      if (n >= 505) return 38;
      return 28;
    }
    const mali = s.match(/mali[^\d]*g(\d{2})/);
    if (mali) {
      const n = parseInt(mali[1]!, 10);
      if (n >= 77) return 90;
      if (n >= 68) return 80;
      if (n >= 57) return 66;
      if (n >= 52) return 55;
      if (n >= 51) return 44;
      return 34;
    }
    if (/apple gpu|a1[5-9]/.test(s)) return 95;
    if (/powervr/.test(s)) return 40;
    if (/immortalis/.test(s)) return 93;
  }
  return chipsetScore;
}

/** Touch response 0-100 from touch sampling rate (falls back to refresh rate). */
export function touchResponseScore(touchHz: number | null, refreshHz: number | null): number | null {
  const hz = touchHz ?? (refreshHz ? refreshHz * 2 : null);
  if (!hz) return null;
  return clampNum(((hz - 60) / 420) * 100 + 25, 10, 100);
}

export function refreshScore(refreshHz: number | null): number | null {
  if (!refreshHz) return null;
  return clampNum(((refreshHz - 60) / 84) * 100 + 30, 10, 100);
}

export function ramScore(ramGb: number | null): number | null {
  if (!ramGb) return null;
  return clampNum((Math.min(ramGb, 16) / 12) * 100, 10, 100);
}

/** Software optimization from OS/release year — newer builds schedule input better. */
export function softwareScore(p: DeviceProfile): number | null {
  const year = p.year;
  const os = (p.os ?? "").toLowerCase();
  const androidMatch = os.match(/android\s*(\d{1,2})/);
  let score: number | null = null;
  if (androidMatch) {
    const v = parseInt(androidMatch[1]!, 10);
    score = clampNum((v - 8) * 12 + 40, 20, 100);
  } else if (/ios|ipados/.test(os)) {
    score = 90;
  }
  if (year) {
    const byYear = clampNum((year - 2016) * 10 + 30, 20, 100);
    score = score === null ? byYear : (score + byYear) / 2;
  }
  return score;
}

export type DrsBreakdown = CalibrationResult["drs_breakdown"];

/** Device Response Score 0-100. Unknown components fall back to a neutral 50. */
export function deviceResponseScore(p: DeviceProfile): { drs: number; breakdown: DrsBreakdown; known: number } {
  const chip = chipsetTier(p.chipset, p.cpu);
  const gpu = gpuTier(p.gpu, chip);
  const touch = touchResponseScore(p.touch_sampling_hz, p.refresh_hz);
  const refresh = refreshScore(p.refresh_hz);
  const ram = ramScore(p.ram_gb);
  const software = softwareScore(p);

  const known = [chip, gpu, touch, refresh, ram, software].filter((v) => v !== null).length;
  const breakdown: DrsBreakdown = {
    chipset: Math.round(chip ?? 50),
    gpu: Math.round(gpu ?? 50),
    touch: Math.round(touch ?? 50),
    refresh: Math.round(refresh ?? 50),
    ram: Math.round(ram ?? 50),
    software: Math.round(software ?? 50),
  };

  const drs =
    breakdown.chipset * 0.3 +
    breakdown.gpu * 0.2 +
    breakdown.touch * 0.25 +
    breakdown.refresh * 0.1 +
    breakdown.ram * 0.1 +
    breakdown.software * 0.05;

  return { drs: Math.round(clampNum(drs, 0, 100)), breakdown, known };
}

/* ------------------------------------------------------------------ */
/* Tiers + profile shapes                                              */
/* ------------------------------------------------------------------ */

export const TIERS: Array<{
  tier: ResponseTier;
  min: number;
  max: number;
  general: [number, number];
  shape: ProfileShape;
  label: string;
}> = [
  { tier: "LOW_RESPONSE", min: 0, max: 35, general: [190, 200], shape: "A", label: "LOW RESPONSE" },
  { tier: "LOWER_MID_RESPONSE", min: 36, max: 55, general: [175, 195], shape: "A", label: "LOWER MID RESPONSE" },
  { tier: "MID_RESPONSE", min: 56, max: 70, general: [155, 190], shape: "B", label: "MID RESPONSE" },
  { tier: "HIGH_RESPONSE", min: 71, max: 85, general: [140, 175], shape: "B", label: "HIGH RESPONSE" },
  { tier: "FLAGSHIP_RESPONSE", min: 86, max: 100, general: [120, 155], shape: "C", label: "FLAGSHIP RESPONSE" },
];

export function tierForDrs(drs: number) {
  return TIERS.find((t) => drs >= t.min && drs <= t.max) ?? TIERS[2]!;
}

/** Reference slider patterns per profile shape (general, red dot, 2x, 4x, sniper, free look). */
export const SHAPE_PATTERNS: Record<ProfileShape, Sensitivity> = {
  // A — aggressive close range
  A: { general: 200, red_dot: 190, scope_2x: 165, scope_4x: 155, sniper: 75, free_look: 125 },
  // B — balanced
  B: { general: 190, red_dot: 119, scope_2x: 181, scope_4x: 105, sniper: 24, free_look: 157 },
  // C — flagship controlled
  C: { general: 135, red_dot: 150, scope_2x: 140, scope_4x: 125, sniper: 165, free_look: 200 },
};

const STYLE_MODIFIERS: Record<PlayStyle, Partial<Sensitivity>> = {
  BALANCED: {},
  RUSHER: { general: 3, red_dot: 3, scope_2x: 1 },
  "LONG RANGE": { general: -3, red_dot: -2, scope_2x: -1, scope_4x: -1, sniper: 3 },
  "DRAG HEADSHOT": { general: 4, red_dot: 3, scope_2x: 2, sniper: -2 },
  "ONE TAP": { general: 2, red_dot: 4, scope_2x: 2, sniper: -3 },
  PVP: { general: 3, red_dot: 3, scope_2x: 1, free_look: 2 },
};

const MAX_MODIFIER = 5;

function fingerModifier(fingers: number): Partial<Sensitivity> {
  if (fingers <= 2) return { general: 2, red_dot: 2 };
  if (fingers === 3) return { general: 1, red_dot: 1 };
  if (fingers >= 5) return { general: -1, red_dot: -1 };
  return {};
}

const KEYS: Array<keyof Sensitivity> = ["general", "red_dot", "scope_2x", "scope_4x", "sniper", "free_look"];

function addCapped(base: Sensitivity, deltas: Array<Partial<Sensitivity>>): Sensitivity {
  const out = { ...base };
  for (const key of KEYS) {
    const total = deltas.reduce((sum, d) => sum + (d[key] ?? 0), 0);
    out[key] = clampSlider(out[key] + clampNum(total, -MAX_MODIFIER, MAX_MODIFIER));
  }
  return out;
}

/** Calibration test adjustments per the DRAG X test protocol. */
export function testAdjustments(tests: WeaponTest[]): { delta: Partial<Sensitivity>; perfect: number } {
  let general = 0;
  let red_dot = 0;
  let perfect = 0;
  tests.forEach((t, index) => {
    switch (t.outcome) {
      case "TOO SLOW":
        general += 3;
        red_dot += 2;
        break;
      case "OVERSHOOTS":
        general -= 3;
        red_dot -= 2;
        break;
      case "INCONSISTENT":
        general += index % 2 === 0 ? 1 : -1;
        red_dot += index % 2 === 0 ? 1 : -1;
        break;
      case "PERFECT":
        perfect += 1;
        break;
    }
  });
  return { delta: { general, red_dot }, perfect };
}

/** Confidence ladder: 50% baseline rising with each completed calibration test. */
export function confidenceForTests(tests: WeaponTest[]): number {
  const ladder = [50, 65, 75, 85, 92];
  const completed = Math.min(tests.length, 4);
  let score = ladder[completed]!;
  const perfect = tests.filter((t) => t.outcome === "PERFECT").length;
  if (completed === 4 && perfect >= 3) score = perfect === 4 ? 98 : 95;
  return score;
}

export function classify(drs: number): PerformanceClass {
  if (drs < 30) return "ENTRY";
  if (drs < 48) return "LOW";
  if (drs < 66) return "MID";
  if (drs < 84) return "HIGH";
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

/* ------------------------------------------------------------------ */
/* Main entry                                                          */
/* ------------------------------------------------------------------ */

export type CalibrateInput = {
  deviceLabel: string;
  profileData: DeviceProfile;
  platform: DevicePlatform;
  playStyle: PlayStyle;
  dataSource: DataSource;
  cached?: boolean;
  fingers?: number;
  fps?: string | null;
  aimPrecision?: string | null;
  smallestWidth?: number | null;
  tests?: WeaponTest[];
  /** Learned pattern from the community database, overrides generic estimates. */
  learnedPattern?: Sensitivity | null;
  refinement?: number;
  engineVersion?: string;
};

export function calibrate(input: CalibrateInput): CalibrationResult {
  const { deviceLabel, profileData: p, platform, playStyle, dataSource } = input;
  const refinement = input.refinement ?? 0;
  const fingers = clampNum(input.fingers ?? 4, 1, 6);
  const tests = input.tests ?? [];

  const { drs, breakdown, known } = deviceResponseScore(p);
  const tier = tierForDrs(drs);
  const shape = tier.shape;

  // general = 210 - (DRS x 0.80), clamped 120-200 then held inside the tier band.
  const rawGeneral = 210 - drs * 0.8;
  const general = Math.round(clampNum(clampNum(rawGeneral, 120, 200), tier.general[0], tier.general[1]));

  // Remaining sliders follow the tier's reference shape, scaled to the computed general.
  const pattern = SHAPE_PATTERNS[shape];
  const ratio = general / pattern.general;
  let base: Sensitivity = {
    general,
    red_dot: clampSlider(pattern.red_dot * ratio),
    scope_2x: clampSlider(pattern.scope_2x * ratio),
    scope_4x: clampSlider(pattern.scope_4x * ratio),
    sniper: clampSlider(pattern.sniper * ratio),
    free_look: clampSlider(pattern.free_look * ratio),
  };

  // Known-device learning data overrides generic estimates.
  const learned = Boolean(input.learnedPattern);
  if (input.learnedPattern) base = { ...input.learnedPattern };

  // Environment data influences the result by at most +/-5.
  const envDelta: Partial<Sensitivity> = {};
  const fpsText = (input.fps ?? "").toUpperCase();
  if (fpsText.includes("HIGH") || fpsText.includes("90") || fpsText.includes("120")) envDelta.general = -2;
  else if (fpsText.includes("NORMAL") || fpsText.includes("30")) envDelta.general = 2;
  const aim = (input.aimPrecision ?? "").toUpperCase();
  if (aim.includes("HIGH")) envDelta.red_dot = -2;
  else if (aim.includes("LOW")) envDelta.red_dot = 2;
  const androidWidth = platform === "ANDROID" ? (input.smallestWidth ?? null) : null;
  if (androidWidth && androidWidth >= 411) envDelta.free_look = -2;

  const { delta: testDelta, perfect } = testAdjustments(tests);

  let sensitivity = addCapped(base, [
    STYLE_MODIFIERS[playStyle],
    fingerModifier(fingers),
    envDelta,
    testDelta,
    { general: refinement * 2, red_dot: refinement * 2 },
  ]);

  // Low Android display density widens the effective field of view. Apply a
  // deterministic proportional boost to every slider, capped at +15% at 200.
  const lowDpiBoost =
    androidWidth !== null && androidWidth < 320
      ? clampNum(((320 - androidWidth) / 120) * 0.15, 0, 0.15)
      : 0;
  if (lowDpiBoost > 0) {
    sensitivity = Object.fromEntries(
      KEYS.map((key) => [
        key,
        clampSlider(Math.max(sensitivity[key] + 1, sensitivity[key] * (1 + lowDpiBoost))),
      ]),
    ) as Sensitivity;
  }

  const cls = classify(drs);
  const sensProfile = profileForStyle(playStyle);

  const recommended: "NORMAL FPS" | "ENHANCED FPS" | "HIGH FPS" =
    drs >= 78 ? "HIGH FPS" : drs >= 55 ? "ENHANCED FPS" : "NORMAL FPS";
  const experimental = drs >= 84 && (p.refresh_hz ?? 60) >= 90;

  // Confidence blends the test ladder with how much hardware data is verified.
  let confidenceScore = confidenceForTests(tests);
  if (dataSource === "ESTIMATED") confidenceScore -= 12;
  if (dataSource === "UPLOAD" || dataSource === "VERIFIED") confidenceScore += 3;
  if (known <= 2) confidenceScore -= 6;
  if (learned) confidenceScore += 4;
  confidenceScore = Math.round(clampNum(confidenceScore, 30, 98));
  const confidence: "HIGH" | "MEDIUM" | "LOW" =
    confidenceScore >= 85 ? "HIGH" : confidenceScore >= 65 ? "MEDIUM" : "LOW";

  const reasons: string[] = [];
  reasons.push(`Device Response Score: ${drs}/100 (${tier.label})`);
  if (p.chipset) reasons.push(`Chipset detected: ${p.chipset} (${breakdown.chipset}/100)`);
  if (p.gpu) reasons.push(`GPU detected: ${p.gpu} (${breakdown.gpu}/100)`);
  if (p.touch_sampling_hz) reasons.push(`${p.touch_sampling_hz} Hz touch sampling (${breakdown.touch}/100)`);
  if (p.refresh_hz) reasons.push(`${p.refresh_hz} Hz display refresh`);
  if (p.ram_gb) reasons.push(`${p.ram_gb} GB RAM stability`);
  reasons.push(`Profile shape ${shape} applied`);
  reasons.push(`${playStyle} play style modifier applied`);
  reasons.push(`${fingers}-finger control setup`);
  if (tests.length) reasons.push(`${tests.length} weapon calibration test(s) applied, ${perfect} perfect`);
  if (lowDpiBoost > 0) reasons.push(`Low-DPI Android adjustment: +${Math.round(lowDpiBoost * 100)}% across all sensitivity sliders`);
  if (learned) reasons.push("Known-device pattern from the DRAG X learning database applied");
  if (dataSource === "ESTIMATED") reasons.push("No verified hardware profile available — response estimated");
  if (refinement !== 0) reasons.push(`Refinement step ${refinement > 0 ? "+" : ""}${refinement} applied`);

  return {
    device: deviceLabel,
    profile_data: p,
    drs,
    drs_breakdown: breakdown,
    response_tier: tier.tier,
    profile_shape: shape,
    performance_class: cls,
    performance_score: drs,
    profile: sensProfile,
    play_style: playStyle,
    fingers,
    sensitivity,
    environment: {
      platform,
      fps: input.fps ?? null,
      aim_precision: input.aimPrecision ?? null,
      smallest_width: androidWidth,
    },
    tests,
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
    suggested_dpi: androidWidth === null ? null : Math.max(320, Math.min(480, androidWidth)),
    dpi_hint:
      androidWidth === null
        ? null
        : androidWidth < 320
          ? "A low-DPI sensitivity boost was applied. Suggested DPI is 320 for a steadier baseline."
          : "Keep this Android display setting stable while testing the calibration.",
    confidence,
    confidence_score: confidenceScore,
    data_source: dataSource,
    learned,
    reasons,
    engine_version: input.engineVersion ?? ENGINE_VERSION,
    refinement,
    cached: input.cached ?? false,
  };
}
