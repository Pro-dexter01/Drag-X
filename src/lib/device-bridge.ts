import type { DeviceProfile } from "./engine-v3";

export type RawDeviceProfile = {
  schemaVersion: 1;
  collectedAt: string;
  device: {
    manufacturer: string | null;
    model: string | null;
    brand: string | null;
    androidVersion: string | null;
    sdkInt: number | null;
    buildFingerprint: string | null;
    supportedAbis: string[];
  };
  memory: {
    totalRamBytes: number | null;
    availableRamBytes: number | null;
    lowMemory: boolean | null;
  };
  cpu: {
    hardware: string | null;
    cores: number | null;
    supportedAbis: string[];
    cpuInfo: string | null;
  };
  gpu: {
    renderer: string | null;
    vendor: string | null;
    glVersion: string | null;
  };
  display: {
    widthPx: number | null;
    heightPx: number | null;
    nativeWidthPx: number | null;
    nativeHeightPx: number | null;
    densityDpi: number | null;
    density: number | null;
    refreshRateHz: number | null;
    supportedRefreshRatesHz: number[];
    smallestScreenWidthDp: number | null;
    pixelRatio: number | null;
  };
  performance: {
    thermalStatus: number | null;
    thermalStatusName: string | null;
    thermalHeadroom: number | null;
    sustainedPerformanceMode: boolean | null;
    appRequestedGameMode: number | null;
  };
  capabilities: Record<string, boolean>;
};

export type NormalizedDeviceBridge = {
  profile: DeviceProfile;
  rawSignals: {
    refresh_rates_hz: number[];
    density_dpi: number | null;
    smallest_width_dp: number | null;
    thermal_status: string | null;
    thermal_headroom: number | null;
    gpu_renderer: string | null;
    gpu_vendor: string | null;
    cpu_hardware: string | null;
    supported_abis: string[];
    total_ram_gb: number | null;
    available_ram_gb: number | null;
  };
  verifiedFieldCount: number;
  confidence: "HIGH" | "MEDIUM" | "LOW";
};

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function text(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function clampRefresh(v: unknown): number | null {
  return finite(v) && v >= 30 && v <= 240 ? Math.round(v) : null;
}

export function normalizeDeviceBridge(raw: RawDeviceProfile): NormalizedDeviceBridge {
  const width = finite(raw.display.widthPx) ? Math.round(raw.display.widthPx) : null;
  const height = finite(raw.display.heightPx) ? Math.round(raw.display.heightPx) : null;
  const resolution = width && height ? `${width}×${height}` : null;
  const nativeWidth = finite(raw.display.nativeWidthPx) ? Math.round(raw.display.nativeWidthPx) : null;
  const nativeHeight = finite(raw.display.nativeHeightPx) ? Math.round(raw.display.nativeHeightPx) : null;
  const nativeResolution = nativeWidth && nativeHeight ? `${nativeWidth}×${nativeHeight}` : null;
  const refresh = clampRefresh(raw.display.refreshRateHz);
  const ramGb = finite(raw.memory.totalRamBytes) ? raw.memory.totalRamBytes / 1024 ** 3 : null;

  const profile: DeviceProfile = {
    brand: text(raw.device.manufacturer) ?? text(raw.device.brand),
    model: text(raw.device.model),
    ram_gb: ramGb ? Math.round(ramGb * 100) / 100 : null,
    chipset: text(raw.cpu.hardware),
    cpu: text(raw.cpu.cpuInfo),
    gpu: text(raw.gpu.renderer),
    resolution,
    native_resolution: nativeResolution ?? resolution,
    refresh_hz: refresh,
    os: text(raw.device.androidVersion) ? `Android ${raw.device.androidVersion}` : null,
    touch_sampling_hz: null,
    year: null,
  };

  const fields = [
    profile.brand, profile.model, profile.ram_gb, profile.chipset, profile.cpu,
    profile.gpu, profile.resolution, profile.refresh_hz, profile.os,
  ];
  const verifiedFieldCount = fields.filter(v => v !== null && v !== "").length;
  const confidence = verifiedFieldCount >= 7 ? "HIGH" : verifiedFieldCount >= 4 ? "MEDIUM" : "LOW";

  return {
    profile,
    rawSignals: {
      refresh_rates_hz: (raw.display.supportedRefreshRatesHz ?? []).filter(v => Number.isFinite(v)).map(v => Math.round(v * 100) / 100),
      density_dpi: finite(raw.display.densityDpi) ? Math.round(raw.display.densityDpi) : null,
      smallest_width_dp: finite(raw.display.smallestScreenWidthDp) ? Math.round(raw.display.smallestScreenWidthDp) : null,
      thermal_status: text(raw.performance.thermalStatusName),
      thermal_headroom: finite(raw.performance.thermalHeadroom) ? raw.performance.thermalHeadroom : null,
      gpu_renderer: text(raw.gpu.renderer),
      gpu_vendor: text(raw.gpu.vendor),
      cpu_hardware: text(raw.cpu.hardware),
      supported_abis: raw.cpu.supportedAbis ?? raw.device.supportedAbis ?? [],
      total_ram_gb: ramGb ? Math.round(ramGb * 100) / 100 : null,
      available_ram_gb: finite(raw.memory.availableRamBytes) ? Math.round((raw.memory.availableRamBytes / 1024 ** 3) * 100) / 100 : null,
    },
    verifiedFieldCount,
    confidence,
  };
}

export function hashBridgeToken(token: string): Promise<string> {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)).then(bytes =>
    Array.from(new Uint8Array(bytes)).map(b => b.toString(16).padStart(2, "0")).join("")
  );
}

export function createBridgeToken(): string {
  return `dxbt_${crypto.randomUUID().replaceAll("-", "")}_${crypto.randomUUID().replaceAll("-", "")}`;
}
