export const ENGINE_VERSION = "v3.0";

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

export type Sensitivity = {
  general: number;
  red_dot: number;
  scope_2x: number;
  scope_4x: number;
  sniper: number;
  free_look: number;
};

export type DevicePlatform = "ANDROID" | "IPHONE";
export type DataSource = "API" | "UPLOAD" | "VERIFIED" | "ESTIMATED";

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const slider = (n: number) => Math.round(clamp(n, 1, 200));

function chipsetScore(chipset: string | null, cpu: string | null): number | null {
  const s = `${chipset ?? ""} ${cpu ?? ""}`.toLowerCase();
  const sd = s.match(/snapdragon\s*(\d{3,4})/);
  if (sd) {
    const n = Number(sd[1]);
    return n >= 855 ? 88 : n >= 765 ? 74 : n >= 720 ? 66 : n >= 660 ? 55 : n >= 460 ? 40 : 30;
  }
  const dim = s.match(/dimensity\s*(\d{3,4})/);
  if (dim) {
    const n = Number(dim[1]);
    return n >= 9000 ? 94 : n >= 8000 ? 86 : n >= 1000 ? 72 : n >= 800 ? 64 : n >= 700 ? 55 : 45;
  }
  if (/apple\s*a1[5-9]|a1[5-9]\s*bionic/.test(s)) return 97;
  if (/bionic/.test(s)) return 85;
  const helio = s.match(/helio\s*([gp])\s*(\d{2})/);
  if (helio) {
    const n = Number(helio[2]);
    return helio[1] === "g" ? (n >= 95 ? 58 : n >= 85 ? 52 : n >= 70 ? 45 : 38) : 32;
  }
  const exynos = s.match(/exynos\s*(\d{3,4})/);
  if (exynos) {
    const n = Number(exynos[1]);
    return n >= 2100 ? 90 : n >= 1200 ? 72 : n >= 900 ? 58 : 42;
  }
  const unisoc = s.match(/unisoc[^\d]*(\d{3,4})/);
  if (unisoc) return Number(unisoc[1]) >= 700 ? 42 : 32;
  if (/tensor/.test(s)) return 85;
  return null;
}

function gpuScore(gpu: string | null, fallback: number | null): number | null {
  const s = (gpu ?? "").toLowerCase();
  const adreno = s.match(/adreno[^\d]*(\d{3})/);
  if (adreno) {
    const n = Number(adreno[1]);
    return n >= 740 ? 96 : n >= 730 ? 92 : n >= 660 ? 86 : n >= 640 ? 78 : n >= 618 ? 66 : n >= 610 ? 50 : n >= 505 ? 38 : 28;
  }
  const mali = s.match(/mali[^\d]*g(\d{2})/);
  if (mali) {
    const n = Number(mali[1]);
    return n >= 77 ? 90 : n >= 68 ? 80 : n >= 57 ? 66 : n >= 52 ? 55 : n >= 51 ? 44 : 34;
  }
  if (/apple gpu|a1[5-9]/.test(s)) return 95;
  if (/immortalis/.test(s)) return 93;
  return fallback;
}

function ramScore(ram: number | null) { return ram ? clamp((Math.min(ram, 16) / 12) * 100, 10, 100) : null; }
function refreshScore(hz: number | null) { return hz ? clamp(((hz - 60) / 84) * 100 + 30, 10, 100) : null; }
function touchScore(touch: number | null, refresh: number | null) {
  const hz = touch ?? (refresh ? refresh * 2 : null);
  return hz ? clamp(((hz - 60) / 420) * 100 + 25, 10, 100) : null;
}
function softwareScore(p: DeviceProfile) {
  const os = (p.os ?? "").toLowerCase();
  const android = os.match(/android\s*(\d{1,2})/);
  let score = android ? clamp((Number(android[1]) - 8) * 12 + 40, 20, 100) : /ios|ipados/.test(os) ? 90 : null;
  if (p.year) {
    const year = clamp((p.year - 2016) * 10 + 30, 20, 100);
    score = score == null ? year : (score + year) / 2;
  }
  return score;
}

