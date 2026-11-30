import { describe, expect, it } from "vitest";
import { rawProfileSchema } from "./device-bridge-schema";

// The shape Mirakuru sends from a phone that gives no thermal, GPU or game mode readings.
const phone = {
  schemaVersion: 1,
  collectedAt: "1764500000000",
  source: "MIRAKURU",
  device: { manufacturer: "Acme", model: "One", securityPatch: "2026-01-01", supportedAbis: [] },
  memory: { totalRamBytes: 4294967296 },
  cpu: { cores: 8, supportedAbis: [] },
  gpu: {},
  display: { widthPx: 1080, heightPx: 2400, supportedRefreshRatesHz: [60] },
  performance: {},
  battery: { percent: 80 },
  sensors: [],
  capabilities: { thermalStatus: false },
};

describe("device bridge profile", () => {
  it("accepts left-out readings as null", () => {
    const parsed = rawProfileSchema.parse(phone);
    expect(parsed.performance.appRequestedGameMode).toBeNull();
    expect(parsed.gpu.renderer).toBeNull();
  });
  it("keeps the extra readings", () => {
    const parsed = rawProfileSchema.parse(phone);
    expect(parsed).toMatchObject({
      battery: { percent: 80 },
      device: { securityPatch: "2026-01-01" },
    });
  });
  it("rejects something that is not a phone profile", () => {
    expect(rawProfileSchema.safeParse({ schemaVersion: 1 }).success).toBe(false);
  });
});
