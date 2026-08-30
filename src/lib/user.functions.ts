import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { calibrateSchema, feedbackSchema, planSchema } from "./schemas";

export const getAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isAdmin, activeEntitlement } = await import("./dragx.server");
    const admin = await isAdmin(context.supabase, context.userId);
    const ent = await activeEntitlement(context.userId);
    return {
      userId: context.userId,
      isAdmin: admin,
      premium: ent
        ? { active: true, plan: ent.plan as string, expiresAt: ent.expires_at as string }
        : { active: false, plan: null, expiresAt: null },
      serverTime: new Date().toISOString(),
    };
  });

export const startPurchase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => planSchema.parse((input as { plan: string }).plan))
  .handler(async ({ data: plan, context }) => {
    const { getAdminClient, rateLimit } = await import("./dragx.server");
    await rateLimit("purchase", context.userId, 10, 300);
    const db = await getAdminClient();
    const { data: settings } = await db.from("payment_settings").select("*").eq("id", true).single();
    if (!settings) throw new Error("Pricing is not configured yet.");
    const price = Number(
      plan === "DAILY" ? settings.daily_price : plan === "WEEKLY" ? settings.weekly_price : settings.monthly_price,
    );
    const { data: purchase, error } = await db
      .from("purchases")
      .insert({
        user_id: context.userId,
        plan,
        amount: price,
        currency: settings.currency as string,
        provider: "WHATSAPP",
        status: "PENDING",
      })
      .select("id")
      .single();
    if (error) throw new Error("Could not record your purchase request.");

    const label = plan.charAt(0) + plan.slice(1).toLowerCase();
    const priceLabel = `${settings.currency_symbol}${price.toLocaleString()}`;
    const message = String(settings.purchase_message)
      .replace(/\\n/g, "\n")
      .replace(/\{plan\}/g, label)
      .replace(/\{price\}/g, priceLabel)
      .replace(/\{currency\}/g, String(settings.currency))
      .replace(/\{reference\}/g, purchase.id as string);
    const number = String(settings.whatsapp_number).replace(/[^0-9]/g, "");
    return {
      purchaseId: purchase.id as string,
      whatsappConfigured: number.length > 5,
      whatsappUrl: number.length > 5 ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null,
      message,
    };
  });

export const runCalibration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => calibrateSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { isAdmin, activeEntitlement, rateLimit, resolveDevice, getAdminClient } = await import("./dragx.server");
    const { calibrate } = await import("./engine");

    const admin = await isAdmin(context.supabase, context.userId);
    if (!admin) {
      const ent = await activeEntitlement(context.userId);
      if (!ent) throw new Error("PREMIUM_REQUIRED");
    }
    await rateLimit("calibration", context.userId, 20, 300);

    const db = await getAdminClient();
    const { data: appSettings } = await db.from("app_settings").select("engine_version").eq("id", true).maybeSingle();
    const resolved = await resolveDevice(data.device);
    const result = calibrate({
      deviceLabel: data.device.toUpperCase(),
      profileData: resolved.profile,
      playStyle: data.playStyle,
      dataSource: resolved.source,
      refinement: data.refinement,
      engineVersion: (appSettings?.engine_version as string) ?? "v1.0",
    });

    const { data: row } = await db
      .from("calibrations")
      .insert({
        user_id: context.userId,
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

    return { calibrationId: (row?.id as string) ?? null, result, apiNotice: resolved.apiError };
  });

export const submitFeedback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => feedbackSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { getAdminClient, rateLimit } = await import("./dragx.server");
    await rateLimit("feedback", context.userId, 20, 300);
    const db = await getAdminClient();
    const { error } = await db.from("feedback").insert({
      calibration_id: data.calibrationId,
      user_id: context.userId,
      aim_feel: data.aim,
      headshot: data.headshot,
      comment: data.comment,
    });
    if (error) throw new Error("Could not save your feedback.");
    return { ok: true };
  });

export const myHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("calibrations")
      .select("id, device_query, play_style, profile, performance_class, confidence, engine_version, created_at")
      .order("created_at", { ascending: false })
      .limit(10);
    return data ?? [];
  });
