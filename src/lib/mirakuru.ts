/**
 * Mirakuru app premium. `price` is the one charged: never take a price from the browser.
 * `was` is the earlier price, shown crossed out on the payment page.
 */
export const MIRAKURU_PLANS = [
  { id: "DAYS_30", label: "30 DAYS", price: 2560, was: 3500, days: 30 },
  { id: "DAYS_90", label: "90 DAYS", price: 5800, was: 7500, days: 90 },
  { id: "LIFETIME", label: "LIFETIME", price: 8000, was: 10000, days: null },
] as const;

export type MirakuruPlanId = (typeof MIRAKURU_PLANS)[number]["id"];
export type MirakuruOrderStatus = "SELECTED" | "BUY_CLICKED" | "PAID" | "REJECTED" | "REVOKED";

/** Used if Admin → Payments has no number. 07068088755 in the international form wa.me needs. */
export const MIRAKURU_WHATSAPP = "2347068088755";

export const naira = (amount: number) => "₦" + amount.toLocaleString("en-NG");

/** Whole percent taken off, rounded down so the page never promises more than is given. */
export function discountPercent(plan: { price: number; was: number }) {
  return plan.was > plan.price ? Math.floor(((plan.was - plan.price) / plan.was) * 100) : 0;
}

export function findPlan(id: unknown) {
  return MIRAKURU_PLANS.find((plan) => plan.id === id) ?? null;
}

/** A Mirakuru device ID: 8 letters or numbers, or a longer Android ID (up to 32 hex characters). */
export function parseDeviceId(value: unknown): string | null {
  const id = typeof value === "string" ? value.trim().toLowerCase() : "";
  return /^(?:[a-z0-9]{8}|[a-f0-9]{9,32})$/.test(id) ? id : null;
}

/** Stricter than typing: an ordinary copied word such as "password" must not fill the form. */
export function deviceIdFromClipboard(text: unknown): string | null {
  const id = parseDeviceId(text);
  return id && /[0-9]/.test(id) && (id.length === 8 || id.length === 16) ? id : null;
}

export function createOrderReference(): string {
  return "MK-" + crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
}

export function orderMessage(order: { reference: string; deviceId: string; planId: string }) {
  const plan = findPlan(order.planId);
  if (!plan) throw new Error("Unknown plan.");
  return [
    "Hello Admin 👋",
    "",
    "I want to buy Mirakuru Premium.",
    "",
    `Order: ${order.reference}`,
    `Plan: ${plan.label}`,
    `Price: ${naira(plan.price)}`,
    `Device ID: ${order.deviceId}`,
    "",
    "Please send me the payment details.",
  ].join("\n");
}

export function whatsappUrl(message: string, number: string = MIRAKURU_WHATSAPP) {
  const digits = number.replace(/\D/g, "") || MIRAKURU_WHATSAPP;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

type PaidOrder = { plan: string; expires_at: string | null };

/** The best premium a device holds. A null expiry means lifetime. */
export function premiumFrom(paid: PaidOrder[], now = Date.now()) {
  const lifetime = paid.find((order) => order.expires_at === null);
  if (lifetime) return { active: true, plan: lifetime.plan, expiresAt: null };
  let best: PaidOrder | null = null;
  for (const order of paid) {
    const end = new Date(order.expires_at as string).getTime();
    if (end > now && (!best || end > new Date(best.expires_at as string).getTime())) best = order;
  }
  return best
    ? { active: true, plan: best.plan, expiresAt: best.expires_at }
    : { active: false, plan: null, expiresAt: null };
}

/** Expiry for a newly paid order. Time still left on the device is kept. */
export function expiryAfterPayment(planId: string, paid: PaidOrder[], now = Date.now()) {
  const plan = findPlan(planId);
  if (!plan) throw new Error("Unknown plan.");
  if (plan.days === null) return null;
  const current = premiumFrom(paid, now);
  if (current.active && current.expiresAt === null) return null;
  const from = current.expiresAt ? new Date(current.expiresAt).getTime() : now;
  return new Date(from + plan.days * 86_400_000).toISOString();
}
