import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  accessKeyCreateSchema,
  accessKeyUpdateSchema,
  adminRegisterSchema,
  appSettingsSchema,
  calibrateSchema,
  mobileApiSchema,
  paymentSettingsSchema,
  planSchema,
  socialLinkSchema,
  uploadSchema,
} from "./schemas";

/** Public: is there any admin account yet? Used to gate first-admin bootstrap. */
export const adminBootstrapStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { getAdminClient } = await import("./dragx.server");
  const db = await getAdminClient();
  const { count } = await db
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");
  return { adminExists: (count ?? 0) > 0 };
});

/** Grants the ADMIN role to the caller when no admin exists yet (first-run bootstrap). */
export const claimAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => adminRegisterSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { getAdminClient, logAudit, rateLimit } = await import("./dragx.server");
    await rateLimit("claim-admin", context.userId, 5, 600);
    const db = await getAdminClient();
    const { count } = await db
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");
    if ((count ?? 0) > 0) {
      const { data: mine } = await db
        .from("user_roles")
        .select("id")
        .eq("user_id", context.userId)
        .eq("role", "admin")
        .maybeSingle();
      if (!mine) throw new Error("Admin registration is closed. Ask an existing admin to grant you access.");
      return { ok: true, alreadyAdmin: true };
    }
    await db.from("user_roles").insert({ user_id: context.userId, role: "admin" });
    await db.from("profiles").update({ display_name: data.displayName }).eq("id", context.userId);
    await logAudit(context.userId, "ADMIN_ACCOUNT_CREATED", context.userId, { displayName: data.displayName });
    return { ok: true, alreadyAdmin: false };
  });

export const adminMe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data } = await db
      .from("profiles")
      .select("id, display_name, email, created_at, updated_at, last_login, status")
      .eq("id", context.userId)
      .maybeSingle();
    await db.from("profiles").update({ last_login: new Date().toISOString() }).eq("id", context.userId);
    return { profile: data, role: "ADMIN" as const };
  });

export const adminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const soon = new Date(now.getTime() + 24 * 3600 * 1000).toISOString();
    const nowIso = now.toISOString();

    const c = async (table: string, build: (q: any) => any) => {
      const { count } = await build(db.from(table).select("id", { count: "exact", head: true }));
      return count ?? 0;
    };

    const [totalCal, todayCal, activePremium, expiringSoon, expiredPremium, unknownDevices, feedbackCount, pendingPurchases] =
      await Promise.all([
        c("calibrations", (q) => q),
        c("calibrations", (q) => q.gte("created_at", startOfDay)),
        c("entitlements", (q) => q.eq("status", "ACTIVE").gt("expires_at", nowIso)),
        c("entitlements", (q) => q.eq("status", "ACTIVE").gt("expires_at", nowIso).lt("expires_at", soon)),
        c("entitlements", (q) => q.lt("expires_at", nowIso)),
        c("calibrations", (q) => q.eq("data_source", "ESTIMATED")),
        c("feedback", (q) => q),
        c("purchases", (q) => q.eq("status", "PENDING")),
      ]);

    const { data: devices } = await db.from("devices").select("normalized_key");
    const { data: lookups } = await db.from("device_lookups").select("success, source").limit(1000);
    const apiLookups = (lookups ?? []).filter((l) => l.source === "API");
    const apiSuccess = apiLookups.filter((l) => l.success).length;

    return {
      totalCalibrations: totalCal,
      todayCalibrations: todayCal,
      uniqueDevices: devices?.length ?? 0,
      activePremium,
      expiringSoon,
      expiredPremium,
      unknownDevices,
      feedbackCount,
      pendingPurchases,
      apiRequests: apiLookups.length,
      apiSuccessRate: apiLookups.length ? Math.round((apiSuccess / apiLookups.length) * 100) : null,
      apiFailureRate: apiLookups.length ? Math.round(((apiLookups.length - apiSuccess) / apiLookups.length) * 100) : null,
    };
  });

