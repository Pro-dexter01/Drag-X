import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Clock3, Trash2,
  CircleDollarSign, Database, Fingerprint, Gauge, RefreshCw, ShieldCheck, Smartphone,
  Sparkles, Users, WalletCards, Zap,
} from "lucide-react";
import { useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Panel } from "@/components/dx";
import { adminActivity, adminClearDashboardData, adminOverview, adminRevenueMetrics } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Admin Overview — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: AdminOverviewPage,
});

const number = (value: unknown): string => typeof value === "number" ? value.toLocaleString() : typeof value === "string" ? value : "—";
const percent = (value: unknown) => typeof value === "number" ? `${value}%` : "—";

function Metric({ label, value, note, icon: Icon, tone = "orange" }: {
  label: string; value: unknown; note: string; icon: typeof Activity; tone?: "orange" | "green" | "blue" | "muted";
}) {
  const tones = {
    orange: "border-orange-400/20 bg-orange-400/[.07] text-orange-300",
    green: "border-emerald-400/20 bg-emerald-400/[.07] text-emerald-300",
    blue: "border-sky-400/20 bg-sky-400/[.07] text-sky-300",
    muted: "border-white/10 bg-white/[.035] text-white/55",
  };
  return (
    <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-white/[.075] bg-[#111113] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-orange-400/30 hover:bg-[#151416] sm:p-5">
      <div className="pointer-events-none absolute -right-7 -top-7 h-24 w-24 rounded-full bg-orange-500/[.045] blur-2xl transition-all duration-300 group-hover:bg-orange-500/[.10]" />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-[10px] font-medium uppercase tracking-[.16em] text-white/45">{label}</p>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${tones[tone]}`}><Icon className="h-4 w-4" /></span>
      </div>
      <p className="relative mt-5 break-words text-3xl font-semibold tracking-tight text-white sm:text-[2rem]">{number(value)}</p>
      <p className="relative mt-2 text-[11px] leading-relaxed text-white/40">{note}</p>
    </div>
  );
}

function SectionHeading({ eyebrow, title, detail, icon: Icon }: { eyebrow: string; title: string; detail: string; icon: typeof Activity }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-orange-400/20 bg-orange-400/[.07] text-orange-300"><Icon className="h-4 w-4" /></div>
      <div className="min-w-0">
        <p className="text-[9px] font-semibold tracking-[.24em] text-orange-300/75">{eyebrow}</p>
        <h2 className="mt-1 text-sm font-semibold tracking-wide text-white">{title}</h2>
        <p className="mt-1 text-xs leading-relaxed text-white/40">{detail}</p>
      </div>
    </div>
  );
}

