import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpRight, BookOpen, ChevronRight, Crown, Gamepad2, Gauge, Globe2,
  Image as ImageIcon, Languages, LayoutGrid, MessageCircle, Settings2,
  ShieldCheck, Sparkles, Swords, Target, Type, UserRound, Video, Wrench,
} from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { supabase } from "@/integrations/supabase/client";
import { LanguageMenu, useI18n } from "@/lib/i18n";
import { publicText } from "@/lib/public-copy";
import { getMyCommunityProfile } from "@/lib/community.functions";

export const Route = createFileRoute("/tools")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X — Menu" }, { name: "description", content: "Your DRAG X shortcuts, tools and account settings." }] }),
  component: Tools,
});

function Tools() {
  const { lang } = useI18n();
  const tx = (key: string) => publicText(lang, key);
  const profileFn = useServerFn(getMyCommunityProfile);
  const profile = useQuery({ queryKey: ["my-community-profile"], queryFn: () => profileFn(), retry: false, staleTime: 60_000 });
  const feature = useQuery({
    queryKey: ["gaming-video-feature"],
    queryFn: async () => {
      const { data } = await (supabase.from("app_settings") as any).select("gaming_video_lab_enabled").eq("id", true).single();
      return Boolean(data?.gaming_video_lab_enabled);
    },
    staleTime: 30_000,
  });
  const community = useQuery({
    queryKey: ["community-config"],
    queryFn: async () => {
      const { data } = await (supabase.from("app_settings") as any).select("community_chat_enabled,community_hud_library_enabled").eq("id", true).single();
      return { chat: data?.community_chat_enabled !== false, huds: data?.community_hud_library_enabled !== false };
    },
    staleTime: 30_000,
  });

  const shortcuts = [
    { to: "/calibrate", title: "Calibration", detail: "Tune your sensitivity", Icon: Gauge },
    { to: "/training", title: "Training", detail: "Practice and improve", Icon: Target },
    { to: "/huds", title: "HUD Library", detail: "Browse player layouts", Icon: ImageIcon, hidden: community.data?.huds === false },
    { to: "/chat", title: "Community", detail: "Player bulletins and chat", Icon: MessageCircle, hidden: community.data?.chat === false },
    { to: "/weapon-stats", title: "Weapon Stats", detail: "Compare weapon data", Icon: Swords },
    { to: "/skill-combos", title: "Skill Combos", detail: "Build your loadout", Icon: Gamepad2 },
  ].filter(item => !item.hidden);

  const tools = [
    { to: "/guides", title: "Guides & Tips", detail: "Sensitivity, DPI and FPS resources", Icon: BookOpen },
    { to: "/name-generator", title: "Name Generator", detail: "Create a clean player name", Icon: Type },
    { to: "/premium", title: "Premium Access", detail: "Plans and access status", Icon: Crown },
    ...(feature.data ? [{ to: "/nexus-v-lab", title: "NEXUS V LAB", detail: "Gaming video editing and enhancement", Icon: Video }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#070707] pb-28 text-white">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 pb-10 pt-5 sm:px-6">
        <div className="flex items-end justify-between gap-3">
          <div><p className="text-[9px] font-black tracking-[.28em] text-primary">DRAG X / YOUR SPACE</p><h1 className="display mt-1 text-4xl tracking-[-.04em] sm:text-5xl">MENU<span className="text-primary">.</span></h1><p className="mt-2 text-xs text-white/40">Everything you use, one tap away.</p></div>
          <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[.04] text-white/60"><LayoutGrid className="h-5 w-5" /></span>
        </div>

        <Link to="/profile" className="group mt-6 flex items-center gap-4 rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_top_right,rgba(255,119,24,.13),transparent_55%),linear-gradient(130deg,#17130f,#101010_60%)] p-4 transition hover:border-orange-400/30 sm:p-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-orange-400/25 bg-orange-400/10 text-xl font-black text-orange-200">{String(profile.data?.username || profile.data?.display_name || "D").slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0 flex-1"><p className="text-[9px] font-black tracking-[.2em] text-orange-200/65">YOUR ACCOUNT</p><h2 className="mt-1 truncate text-base font-bold">{profile.data?.username || profile.data?.display_name || (profile.isLoading ? "Loading your profile…" : "Set up your profile")}</h2><p className="mt-1 text-[10px] text-white/40">View your profile and account details</p></div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[.06] text-white/55 transition group-hover:bg-orange-400/15 group-hover:text-primary"><ChevronRight className="h-4 w-4" /></span>
        </Link>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold">Your shortcuts</h2><span className="text-[9px] font-bold tracking-[.16em] text-white/30">QUICK ACCESS</span></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {shortcuts.map(({ to, title, detail, Icon }) => (
              <Link key={to} to={to as any} className="group flex min-h-[116px] flex-col rounded-2xl border border-white/10 bg-[#111111] p-4 transition hover:-translate-y-0.5 hover:border-orange-400/30 hover:bg-[#17130f]">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-orange-400/20 bg-orange-400/[.08] text-primary"><Icon className="h-4 w-4" /></span>
                <span className="mt-3 text-xs font-bold text-white/90">{title}</span>
                <span className="mt-1 text-[10px] leading-4 text-white/35">{detail}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold">All tools</h2><span className="text-[9px] font-bold tracking-[.16em] text-white/30">EXPLORE DRAG X</span></div>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101010]">
            {tools.map(({ to, title, detail, Icon }, index) => (
              <Link key={to} to={to as any} className={`group flex items-center gap-3 px-4 py-4 transition hover:bg-white/[.04] ${index ? "border-t border-white/[.07]" : ""}`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[.05] text-white/65 transition group-hover:bg-orange-400/10 group-hover:text-primary"><Icon className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><b className="block text-xs">{title}</b><small className="mt-1 block text-[10px] text-white/35">{detail}</small></span>
                <ChevronRight className="h-4 w-4 shrink-0 text-white/25 transition group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
            <a href="https://nexus-prestonmarvel00-1945.vercel.app" target="_blank" rel="noreferrer" className="group flex items-center gap-3 border-t border-white/[.07] px-4 py-4 transition hover:bg-white/[.04]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-400/10 text-primary"><Sparkles className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1"><b className="block text-xs">NEXUS CREATIVE STUDIO</b><small className="mt-1 block text-[10px] text-white/35">Open the standalone creative studio</small></span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-white/30" />
            </a>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="mb-3 text-sm font-bold">Settings & support</h2>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101010]">
            <div className="flex items-center gap-3 px-4 py-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[.05] text-white/65"><Languages className="h-4 w-4" /></span><div className="min-w-0 flex-1"><b className="block text-xs">Language</b><small className="mt-1 block text-[10px] text-white/35">Choose your interface language</small></div><LanguageMenu /></div>
            <Link to="/profile" className="flex items-center gap-3 border-t border-white/[.07] px-4 py-4 transition hover:bg-white/[.04]"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[.05] text-white/65"><Settings2 className="h-4 w-4" /></span><span className="min-w-0 flex-1"><b className="block text-xs">Account settings</b><small className="mt-1 block text-[10px] text-white/35">Username, member ID and sign-out</small></span><ChevronRight className="h-4 w-4 text-white/25" /></Link>
            <Link to="/guides" className="flex items-center gap-3 border-t border-white/[.07] px-4 py-4 transition hover:bg-white/[.04]"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[.05] text-white/65"><ShieldCheck className="h-4 w-4" /></span><span className="min-w-0 flex-1"><b className="block text-xs">Help & learning</b><small className="mt-1 block text-[10px] text-white/35">Read setup guides and useful tips</small></span><ChevronRight className="h-4 w-4 text-white/25" /></Link>
          </div>
        </section>
        <p className="mt-6 text-center text-[9px] font-bold tracking-[.2em] text-white/20">DRAG X · {tx("tools.title").toUpperCase()}</p>
      </main>
    </div>
  );
}
