import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { adminGetPaymentSettings, adminSavePaymentSettings } from "@/lib/admin.functions";
import { paymentSettingsSchema } from "@/lib/schemas";

export const Route = createFileRoute("/admin/payments")({
  head: () => ({ meta: [{ title: "Payment Settings — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: PaymentsPage,
});

type Form = {
  currency: string;
  currency_symbol: string;
  daily_price: string;
  weekly_price: string;
  monthly_price: string;
  whatsapp_number: string;
  payment_instructions: string;
  purchase_message: string;
};

const EMPTY: Form = {
  currency: "USD",
  currency_symbol: "$",
  daily_price: "0",
  weekly_price: "0",
  monthly_price: "0",
  whatsapp_number: "",
  payment_instructions: "",
  purchase_message: "",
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
      currency: String(d["currency"] ?? "USD"),
      currency_symbol: String(d["currency_symbol"] ?? "$"),
      daily_price: String(d["daily_price"] ?? 0),
      weekly_price: String(d["weekly_price"] ?? 0),
      monthly_price: String(d["monthly_price"] ?? 0),
      whatsapp_number: String(d["whatsapp_number"] ?? ""),
      payment_instructions: String(d["payment_instructions"] ?? ""),
      purchase_message: String(d["purchase_message"] ?? ""),
    });
  }, [q.data]);

  const m = useMutation({
    mutationFn: (payload: unknown) => save({ data: payload }),
    onSuccess: () => {
      toast.success("Payment settings saved. Pricing is live for all users.");
      qc.invalidateQueries({ queryKey: ["admin-payment-settings"] });
      qc.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = paymentSettingsSchema.safeParse({
      ...form,
      daily_price: Number(form.daily_price),
      weekly_price: Number(form.weekly_price),
      monthly_price: Number(form.monthly_price),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]!.message);
      return;
    }
    m.mutate(parsed.data);
  }

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AdminShell title="PAYMENT SETTINGS">
      <form onSubmit={submit} className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <h2 className="display text-sm tracking-widest">PRICING</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Currency code">
              <input className={inputClass} value={form.currency} onChange={set("currency")} />
            </Field>
            <Field label="Currency symbol">
              <input className={inputClass} value={form.currency_symbol} onChange={set("currency_symbol")} />
            </Field>
            <Field label="Daily price">
              <input className={inputClass} inputMode="decimal" value={form.daily_price} onChange={set("daily_price")} />
            </Field>
            <Field label="Weekly price">
              <input className={inputClass} inputMode="decimal" value={form.weekly_price} onChange={set("weekly_price")} />
            </Field>
            <Field label="Monthly price">
              <input className={inputClass} inputMode="decimal" value={form.monthly_price} onChange={set("monthly_price")} />
            </Field>
          </div>
        </Panel>

        <Panel>
          <h2 className="display text-sm tracking-widest">WHATSAPP & INSTRUCTIONS</h2>
          <div className="mt-4 space-y-4">
            <Field label="WhatsApp number" hint="International format, digits only, e.g. +15550001111">
              <input className={inputClass} value={form.whatsapp_number} onChange={set("whatsapp_number")} />
            </Field>
            <Field label="Payment instructions shown to users">
              <textarea className={inputClass} rows={4} value={form.payment_instructions} onChange={set("payment_instructions")} />
            </Field>
            <Field label="Prefilled WhatsApp message" hint="Placeholders: {plan} {price} {user}">
              <textarea className={inputClass} rows={3} value={form.purchase_message} onChange={set("purchase_message")} />
            </Field>
          </div>
        </Panel>

        <div>
          <NeonButton disabled={m.isPending}>{m.isPending ? "Saving…" : "Save Payment Settings"}</NeonButton>
        </div>
      </form>
    </AdminShell>
  );
}