export function deviceResponseScore(p: DeviceProfile, ramOverride: number | null, refreshOverride: number | null) {
  const refresh = refreshOverride ?? p.refresh_hz;
  const chip = chipsetScore(p.chipset, p.cpu);
  const values = [chip, gpuScore(p.gpu, chip), touchScore(p.touch_sampling_hz, refresh), refreshScore(refresh), ramScore(ramOverride ?? p.ram_gb), softwareScore(p)];
  const known = values.filter((v) => v != null).length;
  const [c, g, t, r, ram, sw] = values.map((v) => v ?? 50);
  const drs = Math.round(clamp(c * .30 + g * .20 + t * .25 + r * .10 + ram * .10 + sw * .05, 0, 100));
  return { drs, known };
}

export type CalibrationResult = {
  device: string;
  profile_data: DeviceProfile;
  drs: number;
  performance_class: "ENTRY" | "LOW" | "MID" | "HIGH" | "FLAGSHIP";
  sensitivity: Sensitivity;
  environment: { platform: DevicePlatform; refresh_hz: number | null };
  fps_recommendation: { recommended: "ENHANCED FPS"; note: string };
  aim_precision: "DEFAULT";
  suggested_dpi: number | null;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  confidence_score: number;
  data_source: DataSource;
  learned: boolean;
  reasons: string[];
  engine_version: string;
};

export function calibrate(input: {
  deviceLabel: string;
  profileData: DeviceProfile;
  platform: DevicePlatform;
  ramGb: number | null;
  refreshHz: number | null;
  learnedPattern?: Sensitivity | null;
  dataSource?: DataSource;
  engineVersion?: string;
}): CalibrationResult {
  const profile = { ...input.profileData, ram_gb: input.ramGb ?? input.profileData.ram_gb, refresh_hz: input.refreshHz ?? input.profileData.refresh_hz };
  const { drs, known } = deviceResponseScore(profile, input.ramGb, input.refreshHz);
  const performance_class = drs < 30 ? "ENTRY" : drs < 48 ? "LOW" : drs < 66 ? "MID" : drs < 84 ? "HIGH" : "FLAGSHIP";
  let sensitivity: Sensitivity;
  if (input.learnedPattern) sensitivity = { ...input.learnedPattern };
  else {
    const general = slider(200 - drs * .62);
    sensitivity = {
      general,
      red_dot: slider(general - (8 + drs * .035)),
      scope_2x: slider(general - (18 + drs * .055)),
      scope_4x: slider(general - (42 + drs * .075)),
      sniper: slider(105 - drs * .20),
      free_look: slider(70 - drs * .15),
    };
  }
  const confidence_score = Math.round(clamp(58 + known * 6 + (input.learnedPattern ? 18 : 0), 30, 96));
  const confidence = confidence_score >= 85 ? "HIGH" : confidence_score >= 65 ? "MEDIUM" : "LOW";
  return {
    device: input.deviceLabel.toUpperCase(), profile_data: profile, drs, performance_class, sensitivity,
    environment: { platform: input.platform, refresh_hz: profile.refresh_hz },
    fps_recommendation: { recommended: "ENHANCED FPS", note: "Enhanced FPS is the baseline. High sensitivity may be tested only when the device remains cool and stable; DRAG X does not guarantee FPS or headshots." },
    aim_precision: "DEFAULT", suggested_dpi: null, confidence, confidence_score,
    data_source: input.dataSource ?? "ESTIMATED", learned: Boolean(input.learnedPattern),
    reasons: [`Hardware response score: ${drs}/100`, `Verified hardware signals: ${known}/6`, "Device-specific sensitivity curve applied", ...(input.learnedPattern ? ["Learned pattern from successful device calibrations applied"] : [])],
    engine_version: input.engineVersion ?? ENGINE_VERSION,
  };
}