export const adminRevenueMetrics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const value = input as { range?: string; startDate?: string; endDate?: string };
    const allowed = ["today", "week", "month", "lastMonth", "year", "all", "custom"];
    const range = String(value?.range ?? "all");
    if (!allowed.includes(range)) throw new Error("Invalid revenue period.");
    if (range === "custom") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value.startDate ?? "")) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(String(value.endDate ?? "")) ||
          String(value.startDate) > String(value.endDate)) {
        throw new Error("Choose a valid custom date range.");
      }
    }
    return { range, startDate: value.startDate, endDate: value.endDate };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();

    // DRAG X operates primarily in Nigeria. Calculate calendar periods in Africa/Lagos (UTC+1).
    const now = new Date();
    const localNow = new Date(now.getTime() + 60 * 60 * 1000);
    const dayStart = new Date(Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate()));
    let localStart: Date | null = null;
    let localEnd: Date | null = null;
    if (data.range === "today") localStart = dayStart;
    if (data.range === "week") {
      localStart = new Date(dayStart);
      localStart.setUTCDate(localStart.getUTCDate() - ((localStart.getUTCDay() + 6) % 7));
    }
    if (data.range === "month") localStart = new Date(Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), 1));
    if (data.range === "lastMonth") {
      localStart = new Date(Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth() - 1, 1));
      localEnd = new Date(Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), 1));
    }
    if (data.range === "year") localStart = new Date(Date.UTC(localNow.getUTCFullYear(), 0, 1));
    if (data.range === "custom") {
      localStart = new Date(`${data.startDate}T00:00:00Z`);
      const endDay = new Date(`${data.endDate}T00:00:00Z`);
      endDay.setUTCDate(endDay.getUTCDate() + 1);
      localEnd = endDay;
    }
    const start = localStart ? new Date(localStart.getTime() - 60 * 60 * 1000).toISOString() : null;
    const end = localEnd ? new Date(localEnd.getTime() - 60 * 60 * 1000).toISOString() : now.toISOString();

    const totals = new Map<string, { symbol: string; amount: number; count: number }>();
    let confirmedSales = 0;
    let offset = 0;
    while (true) {
      let query = db.from("purchases")
        .select("price, currency_symbol, confirmed_at, created_at, status")
        .eq("status", "CONFIRMED")
        .order("confirmed_at", { ascending: false })
        .range(offset, offset + 999);
      if (start) query = query.gte("confirmed_at", start);
      if (end && (data.range === "lastMonth" || data.range === "custom")) query = query.lt("confirmed_at", end);
      const { data: purchases, error } = await query;
      if (error) throw new Error("Could not load confirmed purchase revenue.");
      const rows = purchases ?? [];
      for (const purchase of rows) {
        if (!purchase.confirmed_at) continue;
        const confirmedAt = new Date(purchase.confirmed_at as string).getTime();
        if (start && confirmedAt < new Date(start).getTime()) continue;
        if (end && data.range !== "lastMonth" && data.range !== "custom" && confirmedAt > new Date(end).getTime()) continue;
        const symbol = String(purchase.currency_symbol ?? "₦");
        const amount = Number(purchase.price ?? 0);
        const entry = totals.get(symbol) ?? { symbol, amount: 0, count: 0 };
        entry.amount += Number.isFinite(amount) ? amount : 0;
        entry.count += 1;
        totals.set(symbol, entry);
        confirmedSales += 1;
      }
      if (rows.length < 1000) break;
      offset += rows.length;
    }

    let pendingQuery = db.from("purchases").select("id", { count: "exact", head: true }).eq("status", "PENDING");
    if (start) pendingQuery = pendingQuery.gte("created_at", start);
    if (end && (data.range === "lastMonth" || data.range === "custom")) pendingQuery = pendingQuery.lt("created_at", end);
    const { count: pendingCount, error: pendingError } = await pendingQuery;
    if (pendingError) throw new Error("Could not load pending purchase count.");

    return {
      range: data.range,
      revenueByCurrency: Array.from(totals.values()).sort((a, b) => b.amount - a.amount),
      confirmedSales,
      averageSaleByCurrency: Array.from(totals.values()).map((item) => ({
        symbol: item.symbol,
        amount: item.count ? item.amount / item.count : 0,
      })),
      pendingPurchases: pendingCount ?? 0,
      updatedAt: now.toISOString(),
    };
  });

/* -------------------- payments -------------------- */

export const adminGetPaymentSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data } = await db.from("payment_settings").select("*").eq("id", true).single();
    return data;
  });

export const adminSavePaymentSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => paymentSettingsSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { error } = await db
      .from("payment_settings")
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq("id", true);
    if (error) throw new Error("Could not save payment settings.");
    await logAudit(context.userId, "PAYMENT_SETTINGS_UPDATED", "payment_settings", {
      currency: data.currency,
      daily: data.daily_price,
      weekly: data.weekly_price,
      monthly: data.monthly_price,
    });
    return { ok: true };
  });

