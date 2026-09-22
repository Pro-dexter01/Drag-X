import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Gamepad2, Sparkles, Swords, Type, Video } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Panel } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/tools")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X — Tools" }, { name: "description", content: "DRAG X Free Fire tools, weapon data, training resources and utilities." }] }),
  component: Tools,
});

const baseTools = [
  { to: "/weapon-stats", title: "Weapon Stats", text: "Browse damage, range, fire rate and accuracy data in one place.", icon: Swords },
  { to: "/skill-combos", title: "Skill Combos", text: "Build practical character combinations for different play styles.", icon: Gamepad2 },
  { to: "/name-generator", title: "Name Generator", text: "Create clean, stylish Free Fire names without third-party generators.", icon: Type },
  { to: "/guides", title: "Guides", text: "Sensitivity tuning, DPI guidance, FPS setup and training notes.", icon: BookOpen },
] as const;

function Tools() {
  const feature = useQuery({
    queryKey: ["gaming-video-feature"],
    queryFn: async () => {
      const { data } = await (supabase.from("app_settings") as any).select("\"gaming_video_lab_enabled\"").eq("id", true).single();
      return Boolean(data?.gaming_video_lab_enabled);
    },
    staleTime: 30_000,
  });

  const items = feature.data === true
    ? [...baseTools, { to: "/nexus-v-lab", title: "NEXUS V LAB", text: "Edit gaming clips, enhance quality, interpolate FPS and export locally.", icon: Video }]
    : [...baseTools];

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <AppHeader />
      <main className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8">
        <p className="text-[9px] font-bold tracking-[.3em] text-primary">DRAG X / TOOLKIT</p>
        <h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">PLAYER <span className="neon-text">TOOLS.</span></h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-white/40">Everything around calibration in one clean workspace. No game files, scripts or account access required.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ to, title, text, icon: Icon }) => (
            <Link key={to} to={to as any}>
              <Panel className="h-full border-white/10 p-6 transition hover:-translate-y-0.5 hover:border-primary/30">
                <Icon className="h-5 w-5 text-primary" />
                <h2 className="display mt-8 text-xl tracking-wide">{title}</h2>
                <p className="mt-3 text-sm leading-6 text-white/40">{text}</p>
                <div className="mt-7 flex items-center gap-2 text-[9px] font-bold tracking-[.2em] text-primary">OPEN TOOL <Sparkles className="h-3.5 w-3.5" /></div>
              </Panel>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
