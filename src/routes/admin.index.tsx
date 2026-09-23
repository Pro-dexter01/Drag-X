import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/AdminShell";
import { Panel, Stat } from "@/components/dx";
import { adminActivity, adminOverview } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/admin/login" });
  },
  head: () => ({ meta: [{ title: "Admin Overview — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: AdminOverviewPage,
});

function AdminOverviewPage() {
  const overview = useServerFn(adminOverview);
  const activity = useServerFn(adminActivity);
  const o = useQuery({ queryKey: ["admin-overview"], queryFn: () => overview({}), retry: false });
  const a = useQuery({ queryKey: ["admin-activity"], queryFn: () => activity({}), retry: false });

  return (
    <AdminShell title="SYSTEM OVERVIEW">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total calibrations" value={o.data?.totalCalibrations ?? "—"} />
        <Stat label="Calibrations today" value={o.data?.todayCalibrations ?? "—"} />
        <Stat label="Unique devices" value={o.data?.uniqueDevices ?? "—"} />
        <Stat label="Active premium users" value={o.data?.activePremium ?? "—"} />
        <Stat label="Expiring in 24h" value={o.data?.expiringSoon ?? "—"} />
        <Stat label="Expired premium" value={o.data?.expiredPremium ?? "—"} />
        <Stat label="Pending purchases" value={o.data?.pendingPurchases ?? "—"} hint="Awaiting WhatsApp confirmation" />
        <Stat label="Feedback entries" value={o.data?.feedbackCount ?? "—"} />
        <Stat label="Unknown / estimated devices" value={o.data?.unknownDevices ?? "—"} />
        <Stat label="Device API requests" value={o.data?.apiRequests ?? "—"} />
        <Stat label="API success rate" value={o.data?.apiSuccessRate == null ? "—" : `${o.data.apiSuccessRate}%`} />
        <Stat label="API failure rate" value={o.data?.apiFailureRate == null ? "—" : `${o.data.apiFailureRate}%`} />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <Panel>
          <h2 className="display text-sm tracking-widest">RECENT CALIBRATIONS</h2>
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
            {(a.data?.calibrations ?? []).map((c) => (
              <div key={c.id as string} className="flex items-center justify-between border-b border-border/50 pb-2 text-xs">
                <span className="text-foreground uppercase">{String(c.device_query)}</span>
                <span className="text-muted-foreground">
                  {String(c.performance_class)} · {String(c.play_style)} · {String(c.data_source)}
                </span>
              </div>
            ))}
            {a.data && a.data.calibrations.length === 0 ? (
              <p className="text-xs text-muted-foreground">No calibrations yet.</p>
            ) : null}
          </div>
        </Panel>

        <Panel>
          <h2 className="display text-sm tracking-widest">ADMIN ACTIVITY LOG</h2>
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
            {(a.data?.logs ?? []).map((l) => (
              <div key={l.id as string} className="border-b border-border/50 pb-2 text-xs">
                <p className="text-primary">{String(l.action)}</p>
                <p className="text-muted-foreground">
                  {new Date(String(l.created_at)).toLocaleString()} · {l.admin?.email ?? "system"}
                </p>
              </div>
            ))}
            {a.data && a.data.logs.length === 0 ? <p className="text-xs text-muted-foreground">No activity yet.</p> : null}
          </div>
        </Panel>
      </div>

      <Panel className="mt-5">
        <h2 className="display text-sm tracking-widest">USER FEEDBACK</h2>
        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
          {(a.data?.feedback ?? []).map((f) => (
            <div key={f.id as string} className="border-b border-border/50 pb-2 text-xs">
              <p className="text-foreground">
                AIM: {String(f.aim ?? "—")} · HEADSHOT: {String(f.headshot ?? "—")}
              </p>
              {f.comment ? <p className="text-muted-foreground">{String(f.comment)}</p> : null}
            </div>
          ))}
          {a.data && a.data.feedback.length === 0 ? <p className="text-xs text-muted-foreground">No feedback yet.</p> : null}
        </div>
      </Panel>

      <div className="mt-5 flex flex-wrap gap-3 text-xs tracking-widest uppercase">
        <Link to="/admin/premium" className="text-primary hover:underline">Manage premium →</Link>
        <Link to="/admin/calibration" className="text-primary hover:underline">Test calibration →</Link>
        <Link to="/admin/mobile-api" className="text-primary hover:underline">Device API →</Link>\n        <Link to="/admin/whatsapp-bot" className="text-primary hover:underline">WhatsApp Bot →</Link>
      </div>
    </AdminShell>
  );
}