/* -------------------- premium -------------------- */

export const adminPremiumRecords = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db: any = await getAdminClient();
    const [{ data: purchases }, { data: entitlements }, { data: profiles }] = await Promise.all([
      db.from("purchases").select("*").order("created_at", { ascending: false }).limit(200),
      db.from("entitlements").select("*").order("expires_at", { ascending: false }).limit(200),
      db.from("profiles").select("id, member_id, username, email, display_name"),
    ]);
    const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]));
    return {
      purchases: (purchases ?? []).map((p) => ({ ...p, user: byId.get(p.user_id as string) ?? null })),
      entitlements: (entitlements ?? []).map((e) => ({ ...e, user: byId.get(e.user_id as string) ?? null })),
      serverTime: new Date().toISOString(),
    };
  });

export const adminFindMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const query = String((input as { query?: unknown })?.query ?? "").trim().slice(0, 80);
    if (query.length < 3) throw new Error("Enter at least 3 characters.");
    return { query };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db: any = await getAdminClient();
    const q = data.query.trim();
    const [byMember, byUsername, byEmail] = await Promise.all([
      db.from("profiles").select("id,member_id,username,display_name,email,status,created_at,sensitivity_trials_used").eq("member_id", q.toUpperCase()).limit(10),
      db.from("profiles").select("id,member_id,username,display_name,email,status,created_at,sensitivity_trials_used").ilike("username", q).limit(10),
      db.from("profiles").select("id,member_id,username,display_name,email,status,created_at,sensitivity_trials_used").ilike("email", q).limit(10),
    ]);
    if (byMember.error || byUsername.error || byEmail.error) throw new Error("Could not search members.");
    const rows = Array.from(new Map([...byMember.data ?? [], ...byUsername.data ?? [], ...byEmail.data ?? []].map((p) => [p.id, p])).values()).slice(0, 20);
    const ids = (rows ?? []).map((p) => p.id as string);
    const { data: entitlements } = ids.length
      ? await db.from("entitlements").select("id,user_id,plan,status,expires_at").in("user_id", ids).order("expires_at", { ascending: false })
      : { data: [] };
    const { data: app } = await db.from("app_settings").select("free_trial_limit").eq("id", true).single();
    const limit = Number(app?.free_trial_limit ?? 1);
    return (rows ?? []).map((p) => ({
      ...p,
      freeTrialsLeft: Math.max(0, limit - Number(p.sensitivity_trials_used ?? 0)),
      entitlements: (entitlements ?? []).filter((e) => e.user_id === p.id),
    }));
  });

/** Lets a member whose free trial is used up run one more. */
export const adminGiveFreeTrial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const userId = String((input as { userId?: unknown })?.userId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new Error("Choose a member.");
    return { userId };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db: any = await getAdminClient();
    const { data: app, error: appError } = await db.from("app_settings")
      .select("free_trial_enabled,free_trial_limit").eq("id", true).single();
    if (appError) throw new Error("Could not load free trial settings.");
    const limit = Number(app?.free_trial_limit ?? 1);
    if (!app?.free_trial_enabled || limit < 1) throw new Error("Turn on free trials in Settings first.");
    // Only lowers a used-up count, so pressing twice never stacks trials.
    const { data: updated, error } = await db.from("profiles")
      .update({ sensitivity_trials_used: limit - 1, updated_at: new Date().toISOString() })
      .eq("id", data.userId).eq("status", "ACTIVE").gte("sensitivity_trials_used", limit)
      .select("id,username").maybeSingle();
    if (error) throw new Error("Could not give a free trial.");
    if (!updated) throw new Error("This member already has a free trial, or the account is not active.");
    await logAudit(context.userId, "FREE_TRIAL_GRANTED", data.userId, { username: updated.username });
    return { ok: true, username: updated.username as string | null };
  });

