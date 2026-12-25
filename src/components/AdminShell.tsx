import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity, ArrowUpRight, AudioLines, Blocks, ChevronRight, Command, Database, Image,
  FileSliders, Gauge, KeyRound, LayoutDashboard, LogOut, Menu, Settings2, Download,
  ShieldCheck, Smartphone, Users, WalletCards, X, Zap, Share2,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminMe } from "@/lib/admin.functions";

const NAV_GROUPS = [
  {
    label: "COMMAND",
    items: [
      { to: "/admin", label: "Overview", icon: LayoutDashboard },
      { to: "/admin/calibration", label: "Calibration Lab", icon: Gauge },
    ],
  },
  {
    label: "INTELLIGENCE",
    items: [
      { to: "/admin/devices", label: "Device Data", icon: Smartphone },
      { to: "/admin/mobile-api", label: "Mobile API", icon: Activity },
      { to: "/admin/external-settings", label: "Recommended Files", icon: FileSliders },
    ],
  },
  {
    label: "ACCESS & COMMERCE",
    items: [
      { to: "/admin/premium", label: "Premium Access", icon: ShieldCheck },
      { to: "/admin/payments", label: "Payments", icon: WalletCards },
      { to: "/admin/access-keys", label: "Access Keys", icon: KeyRound },
      { to: "/admin/mirakuru", label: "Mirakuru Orders", icon: Smartphone },
    ],
  },
  {
    label: "CONTENT & SYSTEM",
    items: [
      { to: "/admin/music", label: "Audio Environment", icon: AudioLines },
      { to: "/admin/files", label: "Asset Vault", icon: Database },
      { to: "/admin/downloads", label: "Download Manager", icon: Download },
      { to: "/admin/gaming-videos", label: "Gaming Video Lab", icon: Blocks },
      { to: "/admin/huds", label: "HUD Library", icon: Image },
      { to: "/admin/social", label: "Social Channels", icon: Share2 },
      { to: "/admin/settings", label: "System Settings", icon: Settings2 },
      { to: "/admin/account", label: "Admin Identity", icon: Users },
    ],
  },
] as const;

const MODULE_COPY: Record<string, string> = {
  "Calibration Lab": "Test and tune the calibration engine against real device profiles.",
  "Device Data": "Review the device intelligence that powers DRAG X recommendations.",
  "Mobile API": "Monitor the external device service and adjust its connection settings.",
  "Recommended Files": "Manage the files and settings surfaced to players after calibration.",
  "Premium Access": "Review member access, trials, expiry and account entitlements.",
  Payments: "Configure payment details and review purchase activity.",
  "Access Keys": "Create and manage access codes for DRAG X players.",
  "Mirakuru Orders": "Track incoming orders and connected service requests.",
  "Audio Environment": "Manage the audio assets available across the DRAG X experience.",
  "Asset Vault": "Upload and maintain files used by the calibration system.",
  "Download Manager": "Publish and organize player facing downloads.",
  "Gaming Video Lab": "Manage the gaming videos shown across the site.",
  "HUD Library": "Review, edit and publish player HUD presets.",
  "Social Channels": "Manage the official channels connected to DRAG X.",
  "System Settings": "Configure shared site behavior and free trial availability.",
  "Admin Identity": "Review your administrator profile and secure access.",
};

