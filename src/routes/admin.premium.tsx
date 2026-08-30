import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Badge, Countdown, NeonButton, Panel } from "@/components/dx";
import { adminActivatePremium, adminPremiumRecords, adminUpdateEntitlement } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/premium")({
  head: () => ({ meta: [{ title: "Premium Management — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: PremiumAdminPage,
});

function PremiumAdminPage() {
  const qc = useQueryClient();
  const records = useServerFn(adminPremiumRecords);
  const activate = useServerFn(adminActivatePremium);
  const update = useServerFn(adminUpdateEntitlement);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const q = useQuery({ queryKey: ["admin-premium"], queryFn: () => records({}), retry: false, refetchInterval: 30_000 });

  const activateM = useMutation({
    mutationFn: (purchaseId: string) => activate({ data: { purchaseId } }),
    onSuccess: () => {
      toast.success("Premium activated. The countdown has started.");
      qc.invalidateQueries({ queryKey: ["admin-premium"] });
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Activation failed"),
  });

  const updateM = useMutation({
    mutationFn: (v: { entitlementId: string; action: "REVOKE" | "EXTEND"; plan?: "DAILY" | "WEEKLY" | "MONTHLY" }) =>
      update({ data: v }),
    onSuccess: () => {
      toast.success("Entitlement updated.");
      qc.invalidateQueries({ queryKey: ["admin-premium"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });

  const pending = (q.data?.purchases ?? []).filter((p) => p.status === "PENDING");
  const confirmed = (q.data?.purchases ?? []).filter((p) => p.status !== "PENDING");

  return (
    <AdminShell title="PREMIUM MANAGEMENT">
      <Panel>
        <h2 className="display text-sm tracking-widest">PENDING PURCHASE REQUESTS</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Confirm a request only after the payment has been verified on WhatsApp. Confirming starts the user's countdown
          immediately.
        </p>
        <div className="mt-4 space-y-3">
          {pending.map((p) => (
            <div key={p.id as string} className="flex flex-wrap items-center justify-between gap-3 rounded border border-border p-3">
              <div>
                <p className="text-sm text-foreground">{p.user?.email ?? "unknown user"}</p>
                <p className="text-xs text-muted-foreground">
                  {String(p.plan)} · {String(p.currency_symbol ?? "")}
                  {String(p.price ?? "")} · requested {new Date(String(p.created_at)).toLocaleString()}
                </p>
              </div>
              <NeonButton onClick={() => activateM.mutate(p.id as string)} disabled={activateM.isPending}>
                Activate Premium
              </NeonButton>
            </div>
          ))}
          {pending.length === 0 ? <p className="text-xs text-muted-foreground">No pending requests.</p> : null}
        </div>
      </Panel>

      <Panel className="mt-5">
        <h2 className="display text-sm tracking-widest">ACTIVE & PAST ENTITLEMENTS</h2>
        <div className="mt-4 space-y-3">
          {(q.data?.entitlements ?? []).map((e) => {
            const expires = new Date(String(e.expires_at)).getTime();
            const active = e.status === "ACTIVE" && expires > now;
            return (
              <div key={e.id as string} className="flex flex-wrap items-center justify-between gap-3 rounded border border-border p-3">
                <div>
                  <p className="text-sm text-foreground">{e.user?.email ?? "unknown user"}</p>
                  <p className="text-xs text-muted-foreground">
                    {String(e.plan)} · expires {new Date(String(e.expires_at)).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {active ? (
                    <Badge>
                      <Countdown ms={expires - now} />
                    </Badge>
                  ) : (
                    <Badge tone="warn">{e.status === "REVOKED" ? "REVOKED" : "EXPIRED"}</Badge>
                  )}
                  <NeonButton
                    variant="outline"
                    onClick={() => updateM.mutate({ entitlementId: e.id as string, action: "EXTEND", plan: "DAILY" })}
                  >
                    +1 Day
                  </NeonButton>
                  <NeonButton
                    variant="outline"
                    onClick={() => updateM.mutate({ entitlementId: e.id as string, action: "EXTEND", plan: "WEEKLY" })}
                  >
                    +1 Week
                  </NeonButton>
                  {active ? (
                    <NeonButton variant="outline" onClick={() => updateM.mutate({ entitlementId: e.id as string, action: "REVOKE" })}>
                      Revoke
                    </NeonButton>
                  ) : null}
                </div>
              </div>
            );
          })}
          {q.data && q.data.entitlements.length === 0 ? (
            <p className="text-xs text-muted-foreground">No entitlements yet.</p>
          ) : null}
        </div>
      </Panel>

      <Panel className="mt-5">
        <h2 className="display text-sm tracking-widest">PURCHASE HISTORY</h2>
        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
          {confirmed.map((p) => (
            <div key={p.id as string} className="flex items-center justify-between border-b border-border/50 pb-2 text-xs">
              <span className="text-foreground">{p.user?.email ?? "unknown"}</span>
              <span className="text-muted-foreground">
                {String(p.plan)} · {String(p.status)} · {new Date(String(p.created_at)).toLocaleDateString()}
              </span>
            </div>
          ))}
          {confirmed.length === 0 ? <p className="text-xs text-muted-foreground">No confirmed purchases yet.</p> : null}
        </div>
      </Panel>
    </AdminShell>
  );
}
