import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, BookOpen, Gauge, LockKeyhole, Menu, Target, Video, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getOwnerAccessStatus } from "@/lib/owner-access.functions";
import { Logo } from "@/components/dx";
import { LanguageMenu, useI18n } from "@/lib/i18n";
import { publicText } from "@/lib/public-copy";
import { checkAccessKey } from "@/lib/access.functions";
import { clearStoredAccessKey, getStoredAccessKey, getStoredAccessSession } from "@/lib/access-client";

const NEXUS_URL = "https://nexus-prestonmarvel00-1945.vercel.app";

const items = [
  { to: "/username", label: "nav.calibration", icon: Gauge },
  { to: "/drag-test", label: "nav.dragTest", icon: Target },
  { to: "/training", label: "nav.training", icon: Target },
  { to: "/tools", label: "nav.tools", icon: BookOpen },
] as const;

const protectedPaths = new Set(["/drag-test", "/training", "/tools", "/weapon-stats", "/skill-combos", "/name-generator", "/guides"]);

export function AppHeader() {
  const { lang } = useI18n();
  const tx = (key: string) => publicText(lang, key);
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const getOwnerStatus = useServerFn(getOwnerAccessStatus);
  const [ownerVerified, setOwnerVerified] = useState(false);
  useEffect(() => { try { setUsername(window.localStorage.getItem("dragx.username") ?? ""); } catch {} }, [location.pathname]);
  function exitSession() { try { window.localStorage.removeItem("dragx.username"); window.sessionStorage.removeItem("dragx.username"); window.sessionStorage.removeItem("dragx.calibrationForm"); } catch {} void navigate({ to: "/" }); }
  const [credentials, setCredentials] = useState(() => ({ key: getStoredAccessKey(), session: getStoredAccessSession() }));
  const check = useQuery({
    queryKey: ["access-status", credentials.key, credentials.session],
    enabled: Boolean(credentials.key && credentials.session),
    queryFn: async () => checkAccessKey({ data: { key: credentials.key!, sessionToken: credentials.session! } }),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  });
  const unlocked = check.data?.active === true || ownerVerified;
  const verifiedMember = unlocked || ownerVerified;

  useEffect(() => {
    let active = true;
    if (username.trim().toLowerCase() !== "emrys10") {
      setOwnerVerified(false);
      return () => { active = false; };
    }
    void getOwnerStatus({}).then(status => {
      if (active) setOwnerVerified(status.isOwner === true);
    }).catch(() => {
      if (active) setOwnerVerified(false);
    });
    return () => { active = false; };
  }, [username, getOwnerStatus]);

  useEffect(() => {
    if (check.data && !check.data.active) { clearStoredAccessKey(); setCredentials({ key: null, session: null }); }
  }, [check.data]);
  useEffect(() => {
    if (!protectedPaths.has(location.pathname)) return;
    if (!unlocked && (!credentials.key || !credentials.session)) { void navigate({ to: "/premium", replace: true }); return; }
    if (!unlocked && !check.isPending && check.data && !check.data.active) void navigate({ to: "/premium", replace: true });
  }, [location.pathname, credentials.key, credentials.session, check.isPending, check.data, navigate]);

  function openItem(to: string) { setOpen(false); if (!unlocked) { navigate({ to: "/premium" }); return; } navigate({ to }); }
  const activePath = location.pathname;
  const renderItem = ({ to, label, icon: Icon }: (typeof items)[number], mobile = false) => {
    const active = activePath === to || (to === "/username" && ["/username", "/premium", "/calibrate"].includes(activePath)) || (to === "/tools" && ["/tools", "/weapon-stats", "/skill-combos", "/name-generator", "/guides"].includes(activePath));
    const className = mobile ? `flex items-center gap-3 rounded-xl px-3 py-3 text-[9px] font-bold tracking-[.14em] transition ${unlocked ? "text-white/55 hover:bg-primary/[.07] hover:text-primary" : "text-white/25"}` : `inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[9px] font-bold tracking-[.14em] transition ${unlocked ? (active ? "bg-primary/10 text-primary" : "text-white/40 hover:bg-white/[.04] hover:text-white") : "text-white/25"}`;
    if (!unlocked) return <button key={to} type="button" onClick={() => openItem(to)} className={className}><Icon className="h-4 w-4" />{tx(label)}<LockKeyhole className="ml-auto h-3 w-3" /></button>;
    if (mobile) return <Link key={to} to={to} onClick={() => setOpen(false)} className={className}><Icon className="h-4 w-4" />{tx(label)}</Link>;
    return <Link key={to} to={to} className={className}><Icon className="h-3.5 w-3.5" />{label}</Link>;
  };

  return <><header className="sticky top-3 z-50 mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#090909]/90 px-3 py-2.5 shadow-2xl shadow-black/30 sm:px-4">
    <Logo />
    <nav className="hidden items-center gap-1 rounded-xl border border-white/[.07] bg-white/[.025] p-1 lg:flex" aria-label="DRAG X navigation">
      {items.map(item => renderItem(item))}

      <a href={NEXUS_URL} aria-label="Open NEXUS Creative Studio" className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[9px] font-bold tracking-[.14em] text-[#d7a1b5]/80 transition hover:bg-[#b56b88]/[.10] hover:text-[#f0c5d4]"><Video className="h-3.5 w-3.5" />NEXUS</a>
    </nav>
    <div className="flex items-center gap-2">
      <div className="lg:hidden"><button type="button" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen(v => !v)} className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/[.03] px-3 text-[9px] font-bold tracking-[.14em] text-white/60 hover:text-white">{open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />} MENU</button></div> {username && <div className="flex items-center gap-2"><span className="hidden max-w-[120px] truncate text-xs font-semibold text-white/75 sm:inline">{username}</span>{verifiedMember && <span title="Verified Premium member" aria-label="Verified Premium member" className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-1 text-[9px] font-bold text-emerald-400"><BadgeCheck className="h-3.5 w-3.5 fill-emerald-400/15" />{tx("nav.verified")}</span>}<button type="button" onClick={exitSession} className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/[.03] px-3 text-[9px] font-bold tracking-[.14em] text-white/45 hover:border-primary/30 hover:text-primary">{tx("nav.exit")}</button></div>}<LanguageMenu />
    </div>
  </header>
    {open && <>
      <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm lg:hidden" />
      <nav aria-label="Mobile DRAG X navigation" className="fixed right-3 top-[4.5rem] z-[90] max-h-[calc(100dvh-6rem)] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-white/10 bg-[#090909]/[.98] p-2 shadow-[0_24px_80px_rgba(0,0,0,.75)] backdrop-blur-2xl lg:hidden">
        {items.map(item => renderItem(item, true))}
        <a href={NEXUS_URL} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[9px] font-bold tracking-[.14em] text-white/65 hover:bg-[#b56b88]/[.10] hover:text-[#f0c5d4]"><Video className="h-4 w-4" />NEXUS</a>
      </nav>
    </>}
  </>;
}
