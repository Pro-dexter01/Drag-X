import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { BookOpen, ChevronRight, Crown, Download, Gamepad2, GraduationCap, Home, KeyRound, LockKeyhole, LogOut, Menu, MessageCircle, Plus, Sparkles, Target, UserRound, Wrench, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { getCommunityConfig } from "@/lib/community.functions";
import { checkAccessKey } from "@/lib/access.functions";
import { getFreeTrialStatus } from "@/lib/calibration-v3.functions";
import { getStoredAccessKey, getStoredAccessSession } from "@/lib/access-client";
import { supabase } from "@/integrations/supabase/client";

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
] as const;

export function CommunityBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const getConfig = useServerFn(getCommunityConfig);
  const verifyKey = useServerFn(checkAccessKey);
  const getTrialStatus = useServerFn(getFreeTrialStatus);
  const { data } = useQuery({ queryKey: ["community-config"], queryFn: () => getConfig({}), staleTime: 30_000 });
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [accessReady, setAccessReady] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [hasPremium, setHasPremium] = useState(false);
  const [hasValidKey, setHasValidKey] = useState(false);
  const [trialAvailable, setTrialAvailable] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    let cancelled = false;
    async function loadAccess() {
      try {
        const key = getStoredAccessKey();
        const session = getStoredAccessSession();
        let validKey = false;
        if (key && session) {
          try {
            const result = await verifyKey({ data: { key, sessionToken: session } });
            validKey = result.active;
          } catch {}
        }
        const trial = await getTrialStatus({});
        if (!cancelled) {
          const premium = Boolean(trial.premium);
          const eligibleTrial = Boolean(trial.eligible && trial.enabled);
          setHasValidKey(validKey);
          setHasPremium(premium);
          setTrialAvailable(eligibleTrial);
          setHasAccess(validKey || premium || eligibleTrial);
          setAccessReady(true);
        }
      } catch {
        if (!cancelled) setAccessReady(true);
      }
    }
    void loadAccess();
    return () => { cancelled = true; };
  }, [getTrialStatus, verifyKey]);

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Could not log out. Please try again.");
      return;
    }
    try {
      localStorage.removeItem("dragx.username");
      sessionStorage.removeItem("dragx.username");
    } catch {}
    setHasPremium(false);
    setHasValidKey(false);
    setHasAccess(false);
    setTrialAvailable(false);
    setOpen(false);
    toast.success("You have been logged out.");
    await navigate({ to: "/account" });
  }

  if (!mounted || location.pathname.startsWith("/admin")) return null;

  return createPortal(
    <>
      {!open ? <div style={{ position: "fixed", top: "calc(env(safe-area-inset-top) + 48px)", left: "auto", right: "12px", bottom: "auto", zIndex: 2147483647, transform: "none" }} className="!pointer-events-none !fixed !right-3 !top-[calc(env(safe-area-inset-top)+48px)] !bottom-auto !left-auto !z-[2147483647] !px-0">
        <button type="button" aria-label={open ? "Close navigation menu" : "Open navigation menu"} aria-expanded={open} aria-controls="dragx-global-menu"
          onClick={() => setOpen(value => !value)}
          className={"pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border shadow-[0_8px_28px_rgba(0,0,0,.4)] backdrop-blur-xl transition " + (open ? "border-primary/50 bg-[#090909] text-primary" : "border-white/15 bg-black/75 text-white hover:border-primary/40 hover:text-primary")}>
          <Menu className="h-5 w-5" />
        </button>
      </div> : null}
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
              <p className="mt-1 truncate text-[9px] text-white/35">{hasAccess ? "Access active" : "Unlock to explore DRAG X"}</p>
            </div>
          </div>
          <nav className="flux-nav flex-1 space-y-6 overflow-y-auto px-3 pb-6">
            {!accessReady ? <p className="px-3 py-4 text-xs text-white/40">Checking your access…</p> : !hasAccess ? <section className="px-1">
              <div className="mb-3 flex items-center gap-2 px-2 text-primary"><LockKeyhole className="h-4 w-4" /><p className="text-[10px] font-bold tracking-[.2em]">NAVIGATION LOCKED</p></div>
              <p className="px-2 text-xs leading-5 text-white/45">Unlock the menu with Premium, an access code, or your available free trial.</p>
              <div className="mt-4 space-y-2">
                <Link to="/premium" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl border border-primary/25 bg-primary/[.06] px-3 py-3 text-xs font-semibold text-primary"><Crown className="h-4 w-4" /> Buy Premium <ChevronRight className="ml-auto h-3.5 w-3.5" /></Link>
                <Link to="/bypass" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.025] px-3 py-3 text-xs text-white/75"><KeyRound className="h-4 w-4" /> Enter access code <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-40" /></Link>
                {trialAvailable ? <Link to="/calibrate" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.025] px-3 py-3 text-xs text-white/75"><Sparkles className="h-4 w-4" /> Use free trial <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-40" /></Link> : null}
              </div>
              <div className="mt-5 space-y-1 border-t border-white/[.07] pt-4">
                {groups.flatMap(group => group.items).map(item => <div key={item.to} aria-disabled="true" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-white/25"><item.Icon className="h-4 w-4 shrink-0" /><span className="flex-1">{item.label}</span><LockKeyhole className="h-3.5 w-3.5 opacity-50" /></div>)}
              </div>
            </section> : groups.map(group => <section key={group.title}>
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
            {accessReady && hasAccess ? <section>
              <p className="mb-2 mt-7 px-3 text-[9px] font-semibold tracking-[.26em] text-white/30">ACCESS</p>
              <div className="space-y-1">
                {!hasPremium ? <Link to="/premium" onClick={() => setOpen(false)} className="flux-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-white/70"><Crown className="h-4 w-4 shrink-0" /><span className="flex-1">Premium plans</span><ChevronRight className="h-3.5 w-3.5 opacity-25" /></Link> : null}
                {!hasValidKey && !hasPremium ? <Link to="/bypass" onClick={() => setOpen(false)} className="flux-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-white/70"><KeyRound className="h-4 w-4 shrink-0" /><span className="flex-1">Enter access code</span><ChevronRight className="h-3.5 w-3.5 opacity-25" /></Link> : null}
              </div>
            </section> : null}
            {accessReady && hasAccess ? <button type="button" onClick={() => setLogoutConfirmOpen(true)} className="mx-1 mt-8 flex w-[calc(100%-8px)] items-center gap-3 rounded-xl border border-red-500/15 bg-red-500/[.06] px-3 py-3 text-left text-xs font-semibold text-red-400 transition hover:border-red-500/30 hover:bg-red-500/[.10]"><LogOut className="h-4 w-4 shrink-0" /><span className="flex-1">Logout</span><ChevronRight className="h-3.5 w-3.5 opacity-50" /></button> : null}
          </nav>
          <div className="mx-4 mb-4 rounded-2xl border border-white/[.07] bg-white/[.025] p-3">
            <p className="text-[9px] tracking-[.18em] text-white/35">DRAG X / FLUX EXPERIENCE</p>
            <p className="mt-1 text-[9px] text-white/25">Navigation menu</p>
          </div>
          {logoutConfirmOpen ? <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/80 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="site-logout-title" onClick={() => setLogoutConfirmOpen(false)}>
            <div className="w-full max-w-sm rounded-2xl border border-red-400/20 bg-[#101010] p-6 shadow-[0_24px_90px_rgba(0,0,0,.7)]" onClick={event => event.stopPropagation()}>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-400/20 bg-red-400/[.08] text-red-300"><LogOut className="h-4 w-4" /></div>
              <h2 id="site-logout-title" className="mt-4 text-base font-semibold text-white">Log out?</h2>
              <p className="mt-2 text-sm leading-6 text-white/50">Are you sure you want to log out of your DRAG X account?</p>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" onClick={() => setLogoutConfirmOpen(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-white/65 transition hover:bg-white/[.05]">Cancel</button>
                <button type="button" onClick={() => void logout()} className="rounded-xl border border-red-400/25 bg-red-500/15 px-4 py-2.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/25">Log out</button>
              </div>
            </div>
          </div> : null}
        </aside>
      </> : null}
    </>,
    document.body
  );
}
