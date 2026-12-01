import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import {
  MIRAKURU_PLANS,
  deviceIdFromClipboard,
  discountPercent,
  findPlan,
  naira,
  parseDeviceId,
  type MirakuruPlanId,
} from "@/lib/mirakuru";
import { buyMirakuruPlan, selectMirakuruPlan } from "@/lib/mirakuru.functions";

export const Route = createFileRoute("/mirakuru-premium")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Mirakuru Premium — DRAG X" }, { name: "robots", content: "noindex" }],
  }),
  component: MirakuruPremiumPage,
});

function MirakuruPremiumPage() {
  const select = useServerFn(selectMirakuruPlan);
  const buy = useServerFn(buyMirakuruPlan);
  const [query] = useState(() => new URLSearchParams(window.location.search));
  const fromApp = parseDeviceId(query.get("device"));
  const [deviceId, setDeviceId] = useState(fromApp ?? "");
  const [planId, setPlanId] = useState<MirakuruPlanId | null>(
    () => findPlan(query.get("plan"))?.id ?? null,
  );
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState<{
    reference: string;
    whatsappUrl: string;
    backupWhatsappUrl: string;
  } | null>(null);
  const plan = findPlan(planId);
  const validId = parseDeviceId(deviceId);

  // Fill in a device ID the user copied in the app. Browsers may ask permission first, or only
  // allow this after a tap, so the paste button below stays available.
  useEffect(() => {
    if (fromApp) return;
    async function fill() {
      try {
        const found = deviceIdFromClipboard(await navigator.clipboard.readText());
        // Never replace an ID that is already complete.
        if (found) setDeviceId((current) => (parseDeviceId(current) ? current : found));
      } catch {
        // Not allowed here: the user can paste it instead.
      }
    }
    void fill();
    // Try again when the user comes back from the app.
    window.addEventListener("focus", fill);
    return () => window.removeEventListener("focus", fill);
  }, [fromApp]);

  async function paste() {
    try {
      const found = parseDeviceId(await navigator.clipboard.readText());
      if (found) setDeviceId(found);
      else toast.error("Copy your Device ID in the Mirakuru app first.");
    } catch {
      toast.error("Your browser blocked pasting. Press and hold the box, then tap Paste.");
    }
  }

  // Every chosen package is recorded for the admin, including the one picked in the app.
  useEffect(() => {
    setOrder(null);
    if (!validId || !planId) return;
    // Wait for typing to finish.
    const timer = window.setTimeout(() => {
      select({ data: { deviceId: validId, planId } }).catch((e) =>
        console.error("mirakuru select", e),
      );
    }, 600);
    return () => window.clearTimeout(timer);
  }, [validId, planId, select]);

  async function confirm() {
    if (!validId || !planId) return;
    setBusy(true);
    try {
      const result = await buy({ data: { deviceId: validId, planId } });
      setOrder(result);
      window.location.assign(result.whatsappUrl);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create your order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-md space-y-4">
        <h1 className="display text-2xl tracking-wider">MIRAKURU PREMIUM</h1>
        <Panel>
          <Field
            label="DEVICE ID"
            hint={
              fromApp ? "Filled in by the app" : "Copy it from Profile in the app, then come back"
            }
          >
            <input
              className={inputClass + " font-mono"}
              value={deviceId}
              readOnly={Boolean(fromApp)}
              maxLength={32}
              onChange={(e) => setDeviceId(e.target.value)}
            />
          </Field>
          {fromApp ? null : (
            <button type="button" className="mt-2 text-xs text-primary underline" onClick={paste}>
              Paste Device ID
            </button>
          )}
          <div className="mt-4 space-y-2" role="radiogroup" aria-label="Choose your package">
            {MIRAKURU_PLANS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={planId === item.id}
                disabled={busy}
                onClick={() => setPlanId(item.id)}
                className={`flex w-full items-center justify-between rounded-xl border p-4 text-left ${
                  planId === item.id ? "border-primary bg-primary/10" : "border-border"
                }`}
              >
                <span>
                  <span className="block text-sm font-bold tracking-widest">{item.label}</span>
                  <span className="mt-1 inline-block rounded-full bg-primary px-2 py-0.5 text-[10px] font-black tracking-wider text-primary-foreground">
                    {discountPercent(item)}% OFF
                  </span>
                </span>
                <span className="text-right">
                  <del className="block text-sm text-muted-foreground">
                    <span className="sr-only">Old price </span>
                    {naira(item.was)}
                  </del>
                  <span className="block text-lg font-black text-primary">
                    <span className="sr-only">New price </span>
                    {naira(item.price)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </Panel>
        <Panel>
          <h2 className="display text-sm tracking-widest">CONFIRM YOUR PURCHASE</h2>
          <p className="mt-3 break-all text-sm text-muted-foreground">
            {plan && validId
              ? `${plan.label} of Mirakuru Premium for ${naira(plan.price)}, on device ${validId}.`
              : "Choose a package and check your Device ID."}
          </p>
          <NeonButton
            className="mt-4 w-full"
            disabled={!plan || !validId || busy}
            onClick={() => void confirm()}
          >
            {busy ? "PLEASE WAIT…" : plan ? `BUY · ${naira(plan.price)}` : "BUY"}
          </NeonButton>
          {order ? (
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Order <b className="text-foreground">{order.reference}</b> saved.{" "}
              <a className="text-primary underline" href={order.whatsappUrl}>
                Open WhatsApp
              </a>{" "}
              and send the message. Premium starts after the admin confirms your payment.
              {order.backupWhatsappUrl ? (
                <>
                  {" "}
                  No reply?{" "}
                  <a className="text-primary underline" href={order.backupWhatsappUrl}>
                    Use the backup number
                  </a>
                  .
                </>
              ) : null}
            </p>
          ) : (
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Buy opens WhatsApp with your order written for you. Premium starts after payment is
              confirmed.
            </p>
          )}
        </Panel>
      </div>
    </main>
  );
}
