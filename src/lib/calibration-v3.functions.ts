import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { calibrateV3Schema } from "./schemas";
import { callMobileApi, getAdminClient, normalizeDeviceKey } from "./dragx.server";
import { normalizeMobileApiPayload } from "./mobileapi-normalizer";

export const runCalibrationV3 = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => calibrateV3Schema.parse(input))
  .handler(async ({ data }) => {
    const { runCalibrationV3: run } = await import("./calibration-v3.server");
    return run({
      device:data.device,
      platform:data.platform,
      ramGb:data.ramGb,
      refreshHz:data.refreshHz,
      smallestWidth:data.smallestWidth,
      dpi:data.dpi,
      nativeResolutionWidth:data.nativeResolutionWidth,
      nativeResolutionHeight:data.nativeResolutionHeight,
      resolutionWidth:data.resolutionWidth,
      resolutionHeight:data.resolutionHeight,
      fpsMode:data.fpsMode,
      aimPrecision:data.aimPrecision,
      dragProfile:data.dragProfile ?? null,
      accessKey:data.key,
      sessionToken:data.sessionToken,
      bridgeToken:data.bridgeToken,
      username:data.username,
    });
  });


export const lookupDetectedDevice = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ model: z.string().trim().min(2).max(80) }).parse(input))
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const key = normalizeDeviceKey(data.model);
    const { data: exact } = await db.from("devices").select("brand,model,specs").eq("normalized_key", key).maybeSingle();
    if (exact) {
      const profile = normalizeMobileApiPayload(exact.specs ?? {}, key) as any;
      return { brand: exact.brand ?? profile.brand ?? null, model: exact.model ?? profile.model ?? data.model, ramGb: profile.ram_gb ?? null, refreshHz: profile.refresh_hz ?? null, mainResolution: profile.native_resolution ?? profile.resolution ?? null, dpi: null, smallestWidth: null, chipset: profile.chipset ?? null, cpu: profile.cpu ?? null, gpu: profile.gpu ?? null, touchSamplingHz: profile.touch_sampling_hz ?? null, os: profile.os ?? null, source: "DEVICE DATABASE" as const };
    }
    const api = await callMobileApi(data.model);
    if (api.ok && api.body) {
      const profile = normalizeMobileApiPayload(api.body, key) as any;
      return { brand: profile.brand ?? null, model: profile.model ?? data.model, ramGb: profile.ram_gb ?? null, refreshHz: profile.refresh_hz ?? null, mainResolution: profile.native_resolution ?? profile.resolution ?? null, resolution: profile.resolution ?? profile.native_resolution ?? null, dpi: null, smallestWidth: null, chipset: profile.chipset ?? null, cpu: profile.cpu ?? null, gpu: profile.gpu ?? null, touchSamplingHz: profile.touch_sampling_hz ?? null, os: profile.os ?? null, source: "MOBILE API" as const };
    }
    const exact = await db.from("devices").select("brand,model,specs").eq("normalized_key", key).maybeSingle();
    if (exact.data) {
      const profile = normalizeMobileApiPayload(exact.data.specs ?? {}, key) as any;
      return { brand: exact.data.brand ?? profile.brand ?? null, model: exact.data.model ?? profile.model ?? data.model, ramGb: profile.ram_gb ?? null, refreshHz: profile.refresh_hz ?? null, mainResolution: profile.native_resolution ?? profile.resolution ?? null, resolution: profile.resolution ?? profile.native_resolution ?? null, dpi: null, smallestWidth: null, chipset: profile.chipset ?? null, cpu: profile.cpu ?? null, gpu: profile.gpu ?? null, touchSamplingHz: profile.touch_sampling_hz ?? null, os: profile.os ?? null, source: "DEVICE DATABASE" as const };
    }
    return { brand: null, model: data.model, ramGb: null, refreshHz: null, mainResolution: null, resolution: null, dpi: null, smallestWidth: null, chipset: null, cpu: null, gpu: null, touchSamplingHz: null, os: null, source: "BROWSER" as const };
  });