export const adminGrantMemberPremium = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const v = input as { memberId?: unknown; plan?: unknown; features?: unknown };
    const memberId = String(v?.memberId ?? "").trim();
    const plan = String(v?.plan ?? "");
    if (!/^DX-[A-F0-9]{10}$/i.test(memberId)) throw new Error("Enter a valid DRAG X Member ID.");
    if (!["DAILY", "WEEKLY", "MONTHLY"].includes(plan)) throw new Error("Choose a valid premium plan.");
    const features = v.features && typeof v.features === "object" ? v.features as { sensitivity?: unknown; file_support?: unknown } : { sensitivity: true, file_support: false };
    const selected = { sensitivity: features.sensitivity === true, file_support: features.file_support === true };
    if (!selected.sensitivity && !selected.file_support) throw new Error("Select at least one service.");
    return { memberId, plan: plan as "DAILY" | "WEEKLY" | "MONTHLY", features: selected };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit, PLAN_DURATION_MS } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db: any = await getAdminClient();
    const { data: member, error: memberError } = await db.from("profiles")
      .select("id,member_id,username,email,status").eq("member_id", data.memberId.toUpperCase()).maybeSingle();
    if (memberError || !member) throw new Error("No member found with that Member ID.");
    if (member.status !== "ACTIVE") throw new Error("This account is not active.");
    const now = new Date();
    const { data: active } = await db.from("entitlements").select("expires_at")
      .eq("user_id", member.id).eq("status", "ACTIVE").gt("expires_at", now.toISOString())
      .order("expires_at", { ascending: false }).limit(1).maybeSingle();
    const from = active ? new Date(active.expires_at as string) : now;
    const expires = new Date(from.getTime() + PLAN_DURATION_MS[data.plan]);
    const { error } = await db.from("entitlements").insert({
      user_id: member.id, purchase_id: null, plan: data.plan,
      activated_at: now.toISOString(), expires_at: expires.toISOString(),
      activated_by: context.userId, status: "ACTIVE", features: data.features,
    });
    if (error) throw new Error("Could not grant premium to this member.");
    await logAudit(context.userId, "PREMIUM_MANUALLY_GRANTED", member.id as string, {
      memberId: member.member_id, username: member.username, plan: data.plan, features: data.features, expiresAt: expires.toISOString(),
    });
    return { ok: true, memberId: member.member_id, username: member.username, plan: data.plan, features: data.features, expiresAt: expires.toISOString() };
  });

export const adminActivatePremium = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { purchaseId: string };
    if (typeof i?.purchaseId !== "string") throw new Error("purchaseId is required");
    return { purchaseId: i.purchaseId };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit, PLAN_DURATION_MS } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data: purchase } = await db.from("purchases").select("*").eq("id", data.purchaseId).maybeSingle();
    if (!purchase) throw new Error("Purchase not found.");
    if (purchase.status === "CONFIRMED") throw new Error("This purchase is already confirmed.");

    const now = new Date();
    const { data: existing } = await db
      .from("entitlements")
      .select("expires_at")
      .eq("user_id", purchase.user_id)
      .eq("status", "ACTIVE")
      .gt("expires_at", now.toISOString())
      .order("expires_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const from = existing ? new Date(existing.expires_at as string) : now;
    const expires = new Date(from.getTime() + PLAN_DURATION_MS[purchase.plan as string]!);

    await db
      .from("purchases")
      .update({ status: "CONFIRMED", confirmed_at: now.toISOString(), confirmed_by: context.userId })
      .eq("id", purchase.id);
    const { error } = await db.from("entitlements").insert({
      user_id: purchase.user_id,
      purchase_id: purchase.id,
      plan: purchase.plan,
      activated_at: now.toISOString(),
      expires_at: expires.toISOString(),
      activated_by: context.userId,
      status: "ACTIVE",
      features: purchase.features ?? { sensitivity: true, file_support: false },
    });
    if (error) throw new Error("Could not activate premium.");
    await logAudit(context.userId, "PREMIUM_ACTIVATED", purchase.user_id as string, {
      plan: purchase.plan,
      purchaseId: purchase.id,
      expiresAt: expires.toISOString(),
    });
    return { ok: true, expiresAt: expires.toISOString() };
  });

