import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { calibrateV3Schema } from "./schemas";
import { optionalSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { callMobileApi, getAdminClient, normalizeDeviceKey } from "./dragx.server";
import { normalizeMobileApiPayload, normalizeMobileApiCandidates } from "./mobileapi-normalizer";


export const getFreeTrialStatus = createServerFn({ method: "GET" })
  .middleware([optionalSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await getAdminClient();
    const userId = context?.userId ?? null;
    const { data: app, error: appError } = await db.from("app_settings").select("free_trial_enabled,free_trial_limit").eq("id", true).single();
    if (appError) throw new Error("Could not load free trial settings.");
    if (!userId) return { signedIn: false, enabled: Boolean(app?.free_trial_enabled), limit: Number(app?.free_trial_limit ?? 1), used: 0, remaining: 0, eligible: false, premium: false };
    const [{ data: profile, error: profileError }, { data: entitlement }] = await Promise.all([
      db.from("profiles").select("sensitivity_trials_used,status").eq("id", userId).maybeSingle(),
      db.from("entitlements").select("id").eq("user_id", userId).eq("status", "ACTIVE").gt("expires_at", new Date().toISOString()).limit(1).maybeSingle(),
    ]);
    if (profileError || !profile) throw new Error("Could not verify your DRAG X account.");
    const used = Number(profile.sensitivity_trials_used ?? 0);
    const limit = Math.max(0, Number(app?.free_trial_limit ?? 1));
    const enabled = Boolean(app?.free_trial_enabled) && profile.status === "ACTIVE";
    const premium = Boolean(entitlement);
    return { signedIn: true, enabled, limit, used, remaining: Math.max(0, limit - used), eligible: enabled && !premium && used < limit, premium };
  });

export const submitCalibrationV3Feedback = createServerFn({ method: "POST" })
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    calibrationId: z.string().uuid(),
    aim: z.enum(["TOO LOW", "GOOD", "TOO HIGH"]).nullable().default(null),
    headshot: z.enum(["WORSE", "SAME", "BETTER"]).nullable().default(null),
    comment: z.string().trim().max(500).nullable().default(null),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const userId = context?.userId ?? null;
    if (!userId) throw new Error("Sign in to save calibration feedback.");
    const db = await getAdminClient();
    const { data: calibration, error: lookupError } = await db
      .from("calibrations")
      .select("user_id,normalized_key,play_style,result,drs")
      .eq("id", data.calibrationId)
      .maybeSingle();
    if (lookupError || !calibration || calibration.user_id !== userId) {
      throw new Error("This calibration does not belong to your account.");
    }
    const { error } = await db.from("feedback").insert({
      calibration_id: data.calibrationId,
      user_id: userId,
      access_key_id: null,
      aim_feel: data.aim,
      headshot: data.headshot,
      comment: data.comment,
    });
    if (error) throw new Error("Could not save your feedback.");

    if (data.aim === "GOOD" && data.headshot !== "WORSE" && calibration.normalized_key) {
      const result = calibration.result as { sensitivity?: Record<string, number> } | null;
      const sensitivity = result?.sensitivity;
      if (sensitivity) {
        const { data: existing } = await db.from("device_patterns")
          .select("id,samples,sensitivity")
          .eq("normalized_key", calibration.normalized_key)
          .eq("play_style", calibration.play_style)
          .maybeSingle();
        if (existing) {
          const samples = Number(existing.samples ?? 0);
          const previous = (existing.sensitivity ?? {}) as Record<string, number>;
          const merged: Record<string, number> = {};
          for (const key of Object.keys(sensitivity)) {
            const current = Number(sensitivity[key]);
            if (Number.isFinite(current)) {
              merged[key] = Math.round(((Number(previous[key]) || current) * samples + current) / (samples + 1));
            }
          }
          await db.from("device_patterns").update({
            samples: samples + 1,
            sensitivity: merged,
            drs: calibration.drs ?? null,
            updated_at: new Date().toISOString(),
          }).eq("id", existing.id);
        } else {
          await db.from("device_patterns").insert({
            normalized_key: calibration.normalized_key,
            play_style: calibration.play_style,
            samples: 1,
            sensitivity,
            drs: calibration.drs ?? null,
          });
        }
      }
    }
    return { ok: true };
  });

export const runCalibrationV3 = createServerFn({ method: "POST" })
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: unknown) => calibrateV3Schema.parse(input))
  .handler(async ({ data, context }) => {
    const { runCalibrationV3: run } = await import("./calibration-v3.server");
    return run({
      device: data.device,
      platform: data.platform,
      ramGb: data.ramGb,
      refreshHz: data.refreshHz,
      smallestWidth: data.smallestWidth,
      dpi: data.dpi,
      nativeResolutionWidth: data.nativeResolutionWidth,
      nativeResolutionHeight: data.nativeResolutionHeight,
      resolutionWidth: data.resolutionWidth,
      resolutionHeight: data.resolutionHeight,
      fpsMode: data.fpsMode,
      aimPrecision: data.aimPrecision,
      dragProfile: data.dragProfile ?? null,
      dragMethod: data.dragMethod,
      axManagerPluginsInstalled: data.axManagerPluginsInstalled,
      accessKey: data.key,
      sessionToken: data.sessionToken,
      bridgeToken: data.bridgeToken,
      username: data.username,
      ownerUserId: context?.userId ?? null,
    });
  });

