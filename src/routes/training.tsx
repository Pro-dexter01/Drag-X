import { createFileRoute, Link } from "@tanstack/react-router";
import { Crosshair, Gauge, RotateCcw, Target } from "lucide-react";
import { NeonButton, Panel } from "@/components/dx";
import { AppHeader } from "@/components/app-header";
import { useI18n } from "@/lib/i18n";
import { publicText } from "@/lib/public-copy";

export const Route = createFileRoute("/training")({
  head: () => ({ meta: [{ title: "DRAG X — Training & Fine Tuning" }, { name: "description", content: "Training Ground workflow for refining DRAG X sensitivity." }] }),
  component: Training,
});

const steps = [
  ["01", "Apply the baseline", "Enter the six DRAG X values exactly as generated before changing anything."],
  ["02", "Repeat the same drag", "Use the same target distance, fire button and hand motion for several attempts."],
  ["03", "Read the correction", "If the crosshair stops below the target, increase the relevant control. If it overshoots, reduce it."],
  ["04", "Change one control", "Move only one sensitivity value at a time so you know what actually improved the result."],
];

function Training() {
  const { lang } = useI18n();
  const tx = (key: string) => publicText(lang, key);
  return <div className="min-h-screen bg-[#050505] text-white"><AppHeader /><main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8"><p className="text-[9px] tracking-[.3em] text-primary">{tx("training.eyebrow")}</p><h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">{tx("training.title")}</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-white/40">{tx("training.body")}</p><div className="mt-10 grid gap-4 sm:grid-cols-2">{steps.map(([n,title,body]) => <Panel key={n} className="border-white/[.08] bg-white/[.018]"><div className="flex items-center justify-between"><span className="text-[9px] tracking-[.2em] text-primary">{n}</span><Target className="h-4 w-4 text-primary" /></div><h2 className="display mt-10 text-lg tracking-wide">{title}</h2><p className="mt-3 text-xs leading-6 text-white/35">{body}</p></Panel>)}</div><div className="mt-10 grid gap-4 lg:grid-cols-3"><Panel><Crosshair className="h-5 w-5 text-primary"/><h3 className="display mt-5 text-lg">{tx("training.below")}</h3><p className="mt-2 text-xs leading-6 text-white/35">{tx("training.belowbody")}</p></Panel><Panel><Gauge className="h-5 w-5 text-primary"/><h3 className="display mt-5 text-lg">{tx("training.overshoot")}</h3><p className="mt-2 text-xs leading-6 text-white/35">{tx("training.overshootbody")}</p></Panel><Panel><RotateCcw className="h-5 w-5 text-primary"/><h3 className="display mt-5 text-lg">{tx("training.inconsistent")}</h3><p className="mt-2 text-xs leading-6 text-white/35">{tx("training.inconsistentbody")}</p></Panel></div><div className="mt-10 flex flex-col gap-3 sm:flex-row"><Link to="/calibrate"><NeonButton className="h-11 px-6 text-[10px] tracking-[.16em]">{tx("training.run")} <Target className="h-4 w-4"/></NeonButton></Link><Link to="/calibrate"><NeonButton variant="outline" className="h-11 px-6 text-[10px] tracking-[.16em]">{tx("training.start")}</NeonButton></Link></div><div id="tools" className="mt-20 border-t border-white/[.07] pt-10"><p className="text-[9px] tracking-[.3em] text-primary">{tx("training.tools")}</p><p className="mt-3 text-sm text-white/45">{tx("training.toolsbody")}</p></div></main></div>;
}
