import { describe, expect, it } from "vitest";

import { EMPTY_PROFILE, calibrate, type CalibrateInput } from "./engine";

const profile = {
  ...EMPTY_PROFILE,
  brand: "SONY",
  model: "XPERIA 5 V",
  ram_gb: 8,
  chipset: "Snapdragon 8 Gen 2",
  gpu: "Adreno 740",
  refresh_hz: 120,
  touch_sampling_hz: 240,
  os: "Android 14",
  year: 2023,
};

const baseInput: CalibrateInput = {
  deviceLabel: "SONY XPERIA 5 V",
  profileData: profile,
  platform: "ANDROID",
  playStyle: "BALANCED",
  dataSource: "VERIFIED",
  fingers: 4,
  smallestWidth: 320,
};

describe("OS-aware calibration", () => {
  it("boosts every Android slider below 320 without exceeding 15%", () => {
    const baseline = calibrate(baseInput);
    const boosted = calibrate({ ...baseInput, smallestWidth: 200 });

    for (const key of Object.keys(baseline.sensitivity) as Array<keyof typeof baseline.sensitivity>) {
      expect(boosted.sensitivity[key]).toBeGreaterThanOrEqual(baseline.sensitivity[key]);
      expect(boosted.sensitivity[key]).toBeLessThanOrEqual(200);
      expect(boosted.sensitivity[key]).toBeLessThanOrEqual(Math.ceil(baseline.sensitivity[key] * 1.15));
    }
  });

  it("applies a slight deterministic boost at 319", () => {
    const baseline = calibrate(baseInput);
    const first = calibrate({ ...baseInput, smallestWidth: 319 });
    const second = calibrate({ ...baseInput, smallestWidth: 319 });

    expect(first).toEqual(second);
    for (const key of Object.keys(baseline.sensitivity) as Array<keyof typeof baseline.sensitivity>) {
      if (baseline.sensitivity[key] < 200) expect(first.sensitivity[key]).toBeGreaterThan(baseline.sensitivity[key]);
    }
  });

  it("does not boost Android at 320 or above", () => {
    const at320 = calibrate(baseInput);
    const at360 = calibrate({ ...baseInput, smallestWidth: 360 });
    expect(at320.sensitivity).toEqual(at360.sensitivity);
  });

  it("fully ignores DPI for iPhone results", () => {
    const iphone = calibrate({ ...baseInput, platform: "IPHONE", smallestWidth: 200 });
    const iphoneWithoutWidth = calibrate({ ...baseInput, platform: "IPHONE", smallestWidth: null });

    expect(iphone.sensitivity).toEqual(iphoneWithoutWidth.sensitivity);
    expect(iphone.environment.smallest_width).toBeNull();
    expect(iphone.suggested_dpi).toBeNull();
    expect(iphone.dpi_hint).toBeNull();
    expect(iphone.reasons.some((reason) => reason.toLowerCase().includes("dpi"))).toBe(false);
  });
});