export const adminUpdateEntitlement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { entitlementId: string; action: "REVOKE" | "REVOKE_FILES" | "REVOKE_SENSITIVITY" | "EXTEND"; plan?: string };
    if (typeof i?.entitlementId !== "string") throw new Error("entitlementId is required");
    if (!["REVOKE", "REVOKE_FILES", "REVOKE_SENSITIVITY", "EXTEND"].includes(i.action)) throw new Error("Invalid action");
    return { entitlementId: i.entitlementId, action: i.action, plan: i.plan ? planSchema.parse(i.plan) : "DAILY" };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit, PLAN_DURATION_MS } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data: ent } = await db.from("entitlements").select("*").eq("id", data.entitlementId).maybeSingle();
    if (!ent) throw new Error("Entitlement not found.");

    if (data.action === "REVOKE") {
      await db.from("entitlements").update({ status: "REVOKED" }).eq("id", ent.id);
      await logAudit(context.userId, "PREMIUM_REVOKED", ent.user_id as string, { entitlementId: ent.id });
      return { ok: true };
    }
    if (data.action === "REVOKE_FILES" || data.action === "REVOKE_SENSITIVITY") {
      const features = { ...(ent.features ?? { sensitivity: true, file_support: false }) } as Record<string, boolean>;
      features[data.action === "REVOKE_FILES" ? "file_support" : "sensitivity"] = false;
      const allDisabled = !features.sensitivity && !features.file_support;
      const { error } = await db.from("entitlements").update({ features, ...(allDisabled ? { status: "REVOKED" } : {}) }).eq("id", ent.id);
      if (error) throw new Error("Could not revoke the selected service.");
      await logAudit(context.userId, data.action, ent.user_id as string, { entitlementId: ent.id, features });
      return { ok: true, features };
    }
    const base = new Date(ent.expires_at as string);
    const from = base.getTime() > Date.now() ? base : new Date();
    const expires = new Date(from.getTime() + PLAN_DURATION_MS[data.plan]!);
    await db
      .from("entitlements")
      .update({ expires_at: expires.toISOString(), status: "ACTIVE" })
      .eq("id", ent.id);
    await logAudit(context.userId, "PREMIUM_EXTENDED", ent.user_id as string, {
      entitlementId: ent.id,
      plan: data.plan,
      expiresAt: expires.toISOString(),
    });
    return { ok: true, expiresAt: expires.toISOString() };
  });

/* -------------------- mobile api -------------------- */

export const adminGetMobileApi = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient, MOBILEAPI_DEFAULT_URL } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data } = await db.from("mobile_api_config").select("*").eq("id", true).single();
    const key = data?.api_key as string | null;
    return {
      api_url: (data?.api_url as string | null) || MOBILEAPI_DEFAULT_URL,
      auth_header: (data?.auth_header as string) || "Authorization",
      auth_method: (data?.auth_method as string) || "TOKEN_HEADER",
      key_set: Boolean(key),
      key_preview: key ? `${"•".repeat(Math.max(0, Math.min(key.length, 12)))}${key.slice(-4)}` : null,
      status: (data?.status as string) ?? "NOT_CONFIGURED",
      last_success_at: data?.last_success_at ?? null,
      last_error: data?.last_error ?? null,
      last_error_at: data?.last_error_at ?? null,
      last_response_ms: data?.last_response_ms ?? null,
      last_http_status: data?.last_http_status ?? null,
      last_auth_method: data?.last_auth_method ?? null,
      last_response_body: data?.last_response_body ?? null,
    };
  });

export const adminSaveMobileApi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => mobileApiSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const patch: Record<string, unknown> = {
      api_url: data.api_url || null,
      auth_header: data.auth_method === "QUERY_PARAM" ? "none" : "Authorization",
      auth_method: data.auth_method,
      updated_at: new Date().toISOString(),
      status: data.api_url ? "CONFIGURED" : "NOT_CONFIGURED",
    };
    if (data.api_key) patch["api_key"] = data.api_key;
    const { error } = await db.from("mobile_api_config").update(patch).eq("id", true);
    if (error) throw new Error("Could not save the device API configuration.");
    await logAudit(context.userId, "MOBILE_API_SETTINGS_UPDATED", "mobile_api_config", {
      api_url: data.api_url,
      auth_method: data.auth_method,
    });
    return { ok: true };
  });

