import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Badge, Countdown, NeonButton, Panel } from "@/components/dx";
import { adminActivatePremium, adminPremiumRecords, adminUpdateEntitlement, adminFindMember, adminGrantMemberPremium, adminGiveFreeTrial } from "@/lib/admin.functions";
import { adminReviewSocialTaskSubmission, adminSocialTaskSubmissions } from "@/lib/social-task.functions";

export const Route = createFileRoute("/admin/premium")({
  head: () => ({ meta: [{ title: "Premium Management — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: PremiumAdminPage,
});

function PremiumAdminPage() {
  const qc = useQueryClient();
  const records = useServerFn(adminPremiumRecords);
  const activate = useServerFn(adminActivatePremium);
  const update = useServerFn(adminUpdateEntitlement);
  const socialRecords = useServerFn(adminSocialTaskSubmissions);
  const reviewSocial = useServerFn(adminReviewSocialTaskSubmission);
  const findMember = useServerFn(adminFindMember);
  const grantMember = useServerFn(adminGrantMemberPremium);
  const giveTrial = useServerFn(adminGiveFreeTrial);
  const [memberQuery, setMemberQuery] = useState("");
  const [memberResults, setMemberResults] = useState<any[]>([]);
  const [grantPlan, setGrantPlan] = useState<"DAILY" | "WEEKLY" | "MONTHLY">("MONTHLY");
  const [grantFeatures, setGrantFeatures] = useState({ sensitivity: true, file_support: false });
  const [searchingMembers, setSearchingMembers] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const q = useQuery({ queryKey: ["admin-premium"], queryFn: () => records({}), retry: false, refetchInterval: 30_000 });
  const socialQ = useQuery({ queryKey: ["admin-social-task-submissions"], queryFn: () => socialRecords({}), retry: false, refetchInterval: 30_000 });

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
    mutationFn: (v: { entitlementId: string; action: "REVOKE" | "REVOKE_FILES" | "REVOKE_SENSITIVITY" | "EXTEND"; plan?: "DAILY" | "WEEKLY" | "MONTHLY" }) =>
      update({ data: v }),
    onSuccess: () => {
      toast.success("Entitlement updated.");
      qc.invalidateQueries({ queryKey: ["admin-premium"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed"),
  });

  const socialReviewM = useMutation({
    mutationFn: (v: { id: string; action: "VERIFY" | "REJECT" }) => reviewSocial({ data: { ...v, reason: v.action === "VERIFY" ? "Evidence approved by administrator." : "Please submit a screenshot clearly showing the correct account and Following/Joined state." } }),
    onSuccess: (result) => { toast.success(result.status === "VERIFIED" ? "Screenshot approved. Once both tasks are verified, the user should check the official social channels for the published access key." : "Social task submission updated."); qc.invalidateQueries({ queryKey: ["admin-social-task-submissions"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not review submission"),
  });

  const searchMembers = async () => {
    if (memberQuery.trim().length < 3) { toast.error("Enter a Member ID, username or email."); return; }
    setSearchingMembers(true);
    try { setMemberResults(await findMember({ data: { query: memberQuery.trim() } })); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Member search failed."); }
    finally { setSearchingMembers(false); }
  };
  const trialM = useMutation({
    mutationFn: (userId: string) => giveTrial({ data: { userId } }),
    onSuccess: (result) => { toast.success(`Free trial given to @${result.username || "player"}.`); void searchMembers(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not give a free trial."),
  });
  const grantM = useMutation({
    mutationFn: (memberId: string) => grantMember({ data: { memberId, plan: grantPlan, features: grantFeatures } }),
    onSuccess: (result) => { toast.success(`${result.plan} premium granted to @${result.username}.`); void qc.invalidateQueries({ queryKey: ["admin-premium"] }); void searchMembers(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Premium grant failed."),
  });

  const pending = (q.data?.purchases ?? []).filter((p) => p.status === "PENDING");
  const confirmed = (q.data?.purchases ?? []).filter((p) => p.status !== "PENDING");

  return (
    <AdminShell title="PREMIUM MANAGEMENT">
      <Panel>
        <h2 className="display text-sm tracking-widest">FIND A MEMBER · MANUAL PREMIUM</h2>
        <p className="mt-1 text-xs text-muted-foreground">Search by permanent DRAG X Member ID, username or email. Grant premium directly to that account without requiring a purchase request.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <input value={memberQuery} onChange={(e) => setMemberQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void searchMembers(); }} placeholder="DX-XXXXXXXXXX / username / email" className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary" />
          <NeonButton onClick={() => void searchMembers()} disabled={searchingMembers}>{searchingMembers ? "SEARCHING…" : "SEARCH MEMBERS"}</NeonButton>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Grant plan:</span>
          <select value={grantPlan} onChange={(e) => setGrantPlan(e.target.value as "DAILY" | "WEEKLY" | "MONTHLY")} className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground">
            <option value="DAILY">Daily · 24 hours</option><option value="WEEKLY">Weekly · 7 days</option><option value="MONTHLY">Monthly · 30 days</option>
          </select>
          <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={grantFeatures.sensitivity} onChange={e => setGrantFeatures(v => ({ ...v, sensitivity: e.target.checked }))}/> Sensitivity</label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={grantFeatures.file_support} onChange={e => setGrantFeatures(v => ({ ...v, file_support: e.target.checked }))}/> File Support</label>
        </div>
        <div className="mt-4 space-y-3">
          {memberResults.map((member) => {
            const active = (member.entitlements ?? []).find((e: any) => e.status === "ACTIVE" && new Date(e.expires_at).getTime() > Date.now());
            return <div key={member.id} className="rounded-xl border border-border p-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">@{member.username || member.display_name || "player"}</p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">{member.email || "No email"} · {member.status || "UNKNOWN"}</p>
                  <button type="button" onClick={() => { void navigator.clipboard.writeText(member.member_id); toast.success("Member ID copied."); }} className="mt-2 rounded border border-primary/30 px-2 py-1 font-mono text-[11px] text-primary">{member.member_id} · COPY ID</button>
                  <p className="mt-2 text-[10px] text-muted-foreground">{active ? `ACTIVE ${active.plan} · expires ${new Date(active.expires_at).toLocaleString()}` : "NO ACTIVE PREMIUM"}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">FREE TRIALS LEFT: {member.freeTrialsLeft}</p>
                </div>
                <NeonButton variant="outline" disabled={trialM.isPending || member.status !== "ACTIVE" || member.freeTrialsLeft > 0} onClick={() => trialM.mutate(member.id)}>GIVE FREE TRIAL</NeonButton>
                <NeonButton disabled={grantM.isPending || member.status !== "ACTIVE" || (!grantFeatures.sensitivity && !grantFeatures.file_support)} onClick={() => grantM.mutate(member.member_id)}>GRANT {grantPlan}</NeonButton>
              </div>
            </div>;
          })}
          {memberResults.length === 0 ? <p className="text-xs text-muted-foreground">Search for a member to grant or manage their premium.</p> : null}
        </div>
      </Panel>
      <Panel>
        <h2 className="display text-sm tracking-widest">PENDING PURCHASE REQUESTS</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Confirm a request only after the payment has been verified with the payment provider. Confirming starts the user's countdown
          immediately.
        </p>
        <div className="mt-4 space-y-3">
          {pending.map((p) => (
            <div key={p.id as string} className="flex flex-wrap items-center justify-between gap-3 rounded border border-border p-3">
              <div>
                <p className="text-sm text-foreground">{p.user?.email ?? "unknown user"}</p>
                <p className="text-xs text-muted-foreground">
                  {String(p.plan)} · {String(p.currency_symbol ?? (p.currency === "NGN" ? "₦" : p.currency ?? ""))}
                  {String(p.amount ?? p.price ?? "")} · {Object.entries((p.features ?? { sensitivity: true, file_support: false }) as Record<string, boolean>).filter(([, enabled]) => enabled).map(([key]) => key === "file_support" ? "File Support" : "Sensitivity").join(" + ")} · requested {new Date(String(p.created_at)).toLocaleString()}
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
                    {String(e.plan)} · {Object.entries((e.features ?? {sensitivity:true,file_support:false}) as Record<string,boolean>).filter(([,v])=>v).map(([k])=>k==="file_support"?"File Support":"Sensitivity").join(" + ") || "No services"} · expires {new Date(String(e.expires_at)).toLocaleString()}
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
                  {active && (e.features?.file_support ?? false) ? <NeonButton variant="outline" onClick={() => updateM.mutate({ entitlementId: e.id as string, action: "REVOKE_FILES" })}>Revoke Files</NeonButton> : null}
                  {active && (e.features?.sensitivity ?? true) ? <NeonButton variant="outline" onClick={() => updateM.mutate({ entitlementId: e.id as string, action: "REVOKE_SENSITIVITY" })}>Revoke Sensitivity</NeonButton> : null}
                  {active ? <NeonButton variant="outline" onClick={() => updateM.mutate({ entitlementId: e.id as string, action: "REVOKE" })}>Revoke All</NeonButton> : null}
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
      <Panel className="mt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="display text-sm tracking-widest">SOCIAL BYPASS VERIFICATION</h2><p className="mt-1 text-xs text-muted-foreground">Review submitted WhatsApp and TikTok screenshots. Once both tasks are verified, users must check the official social channels for the access key you publish; this site never generates or sends one.</p></div>
          <Badge>{(socialQ.data ?? []).filter((s: any) => s.status === "NEEDS_REVIEW").length} NEED REVIEW</Badge>
        </div>
        <div className="mt-4 space-y-4">
          {(socialQ.data ?? []).map((s: any) => (
            <div key={s.id} className="rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-sm font-semibold text-foreground">{s.platform} · {s.status}</p><p className="mt-1 text-xs text-muted-foreground">Submitted {new Date(s.submitted_at).toLocaleString()} · OCR confidence {Math.round(Number(s.confidence ?? 0) * 100)}%</p><p className="mt-1 text-xs text-muted-foreground">{s.verification_reason}</p></div>
                <div className="flex flex-wrap gap-2">
                  {s.screenshotUrl ? <a href={s.screenshotUrl} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:border-primary/40">View screenshot</a> : null}
                  {s.status !== "VERIFIED" ? <NeonButton disabled={socialReviewM.isPending} onClick={() => socialReviewM.mutate({ id: s.id, action: "VERIFY" })}>Approve</NeonButton> : null}
                  {s.status !== "REJECTED" ? <NeonButton variant="outline" disabled={socialReviewM.isPending} onClick={() => socialReviewM.mutate({ id: s.id, action: "REJECT" })}>Reject</NeonButton> : null}
                </div>
              </div>
              {s.ocr_text ? <details className="mt-3"><summary className="cursor-pointer text-xs text-primary">View recognized screenshot text</summary><pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-black/20 p-3 text-xs text-muted-foreground">{s.ocr_text}</pre></details> : null}
              <p className="mt-3 break-all text-[10px] text-muted-foreground">Session: {s.session_token}</p>
            </div>
          ))}
          {socialQ.data && socialQ.data.length === 0 ? <p className="text-xs text-muted-foreground">No social screenshots have been submitted yet.</p> : null}
          {socialQ.isError ? <p className="text-xs text-red-300">Could not load social submissions. Check admin permissions and apply the social bypass database migration.</p> : null}
        </div>
      </Panel>
    </AdminShell>
  );
}
