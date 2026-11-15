import { Link, useLocation } from "@tanstack/react-router";
import { House, MessageCircle, Plus, LayoutGrid, UserRound, Download } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getCommunityConfig } from "@/lib/community.functions";

const items = [
  { to: "/calibrate", label: "HOME", Icon: House },
  { to: "/chat", label: "CHAT", Icon: MessageCircle },
  { to: "/huds", label: "HUDs", Icon: Plus, center: true },
  { to: "/downloads", label: "FILES", Icon: Download },
  { to: "/tools", label: "MENU", Icon: LayoutGrid },
  { to: "/profile", label: "PROFILE", Icon: UserRound },
] as const;

export function CommunityBottomNav() {
  const location = useLocation();
  const getConfig = useServerFn(getCommunityConfig);
  const { data } = useQuery({ queryKey: ["community-config"], queryFn: () => getConfig({}), staleTime: 30_000 });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const pathname = location.pathname;

  // Keep the primary navigation attached to the viewport, outside page-level
  // transforms/overflow containers, just like a native app tab bar.
  if (!mounted || pathname === "/" || pathname.startsWith("/admin") || pathname === "/premium") return null;

  const calibrationNav = pathname === "/calibrate";

  return createPortal(
    <nav aria-label="DRAG X main navigation" className={calibrationNav
      ? "pointer-events-none fixed inset-x-0 bottom-0 z-[999] px-4 pb-[max(env(safe-area-inset-bottom),14px)]"
      : "pointer-events-none fixed inset-x-0 bottom-0 z-[999] border-t border-white/10 bg-black/90 pt-2 pb-[max(env(safe-area-inset-bottom),10px)] shadow-[0_-12px_36px_rgba(0,0,0,.42)] backdrop-blur-2xl supports-[backdrop-filter]:bg-black/75"}>
      <div className={calibrationNav
        ? "pointer-events-auto mx-auto grid w-full max-w-[460px] grid-cols-6 items-center gap-1 rounded-[27px] border border-[#6f3438]/55 bg-gradient-to-b from-[#211316]/95 via-[#160d10]/97 to-[#0c090b]/98 p-2 shadow-[0_12px_38px_rgba(0,0,0,.58),inset_0_1px_0_rgba(255,210,210,.08)] backdrop-blur-xl"
        : "pointer-events-auto mx-auto grid max-w-xl grid-cols-6 items-end gap-1 px-3"}>
        {items.map(({to,label,Icon,center}) => {
          if (to === "/chat" && !data?.community_chat_enabled) return <span key={to} />;
          if (to === "/huds" && !data?.community_hud_library_enabled) return <span key={to} />;
          const active = pathname === to || (to === "/calibrate" && pathname === "/username") || (to === "/tools" && ["/tools","/training","/weapon-stats","/skill-combos","/name-generator","/guides"].includes(pathname));
          return <Link key={to} to={to as any} aria-current={active ? "page" : undefined} className={calibrationNav
            ? `group flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-[19px] px-1 py-2 text-[8px] font-black tracking-[.12em] transition-all duration-200 ${active ? "bg-gradient-to-b from-[#7d252c]/90 to-[#45171d]/95 text-[#ff6269] shadow-[inset_0_1px_0_rgba(255,190,190,.14),0_3px_12px_rgba(90,15,24,.28)]" : "text-[#d0c2c3]/65 hover:bg-white/[.045] hover:text-[#f2dddd]"}`
            : `group flex min-h-[58px] flex-col items-center justify-end gap-1 rounded-2xl px-1 pb-1 text-[8px] font-black tracking-[.14em] transition duration-200 ${active ? "text-primary" : "text-white/55 hover:text-white"}`}>
            {center && !calibrationNav ? <span className="mb-0.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-black shadow-[0_5px_24px_rgba(255,119,24,.34)] transition group-hover:-translate-y-1"><Icon className="h-5 w-5 stroke-[2.8]" /></span> : <Icon className={`h-5 w-5 drop-shadow-[0_1px_5px_rgba(0,0,0,.8)] ${active ? (calibrationNav ? "text-[#ff6269]" : "text-primary") : ""}`} />}
            <span className="drop-shadow-[0_1px_5px_rgba(0,0,0,.95)]">{label}</span>
          </Link>;
        })}
      </div>
    </nav>,
    document.body
  );
}
