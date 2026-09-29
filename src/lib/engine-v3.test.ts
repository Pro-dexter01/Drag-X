import { describe, expect, it } from "vitest";
import { calibrate, deviceResponseScore, type DeviceProfile } from "./engine-v3";

const android: DeviceProfile = {
  brand: "OPPO", model: "OPPO A6", ram_gb: 4, chipset: "Snapdragon 6 Gen 1",
  cpu: "Snapdragon 6 Gen 1", gpu: "Adreno 710", resolution: "1080x2355",
  native_resolution: "1080x2355", refresh_hz: 120, os: "Android 16",
  touch_sampling_hz: 240, year: 2026,
};
const iphone: DeviceProfile = {
  brand: "Apple", model: "iPhone 15", ram_gb: 6, chipset: "Apple A16 Bionic",
  cpu: "Apple A16 Bionic", gpu: "Apple GPU", resolution: "1179x2556",
  native_resolution: "1179x2556", refresh_hz: 60, os: "iOS 18",
  touch_sampling_hz: 120, year: 2023,
};

function assertValidSensitivity(result: ReturnType<typeof calibrate>) {
  const values = Object.values(result.sensitivity);
  expect(values.every(Number.isFinite)).toBe(true);
  expect(values.every(v => Number.isInteger(v) && v >= 1 && v <= 200)).toBe(true);
}

describe("DRAG X sensitivity generation", () => {
  it("allows intelligence to choose independent control relationships", () => {
    const result = calibrate({
      deviceLabel: "OPPO A6", profileData: android, platform: "ANDROID", ramGb: 4,
      refreshHz: 120, smallestWidth: 520, dpi: 226, resolutionWidth: 714,
      resolutionHeight: 1617, fpsMode: "HIGH", aimPrecision: "DEFAULT"
    });
    expect(result.sensitivity.red_dot).toBeGreaterThan(result.sensitivity.general);
    const learned = calibrate({
      deviceLabel: "Test Android", profileData: android, platform: "ANDROID", ramGb: 4,
      refreshHz: 120, smallestWidth: 520, dpi: 226, resolutionWidth: 714,
      resolutionHeight: 1617, fpsMode: "HIGH", aimPrecision: "DEFAULT",
      learnedPattern: {general: 176, red_dot: 184, scope_2x: 164, scope_4x: 148, sniper: 92, free_look: 118}
    });
    expect(learned.sensitivity.free_look).toBeGreaterThan(learned.sensitivity.sniper);
  });

  it("is deterministic", () => {
    const input = { deviceLabel: "OPPO A6", profileData: android, platform: "ANDROID" as const, ramGb: 4, refreshHz: 120 };
    expect(calibrate(input)).toEqual(calibrate(input));
  });

  it("generates a complete Android profile from calibration inputs", () => {
    const result = calibrate({
      deviceLabel: "OPPO A6", profileData: android, platform: "ANDROID", ramGb: 4,
      refreshHz: 120, smallestWidth: 423, dpi: 320, resolutionWidth: 1080,
      resolutionHeight: 2355, fpsMode: "HIGH", aimPrecision: "DEFAULT"
    });
    assertValidSensitivity(result);
    expect(result.environment.platform).toBe("ANDROID");
    expect(result.environment.resolution).toBe("1080×2355");
  });

  it("keeps iOS calibration on the iOS path", () => {
    const result = calibrate({
      deviceLabel: "iPhone 15", profileData: iphone, platform: "IPHONE", ramGb: 6,
      refreshHz: 60, smallestWidth: null, dpi: null, resolutionWidth: 1179,
      resolutionHeight: 2556, fpsMode: "ENHANCED", aimPrecision: "DEFAULT",
    });
    assertValidSensitivity(result);
    expect(result.environment.platform).toBe("IPHONE");
    expect(result.environment.smallest_width).toBeNull();
    expect(result.environment.dpi).toBeNull();
  });

  it("never emits NaN or invalid values from malformed historical data", () => {
    const result = calibrate({
      deviceLabel: "Test Android", profileData: android, platform: "ANDROID", ramGb: 4,
      refreshHz: 90, smallestWidth: 520, dpi: 226, resolutionWidth: 714,
      resolutionHeight: 1617, fpsMode: "HIGH", aimPrecision: "DEFAULT",
      learnedPattern: {
        general: Number.NaN, red_dot: Number.POSITIVE_INFINITY, scope_2x: 0,
        scope_4x: -50, sniper: Number.NaN, free_look: Number.NaN,
      },
    });
    assertValidSensitivity(result);
  });

  it("re-enforces the curve after measured drag adjustment", () => {
    const result = calibrate({
      deviceLabel: "OPPO A6", profileData: android, platform: "ANDROID", ramGb: 4,
      refreshHz: 120, smallestWidth: 520, dpi: 226, resolutionWidth: 714,
      resolutionHeight: 1617, fpsMode: "HIGH", aimPrecision: "DEFAULT"
    });
    assertValidSensitivity(result);
  });

  it("responds to hardware overrides instead of ignoring them", () => {
    const a = deviceResponseScore(android, 4, 60);
    const b = deviceResponseScore(android, 12, 120);
    expect(b.drs).toBeGreaterThan(a.drs);
  });
});