export const searchDeviceProfiles = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z.object({ query: z.string().trim().min(2).max(80) }).parse(input),
  )
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const key = normalizeDeviceKey(data.query);
    const terms = key.split(" ").filter(Boolean).slice(0, 5);
    if (!terms.length) return { devices: [] };

    const [{ data: rows }, api] = await Promise.all([
      db.from("devices")
        .select("brand,model,normalized_key,specs,source")
        .or(terms.map((t) => `normalized_key.ilike.%${t}%`).join(","))
        .limit(24),
      callMobileApi(data.query),
    ]);

    const dbDevices = (rows ?? []).map((row: any) => {
      const p = normalizeMobileApiPayload(row.specs ?? {}, row.normalized_key) as any;
      const specs = (row.specs ?? {}) as Record<string, any>;
      return {
        brand: row.brand ?? p.brand ?? null,
        model: p.model ?? row.model ?? row.normalized_key,
        modelCode: p.model_code ?? null,
        marketingName: p.marketing_name ?? p.model ?? row.model ?? null,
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

    const apiDevices =
      api.ok && api.body
        ? normalizeMobileApiCandidates(api.body, data.query).map((p: any) => ({
            brand: p.brand ?? null,
            model: p.model ?? data.query,
            modelCode: p.model_code ?? null,
            marketingName: p.marketing_name ?? p.model ?? null,
            ramGb: p.ram_gb ?? null,
            physicalRamGb: p.ram_gb ?? null,
            virtualRamGb: null,
            ramNote: null,
            refreshHz: p.refresh_hz ?? null,
            mainResolution: p.native_resolution ?? p.resolution ?? null,
            resolution: p.resolution ?? p.native_resolution ?? null,
            displaySizeInches: p.display_size_inches ?? null,
            source: "MOBILE API",
          }))
        : [];

    const merged = [...apiDevices, ...dbDevices];
    const seen = new Set<string>();
    const score = (item: any) => {
      const value = normalizeDeviceKey(`${item.brand ?? ""} ${item.model ?? ""}`);
      return value === key ? 100 : terms.reduce((n, t) => n + (value.includes(t) ? 3 : 0), 0);
    };

    const devices = merged
      .filter((item: any) => {
        const itemKey = normalizeDeviceKey(
          `${item.brand ?? ""} ${item.model ?? ""} ${item.physicalRamGb ?? item.ramGb ?? ""}`,
        );
        if (seen.has(itemKey)) return false;
        seen.add(itemKey);
        return true;
      })
      .sort((a: any, b: any) => score(b) - score(a))
      .slice(0, 10);

    return { devices };
  });

export const lookupDetectedDevice = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z.object({ model: z.string().trim().min(2).max(80) }).parse(input),
  )
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const key = normalizeDeviceKey(data.model);
    const exactCode = data.model.match(/\b(?:CPH\d{4}|SM-[A-Z0-9-]+|RMX\d{3,5})\b/i)?.[0]?.toUpperCase() ?? null;
    const apiQuery = exactCode
      ? [data.model.replace(exactCode, "").trim(), exactCode].filter(Boolean).join(" ")
      : data.model;
    const api = await callMobileApi(apiQuery);

    if (api.ok && api.body) {
      const profile = normalizeMobileApiPayload(api.body, apiQuery) as any;
      return {
        brand: profile.brand ?? null,
        model: profile.marketing_name ?? profile.model ?? data.model,
        modelCode: profile.model_code ?? exactCode,
        marketingName: profile.marketing_name ?? profile.model ?? null,
        ramGb: profile.ram_gb ?? null,
        refreshHz: profile.refresh_hz ?? null,
        mainResolution: profile.native_resolution ?? profile.resolution ?? null,
        resolution: profile.resolution ?? profile.native_resolution ?? null,
        dpi: null,
        smallestWidth: null,
        chipset: profile.chipset ?? null,
        cpu: profile.cpu ?? null,
        gpu: profile.gpu ?? null,
        touchSamplingHz: profile.touch_sampling_hz ?? null,
        os: profile.os ?? null,
        displaySizeInches: profile.display_size_inches ?? null,
        source: "MOBILE API" as const,
      };
    }

    const exactKeys = Array.from(new Set([key, exactCode ? normalizeDeviceKey(exactCode) : null].filter(Boolean) as string[]));
    let exact: any = null;
    for (const exactKey of exactKeys) {
      const result = await db
        .from("devices")
        .select("brand,model,specs")
        .eq("normalized_key", exactKey)
        .maybeSingle();
      if (result.data) {
        exact = result;
        break;
      }
    }

    if (exact?.data) {
      const profile = normalizeMobileApiPayload(exact.data.specs ?? {}, key) as any;
      return {
        brand: exact.data.brand ?? profile.brand ?? null,
        model: profile.marketing_name ?? exact.data.model ?? profile.model ?? data.model,
        modelCode: profile.model_code ?? exactCode,
        marketingName: profile.marketing_name ?? exact.data.model ?? null,
        ramGb: profile.ram_gb ?? null,
        refreshHz: profile.refresh_hz ?? null,
        mainResolution: profile.native_resolution ?? profile.resolution ?? null,
        resolution: profile.resolution ?? profile.native_resolution ?? null,
        dpi: null,
        smallestWidth: null,
        chipset: profile.chipset ?? null,
        cpu: profile.cpu ?? null,
        gpu: profile.gpu ?? null,
        touchSamplingHz: profile.touch_sampling_hz ?? null,
        os: profile.os ?? null,
        displaySizeInches: profile.display_size_inches ?? null,
        source: "DEVICE DATABASE" as const,
      };
    }

    return {
      brand: null,
      model: data.model,
      modelCode: exactCode,
      marketingName: null,
      ramGb: null,
      refreshHz: null,
      mainResolution: null,
      resolution: null,
      dpi: null,
      smallestWidth: null,
      chipset: null,
      cpu: null,
      gpu: null,
      touchSamplingHz: null,
      os: null,
      displaySizeInches: null,
      source: "BROWSER" as const,
    };
  });
