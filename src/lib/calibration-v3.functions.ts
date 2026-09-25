import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { calibrateV3Schema } from "./schemas";
import { callMobileApi, getAdminClient, normalizeDeviceKey } from "./dragx.server";
import { normalizeMobileApiPayload, normalizeMobileApiCandidates } from "./mobileapi-normalizer";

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


export const searchDeviceProfiles = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ query: z.string().trim().min(2).max(80) }).parse(input))
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const key = normalizeDeviceKey(data.query);
    const terms = key.split(" ").filter(Boolean).slice(0, 5);
    if (!terms.length) return { devices: [] };
    const [{ data: rows }, api] = await Promise.all([
      db.from("devices")
        .select("brand,model,normalized_key,specs,source")
        .or(terms.map(t => `normalized_key.ilike.%${t}%`).join(","))
        .limit(24),
      callMobileApi(data.query),
    ]);
    const score = (row: any) => {
      const value = normalizeDeviceKey(`${row.brand ?? ""} ${row.model ?? ""} ${row.normalized_key ?? ""}`);
      return terms.reduce((n, t) => n + (value === key ? 10 : value.includes(t) ? 2 : 0), 0);
    };
    return {
      devices: (rows ?? [])
        .sort((a: any,b: any) => score(b)-score(a))
        .slice(0, 8)
        .map((row: any) => {
          const p = normalizeMobileApiPayload(row.specs ?? {}, row.normalized_key) as any;
          const specs = (row.specs ?? {}) as Record<string, any>;
          return {
            brand: row.brand ?? p.brand ?? null,
            model: row.model ?? p.model ?? row.normalized_key,
            ramGb: p.ram_gb ?? specs.physical_ram_gb ?? null,
            physicalRamGb: specs.physical_ram_gb ?? p.ram_gb ?? null,
            virtualRamGb: specs.virtual_ram_gb ?? null,
            ramNote: specs.ram_note ?? null,
            refreshHz: p.refresh_hz ?? null,
            mainResolution: p.native_resolution ?? p.resolution ?? null,
            resolution: p.resolution ?? p.native_resolution ?? null,
            displaySizeInches: p.display_size_inches ?? null,
            source: row.source ?? "DEVICE DATABASE",
          };
        }),
    };
  });

export const lookupDetectedDevice = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ model: z.string().trim().min(2).max(80) }).parse(input))
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const key = normalizeDeviceKey(data.model);
    const api = await callMobileApi(data.model);
    if (api.ok && api.body) {
      const profile = normalizeMobileApiPayload(api.body, key) as any;
      return { brand: profile.brand ?? null, model: profile.model ?? data.model, ramGb: profile.ram_gb ?? null, refreshHz: profile.refresh_hz ?? null, mainResolution: profile.native_resolution ?? profile.resolution ?? null, resolution: profile.resolution ?? profile.native_resolution ?? null, dpi: null, smallestWidth: null, chipset: profile.chipset ?? null, cpu: profile.cpu ?? null, gpu: profile.gpu ?? null, touchSamplingHz: profile.touch_sampling_hz ?? null, os: profile.os ?? null, displaySizeInches: profile.display_size_inches ?? null, source: "MOBILE API" as const };
    }
    const exact = await db.from("devices").select("brand,model,specs").eq("normalized_key", key).maybeSingle();
    if (exact.data) {
      const profile = normalizeMobileApiPayload(exact.data.specs ?? {}, key) as any;
      return { brand: exact.data.brand ?? profile.brand ?? null, model: exact.data.model ?? profile.model ?? data.model, displaySizeInches: profile.display_size_inches ?? null, ramGb: profile.ram_gb ?? null, refreshHz: profile.refresh_hz ?? null, mainResolution: profile.native_resolution ?? profile.resolution ?? null, resolution: profile.resolution ?? profile.native_resolution ?? null, dpi: null, smallestWidth: null, chipset: profile.chipset ?? null, cpu: profile.cpu ?? null, gpu: profile.gpu ?? null, touchSamplingHz: profile.touch_sampling_hz ?? null, os: profile.os ?? null, source: "DEVICE DATABASE" as const };
    }
    return { brand: null, model: data.model, ramGb: null, refreshHz: null, mainResolution: null, resolution: null, dpi: null, smallestWidth: null, chipset: null, cpu: null, gpu: null, touchSamplingHz: null, os: null, source: "BROWSER" as const };
  });    const dbDevices = (rows ?? []).map((row: any) => {
      const p = normalizeMobileApiPayload(row.specs ?? {}, row.normalized_key) as any;
      const specs = (row.specs ?? {}) as Record<string, any>;
      return {
        brand: row.brand ?? p.brand ?? null,
        model: row.model ?? p.model ?? row.normalized_key,
        ramGb: p.ram_gb ?? specs.physical_ram_gb ?? null,
        physicalRamGb: specs.physical_ram_gb ?? p.ram_gb ?? null,
        virtualRamGb: specs.virtual_ram_gb ?? null,
        ramNote: specs.ram_note ?? null,
        refreshHz: p.refresh_hz ?? null,
        mainResolution: p.native_resolution ?? p.resolution ?? null,
        resolution: p.resolution ?? p.native_resolution ?? null,
        displaySizeInches: p.display_size_inches ?? null,
        source: row.source ?? "DEVICE DATABASE",
      };
    });
    const apiDevices = api.ok && api.body ? normalizeMobileApiCandidates(api.body, data.query).map((p:any) => ({
      brand:p.brand ?? null, model:p.model ?? data.query, ramGb:p.ram_gb ?? null,
      physicalRamGb:p.ram_gb ?? null, virtualRamGb:null, ramNote:null,
      refreshHz:p.refresh_hz ?? null, mainResolution:p.native_resolution ?? p.resolution ?? null,
      resolution:p.resolution ?? p.native_resolution ?? null, displaySizeInches:p.display_size_inches ?? null,
      source:"MOBILE API",
    })) : [];
    const merged = [...apiDevices, ...dbDevices];
    const seen = new Set<string>();
    const devices = merged.filter((d:any) => {
      const k=normalizeDeviceKey(`${d.brand ?? ""} ${d.model ?? ""} ${d.physicalRamGb ?? d.ramGb ?? ""}`);
      if(seen.has(k)) return false; seen.add(k); return true;
    }).sort((a:any,b:any) => {
      const exact=(x:any)=>normalizeDeviceKey(`${x.brand ?? ""} ${x.model ?? ""}`).includes(key);
      return Number(exact(b))-Number(exact(a));
    }).slice(0,10);
    return { devices };
  });ateServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { calibrateV3Schema } from "./schemas";