function AdminOverviewPage() {
  const overview = useServerFn(adminOverview);
  const activity = useServerFn(adminActivity);
  const revenueMetrics = useServerFn(adminRevenueMetrics);
  const clearDashboardData = useServerFn(adminClearDashboardData);
  const clearData = async (target: "activity" | "feedback" | "calibrations", label: string) => {
    if (!window.confirm(`Permanently delete all ${label}? This cannot be undone.`)) return;
    try {
      const result = await clearDashboardData({ data: { target } });
      await Promise.all([a.refetch(), o.refetch()]);
      window.alert(`Deleted ${result.deleted} ${label}.`);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : `Could not delete ${label}.`);
    }
  };
  const [range, setRange] = useState<"all" | "today">("all");
  const [revenueRange, setRevenueRange] = useState<"today" | "week" | "month" | "lastMonth" | "year" | "all" | "custom">("today");
  const [startDate, setStartDate] = useState(() => new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 10));
  const o = useQuery({ queryKey: ["admin-overview"], queryFn: () => overview({}), retry: false, refetchOnWindowFocus: false });
  const a = useQuery({ queryKey: ["admin-activity"], queryFn: () => activity({}), retry: false, refetchOnWindowFocus: false });
  const revenue = useQuery({ queryKey: ["admin-revenue", revenueRange, startDate, endDate], queryFn: () => revenueMetrics({ data: { range: revenueRange, startDate, endDate } }), retry: false, refetchOnWindowFocus: false, enabled: revenueRange !== "custom" || Boolean(startDate && endDate && startDate <= endDate) });
  const data = o.data;
  const logs = a.data?.logs ?? [];
  const calibrations = a.data?.calibrations ?? [];
  const feedback = a.data?.feedback ?? [];
  const busy = o.isFetching || a.isFetching || revenue.isFetching;
  const revenueLabels = { today: "Today", week: "This week", month: "This month", lastMonth: "Last month", year: "This year", all: "All time", custom: "Custom range" };
  const revenueRows = revenue.data?.revenueByCurrency ?? [];
  const revenueValue = revenueRows.length ? revenueRows.map((r: any) => `${String(r.symbol)}${Number(r.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`).join(" · ") : "₦0";
  const averageValue = (revenue.data?.averageSaleByCurrency ?? []).map((r: any) => `${String(r.symbol)}${Number(r.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`).join(" · ") || "—";

  const shortcuts = [
    { to: "/admin/premium", title: "Premium access", detail: "Entitlements, expiry and members", icon: ShieldCheck },
    { to: "/admin/payments", title: "Payments", detail: "Review purchase confirmations", icon: WalletCards },
    { to: "/admin/devices", title: "Device intelligence", detail: "Profiles and device records", icon: Smartphone },
    { to: "/admin/mobile-api", title: "Mobile API", detail: "Request health and reliability", icon: Activity },
  ];

  return (
    <AdminShell title="SYSTEM OVERVIEW">
      <div className="space-y-7">
        <section className="relative isolate overflow-hidden rounded-[26px] border border-orange-400/20 bg-[#111012] p-5 sm:p-7 lg:p-8">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_20%,rgba(249,115,22,.15),transparent_42%),linear-gradient(120deg,rgba(255,255,255,.025),transparent_55%)]" />
          <div className="pointer-events-none absolute right-8 top-0 hidden h-full w-px bg-gradient-to-b from-transparent via-orange-400/20 to-transparent md:block" />
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-400/20 bg-orange-400/[.07] px-3 py-1.5 text-[9px] font-semibold tracking-[.2em] text-orange-300">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_10px_rgba(249,115,22,.8)]" />
                FLUX OPERATIONS / LIVE OVERVIEW
              </div>
              <h2 className="mt-5 text-2xl font-semibold tracking-tight text-white sm:text-4xl">Know what’s happening.<br /><span className="text-orange-300">Act before it becomes a problem.</span></h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">A clearer command centre for calibrations, Premium access, device intelligence and system reliability.</p>
            </div>
            <button onClick={() => { void o.refetch(); void a.refetch(); }} disabled={busy} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-orange-400/25 bg-orange-400/[.09] px-4 py-3 text-xs font-semibold text-orange-200 transition hover:bg-orange-400/[.15] disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} /> {busy ? "Refreshing…" : "Refresh overview"}
            </button>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-3 border-t border-white/[.08] pt-5 sm:grid-cols-3">
            <div><p className="text-[9px] uppercase tracking-[.18em] text-white/35">Calibration volume</p><p className="mt-1 text-lg font-semibold text-white">{number(data?.totalCalibrations)}</p><p className="text-[10px] text-white/35">Recorded requests</p></div>
            <div><p className="text-[9px] uppercase tracking-[.18em] text-white/35">Today’s activity</p><p className="mt-1 text-lg font-semibold text-white">{number(data?.todayCalibrations)}</p><p className="text-[10px] text-white/35">Calibrations today</p></div>
            <div className="col-span-2 sm:col-span-1"><p className="text-[9px] uppercase tracking-[.18em] text-white/35">API success</p><p className="mt-1 text-lg font-semibold text-emerald-300">{percent(data?.apiSuccessRate)}</p><p className="text-[10px] text-white/35">Device service reliability</p></div>
          </div>
        </section>

        <section className="relative overflow-hidden rounded-[26px] border border-orange-400/20 bg-[#111012] p-5 sm:p-6">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_90%_0%,rgba(249,115,22,.12),transparent_45%)]" />
          <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.24em] text-orange-300/75">REVENUE INTELLIGENCE</p>
              <h2 className="mt-1 text-lg font-semibold text-white">Sales & earnings</h2>
              <p className="mt-1 text-xs text-white/40">Revenue counts confirmed purchases only, using the amount stored on each purchase.</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["today", "week", "month", "lastMonth", "year", "all", "custom"] as const).map((key) => (
                <button key={key} onClick={() => setRevenueRange(key)} className={`rounded-lg border px-3 py-2 text-[10px] font-medium transition ${revenueRange === key ? "border-orange-400/30 bg-orange-400/15 text-orange-200" : "border-white/[.08] bg-white/[.025] text-white/45 hover:border-orange-400/20 hover:text-white"}`}>{revenueLabels[key]}</button>
              ))}
            </div>
          </div>
          {revenueRange === "custom" ? <div className="relative mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-white/[.07] bg-black/20 p-3">
            <label className="grid gap-1 text-[10px] text-white/45">From<input type="date" value={startDate} max={endDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-lg border border-white/10 bg-[#171619] px-3 py-2 text-xs text-white [color-scheme:dark]" /></label>
            <label className="grid gap-1 text-[10px] text-white/45">To<input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} className="rounded-lg border border-white/10 bg-[#171619] px-3 py-2 text-xs text-white [color-scheme:dark]" /></label>
            <span className="pb-2 text-[10px] text-white/35">Choose dates to update revenue.</span>
          </div> : null}
          {revenue.isError ? <p className="relative mt-4 rounded-xl border border-red-400/20 bg-red-400/[.05] px-3 py-3 text-xs text-red-200">Revenue data could not be loaded. Refresh the overview or check purchase records.</p> : null}
          <div className="relative mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label={`Revenue · ${revenueLabels[revenueRange]}`} value={revenue.isLoading ? "…" : revenueValue} note="Confirmed payment value · original purchase prices" icon={CircleDollarSign} />
            <Metric label="Confirmed sales" value={revenue.data?.confirmedSales ?? "—"} note={`Purchases confirmed ${revenueLabels[revenueRange].toLowerCase()}`} icon={WalletCards} tone="green" />
            <Metric label="Average sale" value={averageValue} note="Average confirmed amount by currency" icon={BarChart3} tone="blue" />
            <Metric label="Pending purchases" value={revenue.data?.pendingPurchases ?? "—"} note="Awaiting manual payment verification" icon={Clock3} tone="muted" />
          </div>
          <p className="relative mt-3 text-[10px] text-white/30">Period filter uses Nigeria time (WAT). {revenue.data?.updatedAt ? `Updated ${new Date(revenue.data.updatedAt).toLocaleTimeString()}` : "Waiting for revenue data."}</p>
        </section>

        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-[9px] font-semibold tracking-[.24em] text-orange-300/75">01 / PERFORMANCE SNAPSHOT</p><h2 className="mt-1 text-base font-semibold text-white">The numbers that matter</h2></div>
            <div className="inline-flex rounded-xl border border-white/[.08] bg-white/[.025] p-1">
              <button onClick={() => setRange("all")} className={`rounded-lg px-3 py-1.5 text-[10px] transition ${range === "all" ? "bg-orange-400/15 text-orange-200" : "text-white/40 hover:text-white"}`}>All-time view</button>
              <button onClick={() => setRange("today")} className={`rounded-lg px-3 py-1.5 text-[10px] transition ${range === "today" ? "bg-orange-400/15 text-orange-200" : "text-white/40 hover:text-white"}`}>Today</button>
            </div>
          </div>
          {range === "today" ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label="Calibrations today" value={data?.todayCalibrations} note="Requests recorded today" icon={Gauge} />
              <Metric label="API requests" value="—" note="Daily breakdown is not currently provided by the API" icon={Activity} tone="blue" />
              <Metric label="Active Premium" value={data?.activePremium} note="Currently active entitlements" icon={Users} tone="green" />
              <Metric label="Pending purchases" value={data?.pendingPurchases} note="Awaiting confirmation" icon={WalletCards} tone="muted" />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label="Total calibrations" value={data?.totalCalibrations} note="All recorded calibration runs" icon={Gauge} />
              <Metric label="Unique devices" value={data?.uniqueDevices} note="Distinct device profiles seen" icon={Smartphone} tone="blue" />
              <Metric label="Active Premium" value={data?.activePremium} note="Entitlements currently active" icon={Users} tone="green" />
              <Metric label="Pending purchases" value={data?.pendingPurchases} note="Awaiting payment verification" icon={WalletCards} tone="muted" />
              <Metric label="Expiring in 24 hours" value={data?.expiringSoon} note="Premium renewals to review" icon={Clock3} tone="blue" />
              <Metric label="Expired Premium" value={data?.expiredPremium} note="Expired access records" icon={ArrowDownRight} tone="muted" />
              <Metric label="User feedback" value={data?.feedbackCount} note="Feedback entries received" icon={Fingerprint} tone="blue" />
              <Metric label="Estimated devices" value={data?.unknownDevices} note="Unknown or estimated profiles" icon={Database} tone="muted" />
            </div>
          )}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Metric label="Device API requests" value={data?.apiRequests} note="Requests served by the device API" icon={Activity} tone="blue" />
            <Metric label="API failure rate" value={percent(data?.apiFailureRate)} note="Failed requests as a share of total" icon={Zap} tone="muted" />
          </div>
        </section>

        <section>
          <SectionHeading eyebrow="02 / TAKE ACTION" title="Operational shortcuts" detail="Jump straight into the tools that need attention." icon={Sparkles} />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              return <Link key={item.to} to={item.to as any} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-white/[.075] bg-[#111113] p-4 transition-all duration-200 hover:border-orange-400/30 hover:bg-orange-400/[.035]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange-400/15 bg-orange-400/[.07] text-orange-300"><Icon className="h-4 w-4" /></div>
                <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-white">{item.title}</p><p className="mt-1 text-[10px] leading-relaxed text-white/40">{item.detail}</p></div>
                <ArrowRight className="h-4 w-4 shrink-0 text-white/25 transition group-hover:translate-x-1 group-hover:text-orange-300" />
              </Link>;
            })}
          </div>
        </section>

        <section className="grid gap-5 xl:grid-cols-2">
          <Panel className="!border-white/[.07] !bg-[#111113] !p-4 sm:!p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><SectionHeading eyebrow="03 / LIVE SIGNALS" title="Recent calibrations" detail="A quick look at the latest device activity." icon={BarChart3} /><button onClick={() => void clearData("calibrations", "calibration records")} disabled={a.isFetching} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-red-400/20 bg-red-400/[.06] px-3 py-2 text-[10px] font-semibold text-red-200 transition hover:bg-red-400/[.13] disabled:opacity-50"><Trash2 className="h-3 w-3" />Delete all</button></div>
            <div className="space-y-2">
              {calibrations.slice(0, 7).map((c) => (
                <div key={c.id as string} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/[.055] bg-white/[.018] px-3 py-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-400/[.08] text-orange-300"><Smartphone className="h-3.5 w-3.5" /></div>
                  <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-white">{String(c.device_query || "Unknown device")}</p><p className="mt-1 truncate text-[10px] text-white/40">{String(c.performance_class || "Unclassified")} · {String(c.play_style || "Standard")} · {String(c.data_source || "Unknown source")}</p></div>
                  <span className="shrink-0 rounded-full border border-white/[.08] px-2 py-1 text-[9px] text-white/40">RECORDED</span>
                </div>
              ))}
              {a.isLoading ? <div className="space-y-2">{[1,2,3].map((i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-white/[.035]" />)}</div> : null}
              {!a.isLoading && calibrations.length === 0 ? <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-white/40">No calibration activity to show yet.</p> : null}
            </div>
            <Link to="/admin/calibration" className="mt-4 inline-flex items-center gap-2 text-[10px] font-semibold tracking-wide text-orange-300 hover:text-orange-200">OPEN CALIBRATION LAB <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </Panel>

          <Panel className="!border-white/[.07] !bg-[#111113] !p-4 sm:!p-5">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3"><SectionHeading eyebrow="04 / AUDIT TRAIL" title="Admin activity" detail="Recent administrative actions, kept easy to scan." icon={Clock3} /><div className="flex shrink-0 flex-wrap gap-2"><button onClick={() => void a.refetch()} disabled={a.isFetching} className="inline-flex items-center gap-2 rounded-lg border border-orange-400/20 bg-orange-400/[.06] px-3 py-2 text-[10px] font-semibold text-orange-200 transition hover:bg-orange-400/[.13] disabled:opacity-50"><RefreshCw className={`h-3 w-3 ${a.isFetching ? "animate-spin" : ""}`} />Refresh</button><button onClick={() => void clearData("activity", "admin activity records")} disabled={a.isFetching} className="inline-flex items-center gap-2 rounded-lg border border-red-400/20 bg-red-400/[.06] px-3 py-2 text-[10px] font-semibold text-red-200 transition hover:bg-red-400/[.13] disabled:opacity-50"><Trash2 className="h-3 w-3" />Delete all</button></div></div>
            <div className="space-y-1">
              {logs.slice(0, 7).map((l) => (
                <div key={l.id as string} className="flex gap-3 py-3">
                  <div className="relative flex w-4 shrink-0 justify-center"><span className="mt-1.5 h-2 w-2 rounded-full bg-orange-400 shadow-[0_0_10px_rgba(249,115,22,.4)]" /><span className="absolute top-5 bottom-[-8px] w-px bg-white/[.08]" /></div>
                  <div className="min-w-0 flex-1"><p className="text-xs font-medium text-white">{String(l.action || "System event")}</p><p className="mt-1 text-[10px] text-white/40">{new Date(String(l.created_at)).toLocaleString()} · {l.admin?.email ?? "system"}</p></div>
                </div>
              ))}
              {a.isLoading ? <div className="h-24 animate-pulse rounded-xl bg-white/[.035]" /> : null}
              {!a.isLoading && logs.length === 0 ? <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-white/40">No admin events have been recorded yet.</p> : null}
            </div>
          </Panel>
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3"><SectionHeading eyebrow="05 / VOICE OF THE PLAYER" title="Latest user feedback" detail="Spot recurring sensitivity and headshot issues without digging through another page." icon={Fingerprint} /><div className="flex shrink-0 flex-wrap gap-2"><button onClick={() => void a.refetch()} disabled={a.isFetching} className="inline-flex items-center gap-2 rounded-lg border border-orange-400/20 bg-orange-400/[.06] px-3 py-2 text-[10px] font-semibold text-orange-200 transition hover:bg-orange-400/[.13] disabled:opacity-50"><RefreshCw className={`h-3 w-3 ${a.isFetching ? "animate-spin" : ""}`} />Refresh</button><button onClick={() => void clearData("feedback", "user feedback records")} disabled={a.isFetching} className="inline-flex items-center gap-2 rounded-lg border border-red-400/20 bg-red-400/[.06] px-3 py-2 text-[10px] font-semibold text-red-200 transition hover:bg-red-400/[.13] disabled:opacity-50"><Trash2 className="h-3 w-3" />Delete all</button></div></div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {feedback.slice(0, 6).map((f) => (
              <div key={f.id as string} className="rounded-2xl border border-white/[.075] bg-[#111113] p-4">
                <div className="flex flex-wrap gap-2"><span className="rounded-full border border-orange-400/20 bg-orange-400/[.06] px-2.5 py-1 text-[9px] tracking-wide text-orange-200">AIM · {String(f.aim ?? "—")}</span><span className="rounded-full border border-white/10 px-2.5 py-1 text-[9px] tracking-wide text-white/55">HEADSHOT · {String(f.headshot ?? "—")}</span></div>
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-white/60">{f.comment ? String(f.comment) : "No written comment supplied."}</p>
              </div>
            ))}
            {!a.isLoading && feedback.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 p-5 text-xs text-white/40">No player feedback yet. New submissions will appear here.</div> : null}
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[.07] pt-4 text-[9px] tracking-[.15em] text-white/30">
          <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> ADMIN DATA CONNECTED</span>
          <span>DRAG X · FLUX CONTROL CENTRE</span>
        </footer>
      </div>
    </AdminShell>
  );
}
