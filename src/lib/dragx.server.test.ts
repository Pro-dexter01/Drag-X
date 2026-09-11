import { describe, expect, it } from "vitest";

import { normalizeApiPayload, selectBestDevicePayload } from "./dragx.server";

describe("MobileAPI payload matching", () => {
  const response = {
    count: 2,
    results: [
      {
        brand: "Sony",
        model: "Xperia 1 V",
        chipset: "Snapdragon 8 Gen 2",
        gpu: "Adreno 740",
        ram: "12 GB",
        refresh_rate: "120 Hz",
      },
      {
        brand: "Sony",
        model: "Xperia 5 V",
        chipset: "Snapdragon 8 Gen 2",
        gpu: "Adreno 740",
        ram: "8 GB",
        refresh_rate: "120 Hz",
      },
    ],
  };

  it("selects one matching device instead of mixing records", () => {
    expect(selectBestDevicePayload(response, "Sony Xperia 5 V")).toEqual(response.results[1]);
  });

  it("normalizes hardware from the selected matching record", () => {
    const profile = normalizeApiPayload(response, "Sony Xperia 5 V");
    expect(profile).toMatchObject({
      brand: "Sony",
      model: "Xperia 5 V",
      chipset: "Snapdragon 8 Gen 2",
      gpu: "Adreno 740",
      ram_gb: 8,
      refresh_hz: 120,
    });
  });
});