import { describe, expect, it } from "vitest";
import { normalizeDeviceBridge, type RawDeviceProfile } from "./device-bridge";

const raw: RawDeviceProfile = {
  schemaVersion: 1,
  collectedAt: new Date().toISOString(),
  device: {
    manufacturer: "OPPO",
    model: "CPH2817",
    brand: "OPPO",
    androidVersion: "16",
    sdkInt: 36,
    buildFingerprint: "redacted",
    supportedAbis: ["arm64-v8a"],
  },
  memory: { totalRamBytes: 4 * 1024 ** 3, availableRamBytes: 2 * 1024 ** 3, lowMemory: false },
  cpu: { hardware: "MT6835", cores: 8, supportedAbis: ["arm64-v8a"], cpuInfo: "ARM64" },
  gpu: { renderer: "Mali-G57", vendor: "ARM", glVersion: "OpenGL ES 3.2" },
  display: {
    widthPx: 720,
    heightPx: 1570,
    nativeWidthPx: 720,
    nativeHeightPx: 1570,
    densityDpi: 320,
    density: 2,
    refreshRateHz: 120,
    supportedRefreshRatesHz: [60, 90, 120],
    smallestScreenWidthDp: 423,
    pixelRatio: 2,
  },
  performance: {
    thermalStatus: 0,
    thermalStatusName: "NONE",
    thermalHeadroom: 0.9,
    sustainedPerformanceMode: true,
    appRequestedGameMode: null,
  },
  capabilities: { touchSamplingRate: false },
};

describe("device bridge normalizer", () => {
  it("keeps raw facts separate from the normalized calibration profile", () => {
    const out = normalizeDeviceBridge(raw);
    expect(out.profile.model).toBe("CPH2817");
    expect(out.profile.ram_gb).toBe(4);
    expect(out.profile.refresh_hz).toBe(120);
    expect(out.profile.resolution).toBe("720×1570");
    expect(out.profile.native_resolution).toBe("720×1570");
    expect(out.rawSignals.density_dpi).toBe(320);
    expect(out.rawSignals.refresh_rates_hz).toEqual([60, 90, 120]);
  });

  it("does not invent unsupported touch sampling", () => {
    expect(normalizeDeviceBridge(raw).profile.touch_sampling_hz).toBeNull();
  });
});
