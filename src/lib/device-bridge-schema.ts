import { z } from "zod";

/**
 * What the Mirakuru app sends. Android's JSON writer leaves a key out when the phone gives no
 * value, so a missing value is read as null. Extra readings (battery, storage, sensors and so on)
 * are kept, so the full phone specification is saved.
 */
const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);
const nullableNumber = z
  .number()
  .finite()
  .nullish()
  .transform((value) => value ?? null);
const nullableBoolean = z
  .boolean()
  .nullish()
  .transform((value) => value ?? null);

export const rawProfileSchema = z
  .object({
    schemaVersion: z.literal(1),
    collectedAt: z.string().min(1),
    device: z
      .object({
        manufacturer: nullableString,
        model: nullableString,
        brand: nullableString,
        androidVersion: nullableString,
        sdkInt: nullableNumber,
        buildFingerprint: nullableString,
        supportedAbis: z.array(z.string()),
      })
      .passthrough(),
    memory: z
      .object({
        totalRamBytes: nullableNumber,
        availableRamBytes: nullableNumber,
        lowMemory: nullableBoolean,
      })
      .passthrough(),
    cpu: z
      .object({
        hardware: nullableString,
        cores: nullableNumber,
        supportedAbis: z.array(z.string()),
        cpuInfo: nullableString,
      })
      .passthrough(),
    gpu: z
      .object({
        renderer: nullableString,
        vendor: nullableString,
        glVersion: nullableString,
      })
      .passthrough(),
    display: z
      .object({
        widthPx: nullableNumber,
        heightPx: nullableNumber,
        nativeWidthPx: nullableNumber,
        nativeHeightPx: nullableNumber,
        densityDpi: nullableNumber,
        density: nullableNumber,
        refreshRateHz: nullableNumber,
        supportedRefreshRatesHz: z.array(z.number().finite()),
        smallestScreenWidthDp: nullableNumber,
        pixelRatio: nullableNumber,
      })
      .passthrough(),
    performance: z
      .object({
        thermalStatus: nullableNumber,
        thermalStatusName: nullableString,
        thermalHeadroom: nullableNumber,
        sustainedPerformanceMode: nullableBoolean,
        appRequestedGameMode: nullableNumber,
      })
      .passthrough(),
    capabilities: z.record(z.string(), z.boolean()),
  })
  .passthrough();
