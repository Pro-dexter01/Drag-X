import { Link, useLocation } from "@tanstack/react-router";
import { BookOpen, ChevronRight, Crown, Download, Gamepad2, GraduationCap, Home, KeyRound, Menu, MessageCircle, Plus, Sparkles, Target, UserRound, Wrench, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getCommunityConfig } from "@/lib/community.functions";

const groups = [
  { title: "MAIN", items: [
    { to: "/calibrate", label: "Home", Icon: Home },
    { to: "/chat", label: "Community chat", Icon: MessageCircle, feature: "chat" },
    { to: "/huds", label: "HUD library", Icon: Plus, feature: "huds" },
    { to: "/downloads", label: "Downloads", Icon: Download },
    { to: "/profile", label: "Profile", Icon: UserRound },
  ] },
  { title: "TOOLS & LEARNING", items: [
    { to: "/tools", label: "Tools", Icon: Wrench },
    { to: "/training", label: "Training", Icon: GraduationCap },
    { to: "/weapon-stats", label: "Weapon stats", Icon: Target },
    { to: "/skill-combos", label: "Skill combos", Icon: Gamepad2 },
    { to: "/name-generator", label: "Name generator", Icon: Sparkles },
    { to: "/guides", label: "Guides", Icon: BookOpen },
  ] },
  { title: "ACCESS", items: [
    { to: "/premium", label: "Premium plans", Icon: Crown },
    { to: "/bypass", label: "Enter access code", Icon: KeyRound },
    { to: "/account", label: "Sign in / Account", Icon: UserRound },
  ] },
] as const;

export function CommunityBottomNav() {
  const location = useLocation();
  const getConfig = useServerFn(getCommunityConfig);
  const { data } = useQuery({ queryKey: ["community-config"], queryFn: () => getConfig({}), staleTime: 30_000 });
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [location.pathname]);

  if (!mounted || location.pathname.startsWith("/admin")) return null;

  return createPortal(
    <>
      <div style={{ position: "fixed", top: "max(env(safe-area-inset-top), 12px)", left: "12px", right: "auto", bottom: "auto", zIndex: 2147483647, transform: "none" }} className="!pointer-events-none !fixed !left-3 !top-0 !bottom-auto !right-auto !z-[2147483647] px-4 pt-[max(env(safe-area-inset-top),12px)] sm:px-8">
        <button type="button" aria-label={open ? "Close navigation menu" : "Open navigation menu"} aria-expanded={open} aria-controls="dragx-global-menu"
          onClick={() => setOpen(value => !value)}
          className={"pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border shadow-[0_8px_28px_rgba(0,0,0,.4)] backdrop-blur-xl transition " + (open ? "border-primary/50 bg-[#090909] text-primary" : "border-white/15 bg-black/75 text-white hover:border-primary/40 hover:text-primary")}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open ? <>
        <button type="button" aria-label="Close navigation overlay" style={{ position: "fixed", inset: 0, zIndex: 2147483000 }} className="bg-black/75 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <aside id="dragx-global-menu" aria-label="DRAG X site navigation" style={{ position: "fixed", top: 0, bottom: 0, left: 0, zIndex: 2147483001, width: "min(86vw, 282px)" }} className="flux-sidebar flex flex-col border-r border-white/10 shadow-[20px_0_70px_rgba(0,0,0,.55)]">
          <div className="flex items-center justify-between px-5 pb-5 pt-[max(calc(env(safe-area-inset-top)+18px),30px)]">
            <div>
              <p className="text-[11px] font-black tracking-[.28em] text-primary">DRAG X</p>
              <p className="mt-1 text-[9px] tracking-[.2em] text-white/35">FLUX NAVIGATION</p>
            </div>
            <button className="flux-icon-button" onClick={() => setOpen(false)} aria-label="Close navigation"><X className="h-4 w-4" /></button>
          </div>
          <div className="mx-4 mb-5 flex items-center gap-3 rounded-2xl border border-primary/15 bg-primary/[.045] p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/[.08]"><Menu className="h-4 w-4 text-primary" /></div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold tracking-[.22em] text-white">SITE NAVIGATION</p>
              <p className="mt-1 truncate text-[9px] text-white/35">Explore DRAG X</p>
            </div>
          </div>
          <nav className="flux-nav flex-1 space-y-6 overflow-y-auto px-3 pb-6">
            {groups.map(group => <section key={group.title}>
              <p className="mb-2 px-3 text-[9px] font-semibold tracking-[.26em] text-white/30">{group.title}</p>
              <div className="space-y-1">
                {group.items.map(item => {
                  if ("feature" in item && item.feature === "chat" && !data?.community_chat_enabled) return null;
                  if ("feature" in item && item.feature === "huds" && !data?.community_hud_library_enabled) return null;
                  const active = location.pathname === item.to || (item.to !== "/calibrate" && location.pathname.startsWith(item.to + "/"));
                  return <Link key={item.to} to={item.to as any} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                    className={"flux-nav-item group flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs transition-all duration-200 " + (active ? "is-active" : "")}>
                    <item.Icon className="h-4 w-4 shrink-0" /><span className="flex-1">{item.label}</span>
                    {active ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5 opacity-25" />}
                  </Link>;
                })}
              </div>
            </section>)}
          </nav>
          <div className="mx-4 mb-4 rounded-2xl border border-white/[.07] bg-white/[.025] p-3">
            <p className="text-[9px] tracking-[.18em] text-white/35">DRAG X / FLUX EXPERIENCE</p>
            <p className="mt-1 text-[9px] text-white/25">Navigation menu</p>
          </div>
        </aside>
      </> : null}
    </>,
    document.body
  );
}
