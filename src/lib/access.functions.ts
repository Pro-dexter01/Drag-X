import { createServerFn } from "@tanstack/react-start";

import { accessKeyCodeSchema, calibrateV2Schema, keyFeedbackSchema } from "./schemas";

/** Redeems / activates an access key. Called from the ACCESS KEY page. */
export const redeemAccessKey = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ({ key: accessKeyCodeSchema.parse((input as { key: string })?.key) }))
  .handler(async ({ data }) => {
    const { validateAccessKey, accessKeyMessage, rateLimit } = await import("./dragx.server");
    await rateLimit("key-redeem", data.key.slice(0, 32), 15, 300);
    const state = await validateAccessKey(data.key, true);
    if (!state.ok) return { ok: false as const, message: accessKeyMessage(state.reason) };
    return {
      ok: true as const,
      plan: state.plan,
      expiresAt: state.expiresAt,
      serverTime: new Date().toISOString(),
    };
  });

/** Re-checks an access key on every page load. Expiry is enforced server-side. */
export const checkAccessKey = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ({ key: accessKeyCodeSchema.parse((input as { key: string })?.key) }))
  .handler(async ({ data }) => {
    const { validateAccessKey, accessKeyMessage } = await import("./dragx.server");
    const state = await validateAccessKey(data.key, false);
    if (!state.ok) {
      return { active: false as const, message: accessKeyMessage(state.reason), expiresAt: null, plan: null, serverTime: new Date().toISOString() };
    }
    return {
      active: true as const,
      message: null,
      plan: state.plan,
      expiresAt: state.expiresAt,
      serverTime: new Date().toISOString(),
    };
  });

/** Runs the DRAG X V2 engine. Requires a valid, unexpired access key. */
export const runCalibration = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => calibrateV2Schema.parse(input))
  .handler(async ({ data }) => {
    const { validateAccessKey, accessKeyMessage, rateLimit, resolveDevice, getAdminClient } = await import(
      "./dragx.server"
    );
    const { calibrate, type Sensitivity } = await import("./engine");
    void calibrate;

    const state = await validateAccessKey(data.key, false);
    if (!state.ok) throw new Error(accessKeyMessage(state.reason));
    await rateLimit("calibration", state.key.id, 30, 300);

    const db = await getAdminClient();
    const { data: appSettings } = await db.from("app_settings").select("engine_version").eq("id", true).maybeSingle();
    const resolved = await resolveDevice(data.device);

    const { data: pattern } = await db
      .from("device_patterns")
      .select("sensitivity, samples")
      .eq("normalized_key", resolved.key)
      .eq("play_style", data.playStyle)
      .maybeSingle();
    const learnedPattern =
      pattern && Number(pattern.samples ?? 0) >= 3
        ? ((pattern.sensitivity ?? null) as unknown as typeof Sensitivity | null)
        : null;

    const result = calibrate({
      deviceLabel: data.device.toUpperCase(),
      profileData: resolved.profile,
      playStyle: data.playStyle,
      dataSource: resolved.source,
      fingers: data.fingers,
      fps: data.fps,
      aimPrecision: data.aimPrecision,
      smallestWidth: data.smallestWidth,
      tests: data.tests,
      learnedPattern: learnedPattern as never,
      refinement: data.refinement,
      engineVersion: (appSettings?.engine_version as string) ?? undefined,
    });

    const { data: row } = await db
      .from("calibrations")
      .insert({
        user_id: null,
        access_key_id: state.key.id,
        device_query: data.device,
        normalized_key: resolved.key,
        device_id: resolved.deviceId,
        play_style: result.play_style,
        profile: result.profile,
        performance_class: result.performance_class,
        confidence: result.confidence,
        confidence_score: result.confidence_score,
        data_source: result.data_source,
        engine_version: result.engine_version,
        drs: result.drs,
        result: result as unknown as Record<string, unknown>,
      })
      .select("id")
      .single();

    if (resolved.deviceId) {
      const { data: dev } = await db
        .from("devices")
        .select("calibration_count")
        .eq("id", resolved.deviceId)
        .maybeSingle();
      await db
        .from("devices")
        .update({ calibration_count: Number(dev?.calibration_count ?? 0) + 1 })
        .eq("id", resolved.deviceId);
    }

    return {
      calibrationId: (row?.id as string) ?? null,
      result,
      apiNotice: resolved.apiError,
      expiresAt: state.expiresAt,
    };
  });

/** Feedback also feeds the anonymous learning database. */
export const submitCalibrationFeedback = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => keyFeedbackSchema.parse(input))
  .handler(async ({ data }) => {
    const { validateAccessKey, accessKeyMessage, rateLimit, getAdminClient } = await import("./dragx.server");
    const state = await validateAccessKey(data.key, false);
    if (!state.ok) throw new Error(accessKeyMessage(state.reason));
    await rateLimit("feedback", state.key.id, 30, 300);

    const db = await getAdminClient();
    const { error } = await db.from("feedback").insert({
      calibration_id: data.calibrationId,
      user_id: null,
      access_key_id: state.key.id,
      aim_feel: data.aim,
      headshot: data.headshot,
      comment: data.comment,
    });
    if (error) throw new Error("Could not save your feedback.");

    // Learning database: only successful patterns are stored, fully anonymous.
    if (data.aim === "GOOD" && data.headshot !== "WORSE") {
      const { data: cal } = await db
        .from("calibrations")
        .select("normalized_key, play_style, result")
        .eq("id", data.calibrationId)
        .maybeSingle();
      if (cal?.normalized_key) {
        const result = cal.result as { sensitivity?: Record<string, number>; drs?: number } | null;
        const sens = result?.sensitivity;
        if (sens) {
          const { data: existing } = await db
            .from("device_patterns")
            .select("id, samples, sensitivity")
            .eq("normalized_key", cal.normalized_key)
            .eq("play_style", cal.play_style)
            .maybeSingle();
          if (existing) {
            const n = Number(existing.samples ?? 0);
            const prev = (existing.sensitivity ?? {}) as Record<string, number>;
            const merged: Record<string, number> = {};
            for (const k of Object.keys(sens)) {
              merged[k] = Math.round(((prev[k] ?? sens[k]!) * n + sens[k]!) / (n + 1));
            }
            await db
              .from("device_patterns")
              .update({ samples: n + 1, sensitivity: merged, drs: result?.drs ?? null, updated_at: new Date().toISOString() })
              .eq("id", existing.id);
          } else {
            await db.from("device_patterns").insert({
              normalized_key: cal.normalized_key,
              play_style: cal.play_style,
              samples: 1,
              sensitivity: sens,
              drs: result?.drs ?? null,
            });
          }
        }
      }
    }

    return { ok: true };
  });
