import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownRight, ArrowUpRight, BarChart3, CreditCard, Gauge, KeyRound, LogOut, Settings2, Smartphone, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/AdminShell";
import { Badge, NeonButton, Panel } from "@/components/dx";
import { adminActivity, adminOverview } from "@/lib/admin.functions";

export const Route = createFileRoute("/x")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/x/login" });
  },
  head: () => ({ meta: [{ title: "DRAG X — Control Center" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: XDashboard,
});

function XDashboard() {
  const overview = useServerFn(adminOverview);
  const activity = useServerFn(adminActivity);
  const o = useQuery({ queryKey: ["x-overview"], queryFn: () => overview({}), retry: false });
  const a = useQuery({ queryKey: ["x-activity"], queryFn: () => activity({}), retry: false });
  const data = o.data;

  return (
    <AdminShell title="CONTROL CENTER">
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-5 shadow-[0_30px_100px_-70px_rgba(255,122,0,.8)] sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-[10px] tracking-[.32em] text-muted-foreground">DRAG X OPERATIONS</p><h2 className="display mt-1 text-2xl sm:text-3xl">COMMAND DASHBOARD</h2><p className="mt-2 text-sm text-muted-foreground">Revenue, access, calibration and device intelligence in one place.</p></div>
        <div className="flex gap-2"><Link to="/admin/payments"><NeonButton><CreditCard className="h-4 w-4"/>Payments</NeonButton></Link><Link to="/admin/settings"><NeonButton variant="outline"><Settings2 className="h-4 w-4"/>Settings</NeonButton></Link></div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Today" value={data?.todayCalibrations} icon={BarChart3} delta="calibrations" />
        <Metric label="Premium Active" value={data?.activePremium} icon={Users} delta="live entitlements" />
        <Metric label="Pending" value={data?.pendingPurchases} icon={CreditCard} delta="payments to review" warn />
        <Metric label="Devices" value={data?.uniqueDevices} icon={Smartphone} delta="known records" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_.65fr]">
        <Panel className="overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-white/10 p-5"><div><p className="text-[10px] tracking-[.25em] text-muted-foreground">SYSTEM ACTIVITY</p><h3 className="display mt-1 text-sm">RECENT CALIBRATIONS</h3></div><Badge>{data?.totalCalibrations ?? "—"} total</Badge></div>
          <div className="divide-y divide-white/5">{(a.data?.calibrations ?? []).slice(0,7).map((c:any)=><div key={c.id} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-white/[.025]"><div className="min-w-0"><p className="truncate text-sm font-semibold">{String(c.device_query)}</p><p className="mt-1 text-xs text-muted-foreground">{String(c.performance_class)} · {String(c.data_source)}</p></div><span className="shrink-0 text-xs text-muted-foreground">{new Date(String(c.created_at)).toLocaleDateString()}</span></div>)}{a.data && a.data.calibrations.length===0?<p className="p-5 text-sm text-muted-foreground">No activity yet.</p>:null}</div>
        </Panel>

        <div className="space-y-5">
          <Panel><p className="text-[10px] tracking-[.25em] text-muted-foreground">HEALTH</p><div className="mt-4 flex items-end justify-between"><div><p className="display text-4xl neon-text">{data?.apiSuccessRate == null ? "—" : `${data.apiSuccessRate}%`}</p><p className="mt-1 text-xs text-muted-foreground">device API success</p></div><Gauge className="h-8 w-8 text-primary"/></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-primary transition-all" style={{width:`${data?.apiSuccessRate ?? 0}%`}}/></div></Panel>
          <Panel><p className="text-[10px] tracking-[.25em] text-muted-foreground">QUICK ACTIONS</p><div className="mt-3 grid gap-2"><Quick href="/admin/premium" icon={Users} text="Manage premium"/><Quick href="/admin/access-keys" icon={KeyRound} text="Issue access keys"/><Quick href="/admin/devices" icon={Smartphone} text="Inspect device data"/><Quick href="/admin/external-settings" icon={ArrowUpRight} text="Recommended files"/></div></Panel>
        </div>
      </div>

      <Panel className="mt-5"><div className="flex items-center justify-between"><div><p className="text-[10px] tracking-[.25em] text-muted-foreground">ADMIN AUDIT</p><h3 className="display mt-1 text-sm">RECENT ACTIONS</h3></div><LogOut className="h-4 w-4 text-muted-foreground"/></div><div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{(a.data?.logs ?? []).slice(0,6).map((l:any)=><div key={l.id} className="rounded-xl border border-white/10 bg-black/30 p-3"><p className="text-xs font-semibold text-primary">{String(l.action)}</p><p className="mt-1 text-[11px] text-muted-foreground">{new Date(String(l.created_at)).toLocaleString()}</p></div>)}</div></Panel>
    </AdminShell>
  );
}

function Metric({label,value,icon:Icon,delta,warn=false}:{label:string;value:number|undefined;icon:any;delta:string;warn?:boolean}){return <div className="rounded-2xl border border-white/10 bg-white/[.025] p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30"><div className="flex items-center justify-between"><span className="text-[10px] tracking-[.2em] text-muted-foreground">{label}</span><Icon className={`h-4 w-4 ${warn?"text-primary":"text-muted-foreground"}`}/></div><p className="display mt-4 text-3xl">{value ?? "—"}</p><p className="mt-1 text-xs text-muted-foreground">{delta}</p></div>}
function Quick({href,icon:Icon,text}:{href:string;icon:any;text:string}){return <Link to={href as any} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3 text-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-primary/[.04] active:translate-y-0.5"><Icon className="h-4 w-4 text-primary"/><span>{text}</span></Link>}