export function AdminShell({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  const me = useServerFn(adminMe);
  const [open, setOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const q = useQuery({
    queryKey: ["admin-me"],
    queryFn: () => me({}),
    retry: false,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

  useEffect(() => { if (q.isError) navigate({ to: "/admin/login", replace: true }); }, [q.isError, navigate]);
  useEffect(() => setOpen(false), [pathname]);

  if (q.isLoading) {
    return (
      <div className="flux-admin flex min-h-screen items-center justify-center">
        <div className="flux-loader-panel">
          <div className="flux-loader-orb"><Zap className="h-5 w-5" /></div>
          <p className="mt-4 text-[10px] tracking-[.32em] text-primary">VERIFYING OPERATOR</p>
          <p className="mt-2 text-xs text-muted-foreground">Establishing secure session…</p>
          <div className="flux-loader-track mt-5"><span /></div>
        </div>
      </div>
    );
  }
  if (!q.data) return null;

  const activeLabel = (NAV_GROUPS as readonly { items: readonly { to: string; label: string }[] }[])
    .flatMap((group) => group.items)
    .find((item) => item.to === "/admin" ? pathname === "/admin" : pathname.startsWith(item.to))
    ?.label ?? title;
  const isOverview = pathname === "/admin" || pathname === "/admin/";
  const ModuleIcon = (NAV_GROUPS as readonly { items: readonly { to: string; label: string; icon: typeof LayoutDashboard }[] }[])
    .flatMap((group) => group.items)
    .find((item) => item.to === "/admin" ? isOverview : pathname.startsWith(item.to))
    ?.icon ?? Command;

  return (
    <div className="flux-admin relative flex min-h-screen overflow-x-clip">
      <div className="flux-admin-atmosphere pointer-events-none fixed inset-0" aria-hidden="true" />
      <aside className={`flux-sidebar fixed inset-y-0 left-0 z-50 flex w-[282px] flex-col transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-5 pb-5 pt-6">
          <Logo />
          <button className="flux-icon-button lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation"><X className="h-4 w-4" /></button>
        </div>
        <div className="mx-4 mb-5 flex items-center gap-3 rounded-2xl border border-primary/15 bg-primary/[.045] p-3">
          <div className="flux-brand-mark"><Command className="h-4 w-4" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold tracking-[.22em] text-white">FLUX CONTROL</p>
            <p className="mt-1 truncate text-[10px] text-white/35">DRAG X / PRIVATE SYSTEM</p>
          </div>
          <span className="flux-live-dot" title="Authenticated session" />
        </div>

        <nav className="flux-nav flex-1 space-y-6 overflow-y-auto px-3 pb-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[9px] font-semibold tracking-[.26em] text-white/30">{group.label}</p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = item.to === "/admin" ? pathname === "/admin" : pathname.startsWith(item.to);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to as any}
                      preload="intent"
                      aria-current={active ? "page" : undefined}
                      className={`flux-nav-item group flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs transition-all duration-200 ${active ? "is-active" : ""}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {active ? <ChevronRight className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-50" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mx-4 mb-4 rounded-2xl border border-white/[.07] bg-white/[.025] p-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-primary/20 bg-primary/[.08]"><ShieldCheck className="h-4 w-4 text-primary" /></div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] font-semibold text-white">{q.data.profile?.display_name ?? "Authorized operator"}</p>
              <p className="mt-0.5 truncate text-[9px] text-white/35">{q.data.profile?.email}</p>
            </div>
          </div>
          <button
            className="mt-3 flex w-full items-center gap-2 rounded-lg border border-white/[.07] px-3 py-2 text-[10px] tracking-[.16em] text-white/45 transition-colors hover:border-primary/25 hover:text-primary"
            onClick={() => setLogoutConfirmOpen(true)}
          >
            <LogOut className="h-3.5 w-3.5" /> END SECURE SESSION
          </button>
        </div>
      </aside>

      {logoutConfirmOpen ? <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="admin-logout-title" onClick={() => setLogoutConfirmOpen(false)}>
        <div className="w-full max-w-sm rounded-2xl border border-red-400/20 bg-[#101010] p-6 shadow-[0_24px_90px_rgba(0,0,0,.7)]" onClick={event => event.stopPropagation()}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/[.08] text-red-300"><LogOut className="h-4 w-4" /></div>
          <h2 id="admin-logout-title" className="mt-4 text-base font-semibold text-white">End secure session?</h2>
          <p className="mt-2 text-sm leading-6 text-white/50">Are you sure you want to end your administrator session?</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setLogoutConfirmOpen(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-white/65 transition hover:bg-white/[.05]">Cancel</button>
            <button type="button" onClick={async () => { const { error } = await supabase.auth.signOut(); if (error) return; setLogoutConfirmOpen(false); navigate({ to: "/admin/login", replace: true }); }} className="rounded-xl border border-red-400/25 bg-red-500/15 px-4 py-2.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/25">End session</button>
          </div>
        </div>
      </div> : null}

      {open ? <button className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation overlay" /> : null}

      <div className="relative z-10 min-w-0 flex-1">
        <header className="flux-topbar sticky top-0 z-30 flex min-h-[76px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <button className="flux-icon-button lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu className="h-4 w-4" /></button>
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2 text-[9px] tracking-[.2em] text-white/30">
              <span>DRAG X</span><span className="text-primary/70">/</span><span>CONTROL</span><span className="text-primary/70">/</span><span className="truncate">{activeLabel.toUpperCase()}</span>
            </div>
            <h1 className="display truncate text-sm font-semibold tracking-[.16em] text-white sm:text-base">{title}</h1>
          </div>
          <div className="ml-auto hidden items-center gap-3 sm:flex">
            <div className="flex items-center gap-2 rounded-full border border-white/[.08] bg-white/[.025] px-3 py-2">
              <span className="flux-live-dot" />
              <span className="text-[9px] tracking-[.18em] text-white/45">SESSION SECURE</span>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/[.07]"><ShieldCheck className="h-4 w-4 text-primary" /></div>
          </div>
        </header>
        <main className="flux-admin-main relative mx-auto w-full max-w-[1800px] p-4 sm:p-6 lg:p-8">
          {!isOverview ? <section className="relative isolate mb-7 overflow-hidden rounded-[26px] border border-orange-400/20 bg-[#111012] p-5 sm:p-7 lg:p-8">
            <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_20%,rgba(249,115,22,.15),transparent_42%),linear-gradient(120deg,rgba(255,255,255,.025),transparent_55%)]" />
            <div className="pointer-events-none absolute right-[29%] top-0 hidden h-full w-px bg-gradient-to-b from-transparent via-orange-400/20 to-transparent md:block" />
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-orange-400/20 bg-orange-400/[.07] px-3 py-1.5 text-[9px] font-semibold tracking-[.2em] text-orange-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_10px_rgba(249,115,22,.8)]" />
                  FLUX OPERATIONS / {activeLabel.toUpperCase()}
                </div>
                <h2 className="mt-5 text-2xl font-semibold tracking-tight text-white sm:text-4xl">{activeLabel}<span className="text-orange-300">.</span></h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">{MODULE_COPY[activeLabel] ?? "Manage this part of the DRAG X platform from one clear control surface."}</p>
              </div>
              <div className="flex min-w-[190px] items-center gap-3 rounded-2xl border border-white/[.08] bg-black/20 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-400/20 bg-orange-400/[.08] text-orange-300"><ModuleIcon className="h-4 w-4" /></div>
                <div><p className="text-[9px] tracking-[.18em] text-white/35">OPERATOR</p><p className="mt-1 max-w-[130px] truncate text-xs font-semibold text-white">{q.data.profile?.display_name ?? "Authorized"}</p><p className="mt-1 flex items-center gap-1.5 text-[9px] text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> SECURE SESSION</p></div>
              </div>
            </div>
          </section> : null}
          {children}
        </main>
        <footer className="relative mx-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[.06] px-2 py-5 text-[9px] tracking-[.16em] text-white/25 sm:mx-6 lg:mx-8">
          <span>DRAG X / FLUX OPERATIONS LAYER</span><span className="flex items-center gap-2"><span className="flux-live-dot" /> PRIVATE ADMIN ENVIRONMENT</span>
        </footer>
      </div>
    </div>
  );
}