export const adminTestMobileApi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const q = (input as { query?: string })?.query;
    return { query: typeof q === "string" && q.trim() ? q.trim().slice(0, 60) : "Sony Xperia 5 V" };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, diagnoseMobileApi, normalizeApiPayload, normalizeDeviceKey, rateLimit } =
      await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    await rateLimit("api-test", context.userId, 15, 300);

    const diag = await diagnoseMobileApi(data.query);
    const success = diag.success;
    const last = diag.attempts[diag.attempts.length - 1] ?? null;
    const reported = success ?? last;
    const db = await getAdminClient();
    const now = new Date().toISOString();

    // A connection is only CONNECTED on a real HTTP 200 from the provider.
    await db
      .from("mobile_api_config")
      .update(
        success
          ? {
              status: "CONNECTED",
              last_success_at: now,
              last_response_ms: success.ms,
              last_error: null,
              last_http_status: success.status,
              last_auth_method: success.authMethod,
              last_response_body: null,
            }
          : {
              status: "ERROR",
              last_error: reported ? `${reported.error ?? "Request failed"}${reported.apiMessage ? ` — ${reported.apiMessage}` : ""}` : "Request failed",
              last_error_at: now,
              last_response_ms: reported?.ms ?? null,
              last_http_status: reported?.status ?? null,
              last_auth_method: reported?.authMethod ?? null,
              last_response_body: reported ? JSON.stringify(reported.body).slice(0, 2000) : null,
            },
      )
      .eq("id", true);

    await db.from("device_lookups").insert({
      normalized_key: normalizeDeviceKey(data.query),
      success: Boolean(success),
      source: "API",
      error: success ? null : (reported?.error ?? "Request failed"),
      response_ms: reported?.ms ?? 0,
    });

    console.error("[MobileAPI diagnostics]", JSON.stringify(diag.attempts.map((a) => ({
      method: a.authMethod, endpoint: a.endpoint, status: a.status, ms: a.ms, apiMessage: a.apiMessage,
    }))));

    return {
      ok: Boolean(success),
      query: data.query,
      endpointTemplate: diag.endpointTemplate,
      configured: diag.configured,
      keySet: diag.keySet,
      configuredMethod: diag.configuredMethod,
      httpStatus: reported?.status ?? null,
      ms: reported?.ms ?? 0,
      error: success ? null : (reported?.error ?? "Request failed"),
      attempts: diag.attempts.map((a) => ({
        authMethod: a.authMethod,
        authLabel: a.authLabel,
        endpoint: a.endpoint,
        status: a.status,
        ok: a.ok,
        ms: a.ms,
        diagnostic: a.diagnostic,
        apiMessage: a.apiMessage,
        bodyPreview: typeof a.body === "string" ? a.body.slice(0, 1200) : JSON.stringify(a.body ?? null).slice(0, 1200),
        error: a.error,
      })),
      normalized: success ? normalizeApiPayload(success.body, normalizeDeviceKey(data.query)) : null,
      sample: success ? JSON.stringify(success.body).slice(0, 1200) : null,
    };
  });

/* -------------------- devices & files -------------------- */

export const adminDevices = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ({ search: String((input as { search?: string })?.search ?? "").slice(0, 60) }))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, normalizeDeviceKey } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    let q = db.from("devices").select("*").order("calibration_count", { ascending: false }).limit(100);
    if (data.search.trim()) q = q.ilike("normalized_key", `%${normalizeDeviceKey(data.search)}%`);
    const [{ data: devices }, { data: lookups }] = await Promise.all([
      q,
      db.from("device_lookups").select("*").order("created_at", { ascending: false }).limit(50),
    ]);
    return { devices: devices ?? [], lookups: lookups ?? [] };
  });

export const adminUploadDeviceFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => uploadSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    const { parseDeviceFile } = await import("./parse-upload.server");
    await assertAdmin(context.supabase, context.userId);

    const empty = { ok: false as const, imported: 0, skipped: 0, duplicates: 0, sample: [] as { key: string; brand: string | null; model: string | null }[] };

    let parsed;
    try {
      parsed = parseDeviceFile(data.filename, data.content);
    } catch (e) {
      return { ...empty, error: e instanceof Error ? e.message : "Unsupported file." };
    }

    const skipped = parsed.invalid;
    // Same key twice in one batch breaks a single upsert; keep the last occurrence.
    const byKey = new Map<string, (typeof parsed.devices)[number]>();
    for (const d of parsed.devices) byKey.set(d.normalized_key, d);
    const duplicates = parsed.devices.length - byKey.size;

    const now = new Date().toISOString();
    const rows = [...byKey.values()].map((d) => ({
      normalized_key: d.normalized_key,
      brand: d.brand,
      model: d.model,
      specs: d.specs,
      source: "UPLOAD" as const,
      fetched_at: now,
    }));

    if (rows.length === 0) {
      return { ...empty, skipped, error: "No valid device rows found in this file." };
    }

    const db = await getAdminClient();
    const CHUNK = 250;
    let imported = 0;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK);
      const { error } = await db.from("devices").upsert(chunk, { onConflict: "normalized_key" });
      if (error) {
        console.error("[device-upload] upsert failed", error);
        return {
          ...empty,
          imported,
          skipped,
          duplicates,
          error: `Saved ${imported} record(s), then the database rejected row ${i + 1}: ${error.message}${error.hint ? ` (${error.hint})` : ""}`,
        };
      }
      imported += chunk.length;
    }

    await logAudit(context.userId, "DEVICE_FILE_UPLOADED", data.filename, { devices: imported, skipped, duplicates });
    return {
      ok: true as const,
      imported,
      skipped,
      duplicates,
      error: null as string | null,
      sample: rows.slice(0, 5).map((r) => ({ key: r.normalized_key, brand: r.brand, model: r.model })),
    };
  });


