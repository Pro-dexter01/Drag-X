import { Link, useLocation } from "@tanstack/react-router";
import { House, MessageCircle, Plus, LayoutGrid, UserRound } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCommunityConfig } from "@/lib/community.functions";

const items = [
  { to: "/calibrate", label: "HOME", Icon: House },
  { to: "/chat", label: "CHAT", Icon: MessageCircle },
  { to: "/huds", label: "HUDs", Icon: Plus, center: true },
  { to: "/tools", label: "MENU", Icon: LayoutGrid },
  { to: "/profile", label: "PROFILE", Icon: UserRound },
] as const;

export function CommunityBottomNav() {
  const location = useLocation();
  const getConfig = useServerFn(getCommunityConfig);
  const { data } = useQuery({ queryKey: ["community-config"], queryFn: () => getConfig({}), staleTime: 30_000 });
  const pathname = location.pathname;
  if (pathname.startsWith("/admin") || pathname === "/account" || pathname === "/owner-access" || pathname === "/premium") return null;
  return <nav aria-label="DRAG X main navigation" className="fixed inset-x-0 bottom-0 z-[90] border-t border-white/10 bg-[#08090b]/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 shadow-[0_-12px_40px_rgba(0,0,0,.45)] backdrop-blur-2xl">
    <div className="mx-auto grid max-w-xl grid-cols-5 items-end gap-1">
      {items.map(({to,label,Icon,center}) => {
        if (to === "/chat" && !data?.community_chat_enabled) return <span key={to} />;
        if (to === "/huds" && !data?.community_hud_library_enabled) return <span key={to} />;
        const active = pathname === to || (to === "/calibrate" && pathname === "/username") || (to === "/tools" && ["/tools","/training","/weapon-stats","/skill-combos","/name-generator","/guides"].includes(pathname));
        return <Link key={to} to={to as any} aria-current={active ? "page" : undefined} className={`group flex min-h-14 flex-col items-center justify-end gap-1 rounded-xl px-1 pb-1 text-[8px] font-black tracking-[.14em] transition ${active ? "text-primary" : "text-white/40 hover:text-white/75"}`}>
          {center ? <span className="mb-0.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-black shadow-[0_0_22px_rgba(255,119,24,.28)] transition group-hover:-translate-y-1"><Icon className="h-5 w-5 stroke-[2.8]" /></span> : <Icon className={`h-5 w-5 ${active ? "drop-shadow-[0_0_8px_rgba(255,130,35,.35)]" : ""}`} />}
          <span>{label}</span>
        </Link>;
      })}
    </div>
  </nav>;
}
