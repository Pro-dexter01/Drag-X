import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Badge, Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { adminAccessKeys, adminCreateAccessKeys, adminUpdateAccessKey } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/access-keys")({
  head: () => ({ meta: [{ title: "Access Keys — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: AccessKeysPage,
});

const PLANS = ["DAILY", "WEEKLY", "MONTHLY", "CUSTOM"] as const;
const PLAN_HOURS: Record<string, number> = { DAILY: 24, WEEKLY: 168, MONTHLY: 720, CUSTOM: 24 };

function AccessKeysPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(adminAccessKeys);
  const createFn = useServerFn(adminCreateAccessKeys);
  const updateFn = useServerFn(adminUpdateAccessKey);

  const [form, setForm] = useState({
    plan: "DAILY" as (typeof PLANS)[number],
    durationHours: 24,
    durationUnit: "HOURS" as "HOURS" | "DAYS",
    durationValue: 24,
    quantity: 1,
    note: "",
    code: "",
  });

  const q = useQuery({ queryKey: ["admin-access-keys"], queryFn: () => listFn({}) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin-access-keys"] });

  const create = useMutation({
    mutationFn: () =>
      createFn({
        data: {
          plan: form.plan,
          durationHours: form.durationUnit === "DAYS" ? form.durationValue * 24 : form.durationValue,
          quantity: form.quantity,
          note: form.note.trim() || null,
          ...(form.code.trim() ? { code: form.code.trim().toUpperCase() } : {}),
        },
      }),
    onSuccess: () => {
      toast.success("Access keys generated.");
      setForm((f) => ({ ...f, code: "", note: "" }));
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not generate access keys."),
  });

  const update = useMutation({
    mutationFn: (v: { id: string; action: "CANCEL" | "REACTIVATE" | "DELETE" | "EXTEND" | "UNLIMIT"; extendHours?: number }) =>
      updateFn({ data: v }),
    onSuccess: () => {
      toast.success("Access key updated.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update the access key."),
  });

  return (
    <AdminShell title="ACCESS KEYS">
      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <Panel>
          <h2 className="display text-sm tracking-widest">GENERATE KEYS</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            Keys unlock the calibration engine after the social access step. Leave the code blank to auto-generate.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate();
            }}
          >
            <Field label="Plan">
              <select
                className={inputClass}
                value={form.plan}
                onChange={(e) => {
                  const plan = e.target.value as (typeof PLANS)[number];
                  setForm({ ...form, plan, durationHours: PLAN_HOURS[plan] ?? 24, durationUnit: "HOURS", durationValue: PLAN_HOURS[plan] ?? 24 });
                }}
              >
                {PLANS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Duration">
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  value={form.durationValue}
                  onChange={(e) => setForm({ ...form, durationValue: Number(e.target.value) })}
                />
              </Field>
              <Field label="Unit">
                <select
                  className={inputClass}
                  value={form.durationUnit}
                  onChange={(e) => setForm({ ...form, durationUnit: e.target.value as "HOURS" | "DAYS" })}
                >
                  <option value="HOURS">Hours</option>
                  <option value="DAYS">Days</option>
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Access period">
                <div className={inputClass + " flex items-center"}>Unlimited until expiry</div>
              </Field>
              <Field label="Quantity">
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  max={50}
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                />
              </Field>
            </div>
            <Field label="Custom code" hint="Optional — only when quantity is 1">
              <input
                className={inputClass}
                value={form.code}
                placeholder="DX-XXXX-XXXX"
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </Field>
            <Field label="Note">
              <input className={inputClass} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </Field>
            <NeonButton className="w-full" disabled={create.isPending}>
              {create.isPending ? "Generating…" : "Generate Access Keys"}
            </NeonButton>
          </form>
        </Panel>

        <Panel>
          <h2 className="display text-sm tracking-widest">ISSUED KEYS</h2>
          <div className="mt-4 space-y-3">
            {(q.data?.keys ?? []).map((k: any) => {
              const expired = k.expires_at ? new Date(k.expires_at).getTime() < Date.now() : false;
              return (
                <div key={k.id} className="flex flex-wrap items-center gap-3 rounded border border-border p-3">
                  <code className="display text-sm tracking-widest neon-text">{k.code}</code>
                  <Badge tone={k.status === "ACTIVE" && !expired ? "neon" : "muted"}>
                    {expired && k.status === "ACTIVE" ? "EXPIRED" : k.status}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {k.plan} · {Number(k.max_uses) >= 2147483647 ? "Unlimited until expiry" : `${k.uses ?? 0}/${k.max_uses} uses`}
                    {k.expires_at ? ` · until ${new Date(k.expires_at).toLocaleString()}` : ""}
                  </span>
                  <div className="ml-auto flex flex-wrap gap-2">
                    <NeonButton
                      variant="ghost"
                      onClick={() => {
                        void navigator.clipboard.writeText(k.code);
                        toast.success("Code copied.");
                      }}
                    >
                      Copy
                    </NeonButton>
                    {Number(k.max_uses) < 2147483647 ? (
                      <NeonButton variant="outline" onClick={() => update.mutate({ id: k.id, action: "UNLIMIT" })}>
                        Remove use limit
                      </NeonButton>
                    ) : null}
                    <NeonButton variant="outline" onClick={() => update.mutate({ id: k.id, action: "EXTEND", extendHours: 24 })}>
                      +24h
                    </NeonButton>
                    <NeonButton variant="outline" onClick={() => update.mutate({ id: k.id, action: "EXTEND", extendHours: 24 * 7 })}>
                      +7d
                    </NeonButton>
                    {k.status === "ACTIVE" ? (
                      <NeonButton variant="outline" onClick={() => update.mutate({ id: k.id, action: "CANCEL" })}>
                        Cancel
                      </NeonButton>
                    ) : (
                      <NeonButton variant="outline" onClick={() => update.mutate({ id: k.id, action: "REACTIVATE" })}>
                        Reactivate
                      </NeonButton>
                    )}
                    <NeonButton variant="ghost" onClick={() => update.mutate({ id: k.id, action: "DELETE" })}>
                      Delete
                    </NeonButton>
                  </div>
                </div>
              );
            })}
            {q.data && q.data.keys.length === 0 ? <p className="text-sm text-muted-foreground">No access keys yet.</p> : null}
          </div>
        </Panel>
      </div>
    </AdminShell>
  );
}