/* -------------------- admin calibration test -------------------- */

export const adminTestCalibration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => calibrateSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, resolveDevice } = await import("./dragx.server");
    const { calibrate } = await import("./engine");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data: app } = await db.from("app_settings").select("engine_version").eq("id", true).maybeSingle();
    const resolved = await resolveDevice(data.device);

    // Learn from prior outcomes for this normalized device. Only use a learned
    // pattern after multiple recorded runs, and average bounded slider values.
    const { data: priorRuns } = await db
      .from("calibrations")
      .select("result")
      .eq("normalized_key", resolved.key)
      .order("created_at", { ascending: false })
      .limit(30);
    const learnedRows = (priorRuns ?? [])
      .map((row) => (row.result as { sensitivity?: Record<string, unknown> } | null)?.sensitivity)
      .filter((value): value is Record<string, unknown> => Boolean(value) &&
        ["general", "red_dot", "scope_2x", "scope_4x", "sniper", "free_look"].every((key) =>
          typeof value?.[key] === "number" && Number.isFinite(value[key])));
    const learnedPattern = learnedRows.length >= 2 ? {
      general: Math.round(learnedRows.reduce((sum, row) => sum + Number(row.general), 0) / learnedRows.length),
      red_dot: Math.round(learnedRows.reduce((sum, row) => sum + Number(row.red_dot), 0) / learnedRows.length),
      scope_2x: Math.round(learnedRows.reduce((sum, row) => sum + Number(row.scope_2x), 0) / learnedRows.length),
      scope_4x: Math.round(learnedRows.reduce((sum, row) => sum + Number(row.scope_4x), 0) / learnedRows.length),
      sniper: Math.round(learnedRows.reduce((sum, row) => sum + Number(row.sniper), 0) / learnedRows.length),
      free_look: Math.round(learnedRows.reduce((sum, row) => sum + Number(row.free_look), 0) / learnedRows.length),
    } : null;

    const result = calibrate({
      deviceLabel: data.device.toUpperCase(),
      profileData: resolved.profile,
      platform: /ios|iphone/i.test(resolved.profile.os ?? data.device) ? "IPHONE" : "ANDROID",
      playStyle: data.playStyle,
      dataSource: resolved.source,
      cached: resolved.fromCache,
      learnedPattern,
      smallestWidth: /ios|iphone/i.test(resolved.profile.os ?? data.device) ? null : 360,
      refinement: data.refinement,
      engineVersion: (app?.engine_version as string) ?? "v1.0",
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
    return { calibrationId: (row?.id as string) ?? null, result, apiNotice: resolved.apiError };
  });

/* -------------------- settings, feedback, audit -------------------- */

export const adminGetSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data } = await db.from("app_settings").select("*").eq("id", true).single();
    return data;
  });

export const adminSaveSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => appSettingsSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { error } = await db
      .from("app_settings")
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq("id", true);
    if (error) throw new Error("Could not save settings.");
    await logAudit(context.userId, "CALIBRATION_CONFIG_CHANGED", "app_settings", { engine: data.engine_version });
    return { ok: true };
  });

export const adminActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const [{ data: logs }, { data: feedback }, { data: calibrations }, { data: profiles }] = await Promise.all([
      db.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(60),
      db.from("feedback").select("*").order("created_at", { ascending: false }).limit(60),
      db
        .from("calibrations")
        .select("id, device_query, performance_class, profile, play_style, confidence, data_source, engine_version, created_at")
        .order("created_at", { ascending: false })
        .limit(60),
      db.from("profiles").select("id, display_name, email"),
    ]);
    const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]));
    return {
      logs: (logs ?? []).map((l) => ({ ...l, admin: byId.get(l.admin_id as string) ?? null })),
      feedback: feedback ?? [],
      calibrations: calibrations ?? [],
    };
  });

