import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  createOrderReference,
  expiryAfterPayment,
  findPlan,
  orderMessage,
  parseDeviceId,
  whatsappUrl,
  type MirakuruPlanId,
} from "./mirakuru";

const OPEN = ["SELECTED", "BUY_CLICKED"];

function orderInput(input: unknown) {
  const value = input as { deviceId?: unknown; planId?: unknown };
  const deviceId = parseDeviceId(value?.deviceId);
  if (!deviceId) throw new Error("Enter the Device ID shown in the Mirakuru app.");
  const plan = findPlan(value.planId);
  if (!plan) throw new Error("Choose a package.");
  return { deviceId, planId: plan.id as MirakuruPlanId };
}

/** Records the choice. One open order is kept for each device and plan. */
async function saveOrder(deviceId: string, planId: MirakuruPlanId, clickedBuy: boolean) {
  const { getAdminClient, rateLimit } = await import("./dragx.server");
  await rateLimit("mirakuru-order", deviceId, 40, 600);
  const db = await getAdminClient();
  const plan = findPlan(planId)!;
  const now = new Date().toISOString();
  const change = {
    amount: plan.price,
    currency: "NGN",
    updated_at: now,
    ...(clickedBuy ? { status: "BUY_CLICKED", buy_clicked_at: now } : {}),
  };
  const update = () =>
    db
      .from("mirakuru_orders")
      .update(change)
      .eq("device_id", deviceId)
      .eq("plan", planId)
      .in("status", OPEN)
      .select("reference")
      .maybeSingle();

  const existing = await update();
  if (existing.error) throw new Error("Could not save your order. Please try again.");
  if (existing.data) return existing.data.reference as string;

  const reference = createOrderReference();
  const { error } = await db.from("mirakuru_orders").insert({
    reference,
    device_id: deviceId,
    plan: planId,
    status: "SELECTED",
    ...change,
  });
  if (!error) return reference;
  // Another request created the open order first.
  const retry = await update();
  if (retry.data) return retry.data.reference as string;
  throw new Error("Could not save your order. Please try again.");
}

export const selectMirakuruPlan = createServerFn({ method: "POST" })
  .inputValidator(orderInput)
  .handler(async ({ data }) => ({
    reference: await saveOrder(data.deviceId, data.planId, false),
  }));

export const buyMirakuruPlan = createServerFn({ method: "POST" })
  .inputValidator(orderInput)
  .handler(async ({ data }) => {
    const reference = await saveOrder(data.deviceId, data.planId, true);
    // The same numbers as DRAG X checkout, so one change in Admin → Payments moves both.
    const { getAdminClient } = await import("./dragx.server");
    const db = await getAdminClient();
    const { data: settings } = await db
      .from("payment_settings")
      .select("whatsapp_number,whatsapp_secondary_number")
      .eq("id", true)
      .maybeSingle();
    const message = orderMessage({ reference, ...data });
    const backup = String(settings?.whatsapp_secondary_number ?? "");
    return {
      reference,
      whatsappUrl: whatsappUrl(message, String(settings?.whatsapp_number ?? "")),
      backupWhatsappUrl: backup.replace(/\D/g, "") ? whatsappUrl(message, backup) : "",
    };
  });

export const adminMirakuruOrders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ({
    search: String((input as { search?: unknown })?.search ?? "")
      .replace(/[^a-zA-Z0-9-]/g, "")
      .slice(0, 40),
  }))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    let query = db
      .from("mirakuru_orders")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(200);
    if (data.search) {
      query = query.or(`reference.ilike.%${data.search}%,device_id.ilike.%${data.search}%`);
    }
    const { data: orders, error } = await query;
    if (error) throw new Error("Could not load Mirakuru orders.");
    return { orders: orders ?? [] };
  });

export const adminReviewMirakuruOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const value = input as { orderId?: unknown; action?: unknown };
    const action = String(value?.action);
    if (typeof value?.orderId !== "string") throw new Error("orderId is required");
    if (action !== "PAID" && action !== "REJECTED" && action !== "REVOKED") {
      throw new Error("Invalid action");
    }
    return { orderId: value.orderId, action: action as "PAID" | "REJECTED" | "REVOKED" };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data: order } = await db
      .from("mirakuru_orders")
      .select("*")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!order) throw new Error("Order not found.");

    const from = data.action === "REVOKED" ? ["PAID"] : [...OPEN];
    if (data.action === "PAID") from.push("REJECTED");
    const now = new Date().toISOString();
    const change: Record<string, unknown> = {
      status: data.action,
      updated_at: now,
      reviewed_by: context.userId,
    };
    if (data.action === "PAID") {
      const { data: paid, error } = await db
        .from("mirakuru_orders")
        .select("plan,expires_at")
        .eq("device_id", order.device_id)
        .eq("status", "PAID");
      if (error) throw new Error("Could not check this device's premium.");
      change.paid_at = now;
      change.expires_at = expiryAfterPayment(order.plan as string, paid ?? []);
    }
    // The status filter stops the same order being processed twice.
    const { data: updated, error } = await db
      .from("mirakuru_orders")
      .update(change)
      .eq("id", order.id)
      .in("status", from)
      .select("id")
      .maybeSingle();
    if (error || !updated) throw new Error("This order has already changed. Refresh and check it.");
    await logAudit(context.userId, `MIRAKURU_ORDER_${data.action}`, order.reference as string, {
      deviceId: order.device_id,
      plan: order.plan,
      amount: order.amount,
    });
    return { ok: true };
  });
