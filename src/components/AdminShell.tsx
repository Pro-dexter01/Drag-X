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

export function AdminShell({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  const me = useServerFn(adminMe);
  const [open, setOpen] = useState(false);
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
            onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/admin/login", replace: true }); }}
          >
            <LogOut className="h-3.5 w-3.5" /> END SECURE SESSION
          </button>
        </div>
      </aside>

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
        <main className="flux-admin-main relative mx-auto w-full max-w-[1800px] p-4 sm:p-6 lg:p-8">{children}</main>
        <footer className="relative mx-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[.06] px-2 py-5 text-[9px] tracking-[.16em] text-white/25 sm:mx-6 lg:mx-8">
          <span>DRAG X / FLUX OPERATIONS LAYER</span><span className="flex items-center gap-2"><span className="flux-live-dot" /> PRIVATE ADMIN ENVIRONMENT</span>
        </footer>
      </div>
    </div>
  );
}