/* -------------------- access keys -------------------- */

export const adminAccessKeys = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data } = await db.from("access_keys").select("*").order("created_at", { ascending: false }).limit(300);
    return { keys: data ?? [], serverTime: new Date().toISOString() };
  });

export const adminCreateAccessKeys = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => accessKeyCreateSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, generateKeyCode, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const rows = Array.from({ length: data.quantity }, (_, i) => ({
      code: (data.code && data.quantity === 1 ? data.code : generateKeyCode()).toUpperCase(),
      plan: data.plan,
      duration_hours: data.durationHours,
      max_uses: 2147483647,
      note: data.note,
      created_by: context.userId,
      _i: i,
    })).map(({ _i, ...r }) => r);
    const { data: inserted, error } = await db.from("access_keys").insert(rows).select("code");
    if (error) throw new Error("Could not create the access keys. The code may already exist.");
    await logAudit(context.userId, "ACCESS_KEYS_CREATED", null, { count: rows.length, plan: data.plan });
    return { codes: (inserted ?? []).map((r) => r.code as string) };
  });

export const adminUpdateAccessKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => accessKeyUpdateSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const now = new Date();
    if (data.action === "DELETE") {
      await db.from("access_keys").delete().eq("id", data.id);
    } else if (data.action === "CANCEL") {
      await db.from("access_keys").update({ status: "CANCELLED", updated_at: now.toISOString() }).eq("id", data.id);
    } else if (data.action === "REACTIVATE") {
      await db.from("access_keys").update({ status: "ACTIVE", updated_at: now.toISOString() }).eq("id", data.id);
    } else if (data.action === "UNLIMIT") {
      await db.from("access_keys").update({ max_uses: 2147483647, updated_at: now.toISOString() }).eq("id", data.id);
    } else {
      const { data: key } = await db.from("access_keys").select("expires_at").eq("id", data.id).maybeSingle();
      const from = key?.expires_at ? new Date(key.expires_at as string) : now;
      const base = from.getTime() > now.getTime() ? from : now;
      await db
        .from("access_keys")
        .update({
          status: "ACTIVE",
          expires_at: new Date(base.getTime() + (data.extendHours ?? 24) * 3600 * 1000).toISOString(),
          updated_at: now.toISOString(),
        })
        .eq("id", data.id);
    }
    await logAudit(context.userId, `ACCESS_KEY_${data.action}`, data.id, {});
    return { ok: true };
  });

/* -------------------- social links -------------------- */

export const adminSocialLinks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data } = await db.from("social_links").select("*").order("sort_order", { ascending: true });
    return data ?? [];
  });

export const adminSaveSocialLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => socialLinkSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const payload = {
      platform: data.platform,
      label: data.label,
      url: data.url,
      action_text: data.action_text,
      active: data.active,
      sort_order: data.sort_order,
      updated_at: new Date().toISOString(),
    };
    const { error } = data.id
      ? await db.from("social_links").update(payload).eq("id", data.id)
      : await db.from("social_links").insert(payload);
    if (error) throw new Error("Could not save the social media link.");
    await logAudit(context.userId, "SOCIAL_LINK_SAVED", data.id ?? null, { platform: data.platform });
    return { ok: true };
  });

export const adminDeleteSocialLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { id: string };
    if (typeof i?.id !== "string") throw new Error("id is required");
    return { id: i.id };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    await db.from("social_links").delete().eq("id", data.id);
    await logAudit(context.userId, "SOCIAL_LINK_DELETED", data.id, {});
    return { ok: true };
  });


/** Permanently clears one admin dashboard dataset. Admin-only and allowlisted. */
export const adminClearDashboardData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const target = (input as { target?: string })?.target;
    if (target !== "activity" && target !== "feedback" && target !== "calibrations") {
      throw new Error("Choose a valid dataset to delete.");
    }
    return { target };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const table = data.target === "activity" ? "audit_logs" : data.target;
    // Explicit table allowlist above; delete is intentionally permanent.
    const { error, count } = await db.from(table).delete({ count: "exact" }).not("id", "is", null);
    if (error) throw new Error(`Could not delete ${data.target} records.`);
    return { ok: true, deleted: count ?? 0, target: data.target };
  });
