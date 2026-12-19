import { Link, useLocation } from "@tanstack/react-router";
import { BookOpen, ChevronRight, Crown, Download, Gamepad2, GraduationCap, Home, KeyRound, LayoutGrid, Menu, MessageCircle, Plus, Sparkles, Target, UserRound, Wrench, X } from "lucide-react";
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
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[1000] flex justify-end px-4 pt-[max(env(safe-area-inset-top),12px)] sm:px-8">
      <div className="pointer-events-auto relative">
        <button type="button" aria-label={open ? "Close navigation menu" : "Open navigation menu"} aria-expanded={open} aria-controls="dragx-global-menu"
          onClick={() => setOpen(value => !value)}
          className={"flex h-11 w-11 items-center justify-center rounded-xl border shadow-[0_8px_28px_rgba(0,0,0,.4)] backdrop-blur-xl transition " + (open ? "border-primary/50 bg-[#090909] text-primary" : "border-white/15 bg-black/75 text-white hover:border-primary/40 hover:text-primary")}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        {open ? <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <nav id="dragx-global-menu" aria-label="DRAG X site navigation" className="absolute right-0 top-[calc(100%+10px)] z-50 max-h-[min(78vh,680px)] w-[min(88vw,340px)] overflow-y-auto rounded-2xl border border-white/10 bg-[#090909]/[.98] p-3 shadow-[0_24px_80px_rgba(0,0,0,.75)] backdrop-blur-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-white/[.07] px-2 pb-3">
              <div><p className="text-[9px] font-black tracking-[.25em] text-primary">DRAG X</p><p className="mt-1 text-xs text-white/45">Navigation</p></div>
              <span className="rounded-md border border-primary/20 bg-primary/[.07] px-2 py-1 text-[8px] font-bold tracking-widest text-primary">MENU</span>
            </div>
            {groups.map(group => <section key={group.title} className="mb-3 last:mb-0">
              <p className="px-2 pb-1.5 pt-2 text-[8px] font-black tracking-[.22em] text-white/30">{group.title}</p>
              <div className="grid gap-1">
                {group.items.map(item => {
                  if ("feature" in item && item.feature === "chat" && !data?.community_chat_enabled) return null;
                  if ("feature" in item && item.feature === "huds" && !data?.community_hud_library_enabled) return null;
                  const active = location.pathname === item.to;
                  return <Link key={item.to} to={item.to as any} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
                    className={"flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition " + (active ? "bg-primary/[.10] text-primary" : "text-white/65 hover:bg-white/[.05] hover:text-white")}>
                    <item.Icon className="h-4 w-4 shrink-0" /><span className="flex-1">{item.label}</span><ChevronRight className="h-3.5 w-3.5 text-white/20" />
                  </Link>;
                })}
              </div>
            </section>)}
          </nav>
        </> : null}
      </div>
    </div>,
    document.body
  );
}
