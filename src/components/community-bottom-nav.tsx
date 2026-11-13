import { Link, useLocation } from "@tanstack/react-router";
import { House, MessageCircle, Plus, LayoutGrid, UserRound, Download, Wallet } from "lucide-react";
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
  { to: "/wallet", label: "WALLET", Icon: Wallet },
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

  return createPortal(
    <nav aria-label="DRAG X main navigation" className="pointer-events-none fixed inset-x-0 bottom-0 z-[999] border-t border-white/10 bg-black/90 pt-2 pb-[max(env(safe-area-inset-bottom),10px)] shadow-[0_-12px_36px_rgba(0,0,0,.42)] backdrop-blur-2xl supports-[backdrop-filter]:bg-black/75">
      <div className="pointer-events-auto mx-auto grid max-w-xl grid-cols-7 items-end gap-1 px-3">
        {items.map(({to,label,Icon,center}) => {
          if (to === "/chat" && !data?.community_chat_enabled) return <span key={to} />;
          if (to === "/huds" && !data?.community_hud_library_enabled) return <span key={to} />;
          const active = pathname === to || (to === "/wallet" && pathname.startsWith("/wallet")) || (to === "/calibrate" && pathname === "/username") || (to === "/tools" && ["/tools","/training","/weapon-stats","/skill-combos","/name-generator","/guides"].includes(pathname));
          return <Link key={to} to={to as any} aria-current={active ? "page" : undefined} className={`group flex min-h-[58px] flex-col items-center justify-end gap-1 rounded-2xl px-1 pb-1 text-[8px] font-black tracking-[.14em] transition duration-200 ${active ? "text-primary" : "text-white/55 hover:text-white"}`}>
            {center ? <span className="mb-0.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-black shadow-[0_5px_24px_rgba(255,119,24,.34)] transition group-hover:-translate-y-1"><Icon className="h-5 w-5 stroke-[2.8]" /></span> : <Icon className={`h-5 w-5 drop-shadow-[0_1px_5px_rgba(0,0,0,.8)] ${active ? "text-primary" : ""}`} />}
            <span className="drop-shadow-[0_1px_5px_rgba(0,0,0,.95)]">{label}</span>
          </Link>;
        })}
      </div>
    </nav>,
    document.body
  );
}