import { callMobileApi, getAdminClient, normalizeDeviceKey } from "./dragx.server";
import { normalizeMobileApiPayload, normalizeMobileApiCandidates } from "./mobileapi-normalizer";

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


export const searchDeviceProfiles = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ query: z.string().trim().min(2).max(80) }).parse(input))
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const key = normalizeDeviceKey(data.query);
    const terms = key.split(" ").filter(Boolean).slice(0, 5);
    if (!terms.length) return { devices: [] };
    const [{ data: rows }, api] = await Promise.all([
      db.from("devices")
        .select("brand,model,normalized_key,specs,source")
        .or(terms.map(t => `normalized_key.ilike.%${t}%`).join(","))
        .limit(24),
      callMobileApi(data.query),
    ]);
    const score = (row: any) => {
      const value = normalizeDeviceKey(`${row.brand ?? ""} ${row.model ?? ""} ${row.normalized_key ?? ""}`);
      return terms.reduce((n, t) => n + (value === key ? 10 : value.includes(t) ? 2 : 0), 0);
    };
    return {
      devices: (rows ?? [])
        .sort((a: any,b: any) => score(b)-score(a))
        .slice(0, 8)
        .map((row: any) => {
          const p = normalizeMobileApiPayload(row.specs ?? {}, row.normalized_key) as any;
          const specs = (row.specs ?? {}) as Record<string, any>;
          return {
            brand: row.brand ?? p.brand ?? null,
            model: row.model ?? p.model ?? row.normalized_key,
            ramGb: p.ram_gb ?? specs.physical_ram_gb ?? null,
            physicalRamGb: specs.physical_ram_gb ?? p.ram_gb ?? null,
            virtualRamGb: specs.virtual_ram_gb ?? null,
            ramNote: specs.ram_note ?? null,
            refreshHz: p.refresh_hz ?? null,
            mainResolution: p.native_resolution ?? p.resolution ?? null,
            resolution: p.resolution ?? p.native_resolution ?? null,
            displaySizeInches: p.display_size_inches ?? null,
            source: row.source ?? "DEVICE DATABASE",
          };
        }),
    };
  });

export const lookupDetectedDevice = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ model: z.string().trim().min(2).max(80) }).parse(input))
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const key = normalizeDeviceKey(data.model);
    const api = await callMobileApi(data.model);
    if (api.ok && api.body) {
      const profile = normalizeMobileApiPayload(api.body, key) as any;
      return { brand: profile.brand ?? null, model: profile.model ?? data.model, ramGb: profile.ram_gb ?? null, refreshHz: profile.refresh_hz ?? null, mainResolution: profile.native_resolution ?? profile.resolution ?? null, resolution: profile.resolution ?? profile.native_resolution ?? null, dpi: null, smallestWidth: null, chipset: profile.chipset ?? null, cpu: profile.cpu ?? null, gpu: profile.gpu ?? null, touchSamplingHz: profile.touch_sampling_hz ?? null, os: profile.os ?? null, displaySizeInches: profile.display_size_inches ?? null, source: "MOBILE API" as const };
    }
    const exact = await db.from("devices").select("brand,model,specs").eq("normalized_key", key).maybeSingle();
    if (exact.data) {
      const profile = normalizeMobileApiPayload(exact.data.specs ?? {}, key) as any;
      return { brand: exact.data.brand ?? profile.brand ?? null, model: exact.data.model ?? profile.model ?? data.model, displaySizeInches: profile.display_size_inches ?? null, ramGb: profile.ram_gb ?? null, refreshHz: profile.refresh_hz ?? null, mainResolution: profile.native_resolution ?? profile.resolution ?? null, resolution: profile.resolution ?? profile.native_resolution ?? null, dpi: null, smallestWidth: null, chipset: profile.chipset ?? null, cpu: profile.cpu ?? null, gpu: profile.gpu ?? null, touchSamplingHz: profile.touch_sampling_hz ?? null, os: profile.os ?? null, source: "DEVICE DATABASE" as const };
    }
    return { brand: null, model: data.model, ramGb: null, refreshHz: null, mainResolution: null, resolution: null, dpi: null, smallestWidth: null, chipset: null, cpu: null, gpu: null, touchSamplingHz: null, os: null, source: "BROWSER" as const };
  });
