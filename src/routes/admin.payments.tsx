import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { adminGetPaymentSettings, adminSavePaymentSettings } from "@/lib/admin.functions";
import { paymentSettingsSchema } from "@/lib/schemas";

export const Route = createFileRoute("/admin/payments")({
  head: () => ({ meta: [{ title: "Payment Settings — DRAG X" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: PaymentsPage,
});

type Form = {
  currency: string; currency_symbol: string;
  daily_price: string; weekly_price: string; monthly_price: string;
  sensitivity_enabled: boolean; file_support_enabled: boolean;
  file_support_daily_price: string; file_support_weekly_price: string; file_support_monthly_price: string;
  payment_instructions: string; bank_details: string; payment_links: string; whatsapp_number: string; whatsapp_secondary_number: string; whatsapp_message_template: string;
};
const EMPTY: Form = {
  currency: "NGN", currency_symbol: "₦", daily_price: "500", weekly_price: "2000", monthly_price: "5000",
  sensitivity_enabled: true, file_support_enabled: true,
  file_support_daily_price: "0", file_support_weekly_price: "0", file_support_monthly_price: "0",
  payment_instructions: "", bank_details: "", payment_links: "", whatsapp_number: "", whatsapp_secondary_number: "", whatsapp_message_template: "Hello DRAG X Admin 👋\n\nI would like to purchase DRAG X Premium.\n\nPlan: {plan} ({duration})\nService(s): {services}\nTotal: {price}\nUsername: {username}\n\nPlease send me the payment details.\n\nThank you.",
};

function PaymentsPage() {
  const qc = useQueryClient();
  const get = useServerFn(adminGetPaymentSettings);
  const save = useServerFn(adminSavePaymentSettings);
  const [form, setForm] = useState<Form>(EMPTY);
  const q = useQuery({ queryKey: ["admin-payment-settings"], queryFn: () => get({}), retry: false });

  useEffect(() => {
    if (!q.data) return;
    const d = q.data as Record<string, unknown>;
    setForm({
      currency: String(d.currency ?? "NGN"), currency_symbol: String(d.currency_symbol ?? "₦"),
      daily_price: String(d.daily_price ?? 500), weekly_price: String(d.weekly_price ?? 2000), monthly_price: String(d.monthly_price ?? 5000),
      sensitivity_enabled: d.sensitivity_enabled !== false, file_support_enabled: d.file_support_enabled !== false,
      file_support_daily_price: String(d.file_support_daily_price ?? 0), file_support_weekly_price: String(d.file_support_weekly_price ?? 0), file_support_monthly_price: String(d.file_support_monthly_price ?? 0),
      payment_instructions: String(d.payment_instructions ?? ""), bank_details: String(d.bank_details ?? ""), payment_links: String(d.payment_links ?? ""), whatsapp_number: String(d.whatsapp_number ?? ""), whatsapp_secondary_number: String(d.whatsapp_secondary_number ?? ""), whatsapp_message_template: String(d.whatsapp_message_template ?? EMPTY.whatsapp_message_template),
    });
  }, [q.data]);

  const m = useMutation({
    mutationFn: (payload: unknown) => save({ data: payload }),
    onSuccess: () => {
      toast.success("Payment settings saved and live.");
      qc.invalidateQueries({ queryKey: ["admin-payment-settings"] });
      qc.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: e => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));
  const toggle = (k: "sensitivity_enabled" | "file_support_enabled") =>
    setForm(f => ({ ...f, [k]: !f[k] }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = paymentSettingsSchema.safeParse({
      ...form,
      daily_price: Number(form.daily_price), weekly_price: Number(form.weekly_price), monthly_price: Number(form.monthly_price),
      file_support_daily_price: Number(form.file_support_daily_price), file_support_weekly_price: Number(form.file_support_weekly_price), file_support_monthly_price: Number(form.file_support_monthly_price),
    });
    if (!parsed.success) return toast.error(parsed.error.issues[0]?.message ?? "Check the pricing fields.");
    m.mutate(parsed.data);
  }

  return <AdminShell title="PAYMENT & PREMIUM SETTINGS">
    <form onSubmit={submit} className="grid gap-5 xl:grid-cols-2">
      <Panel>
        <h2 className="display text-sm tracking-widest">SERVICE AVAILABILITY</h2>
        <p className="mt-2 text-xs text-muted-foreground">Choose which premium services customers can select. Turning a service off hides it from checkout for new purchases.</p>
        <div className="mt-5 space-y-3">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border p-4"><span><b className="block text-sm text-foreground">Sensitivity</b><small className="text-muted-foreground">Device-aware premium calibration</small></span><input type="checkbox" checked={form.sensitivity_enabled} onChange={() => toggle("sensitivity_enabled")} className="h-5 w-5 accent-orange-500"/></label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border p-4"><span><b className="block text-sm text-foreground">File Support</b><small className="text-muted-foreground">Access to published Download Center files</small></span><input type="checkbox" checked={form.file_support_enabled} onChange={() => toggle("file_support_enabled")} className="h-5 w-5 accent-orange-500"/></label>
        </div>
      </Panel>
      <Panel>
        <h2 className="display text-sm tracking-widest">SENSITIVITY PRICING</h2>
        <p className="mt-2 text-xs text-muted-foreground">Default prices: Daily ₦500, Weekly ₦2,000 and Monthly ₦5,000. Monthly is marked as not recommended on checkout.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Currency code"><input className={inputClass} value={form.currency} onChange={set("currency")}/></Field>
          <Field label="Currency symbol"><input className={inputClass} value={form.currency_symbol} onChange={set("currency_symbol")}/></Field>
          <Field label="Daily · 24 hours"><input className={inputClass} type="number" min="0" value={form.daily_price} onChange={set("daily_price")}/></Field>
          <Field label="Weekly · 7 days"><input className={inputClass} type="number" min="0" value={form.weekly_price} onChange={set("weekly_price")}/></Field>
          <Field label="Monthly · 30 days"><input className={inputClass} type="number" min="0" value={form.monthly_price} onChange={set("monthly_price")}/></Field>
        </div>
      </Panel>
      <Panel>
        <h2 className="display text-sm tracking-widest">FILE SUPPORT ADD-ON PRICING</h2>
        <p className="mt-2 text-xs text-muted-foreground">Set the extra fee for File Support for each duration. Keep a price at ₦0 only if you intend that add-on to be free; a zero price is disabled on the customer checkout until configured.</p>
        <div className="mt-4 grid gap-4">
          <Field label="Daily file support · extra fee"><input className={inputClass} type="number" min="0" value={form.file_support_daily_price} onChange={set("file_support_daily_price")}/></Field>
          <Field label="Weekly file support · extra fee"><input className={inputClass} type="number" min="0" value={form.file_support_weekly_price} onChange={set("file_support_weekly_price")}/></Field>
          <Field label="Monthly file support · extra fee"><input className={inputClass} type="number" min="0" value={form.file_support_monthly_price} onChange={set("file_support_monthly_price")}/></Field>
        </div>
      </Panel>
      <Panel>
        <h2 className="display text-sm tracking-widest">WHATSAPP CHECKOUT</h2>
        <p className="mt-2 text-xs text-muted-foreground">Customers are sent to this WhatsApp number after selecting a plan. The message is filled with their selected plan, services and calculated total.</p>
        <div className="mt-4 space-y-4">
          <Field label="WhatsApp payment number" hint="Use international format, e.g. +2348012345678. Do not include a WhatsApp URL."><input className={inputClass} type="tel" value={form.whatsapp_number} onChange={set("whatsapp_number")} placeholder="+2348012345678"/></Field>
          <Field label="Backup WhatsApp number" hint="Shown to customers after Buy, in case the main number does not reply. Leave empty to hide it."><input className={inputClass} type="tel" value={form.whatsapp_secondary_number} onChange={set("whatsapp_secondary_number")} placeholder="+2348012345678"/></Field>
          <Field label="Editable pre-written WhatsApp message" hint="Placeholders: {plan}, {duration}, {services}, {price}, {username}, {currency}."><textarea className={inputClass} rows={8} value={form.whatsapp_message_template} onChange={set("whatsapp_message_template")} placeholder="Hello Admin…"/></Field>
          <Field label="Optional payment / checkout URL" hint="Optional fallback for a payment provider or checkout page. WhatsApp number takes priority when configured."><textarea className={inputClass} rows={3} value={form.payment_links} onChange={set("payment_links")} placeholder="https://…"/></Field>
        </div>
      </Panel>
      <Panel>
        <h2 className="display text-sm tracking-widest">PAYMENT DETAILS</h2>
        <div className="mt-4 space-y-4"><Field label="Payment instructions"><textarea className={inputClass} rows={4} value={form.payment_instructions} onChange={set("payment_instructions")}/></Field><Field label="Bank / transfer details"><textarea className={inputClass} rows={4} value={form.bank_details} onChange={set("bank_details")}/></Field></div>
      </Panel>
      <div><NeonButton disabled={m.isPending}>{m.isPending ? "Saving…" : "Save Payment Settings"}</NeonButton></div>
    </form>
  </AdminShell>;
}
