import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Crosshair, Gauge, RotateCcw, Target } from "lucide-react";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { FeatureMenu } from "@/components/feature-menu";
import { LanguageMenu } from "@/lib/i18n";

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
  return <div className="min-h-screen bg-[#050505] text-white"><header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8"><Logo /><div className="flex items-center gap-2"><FeatureMenu /><LanguageMenu /></div></header><main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8"><p className="text-[9px] tracking-[.3em] text-primary">TRAINING GROUND</p><h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">FINE-TUNE <span className="neon-text">THE FEEL.</span></h1><p className="mt-4 max-w-2xl text-sm leading-7 text-white/40">DRAG X gives you a controlled starting point. This guide helps you refine it without changing everything at once.</p><div className="mt-10 grid gap-4 sm:grid-cols-2">{steps.map(([n,title,body]) => <Panel key={n} className="border-white/[.08] bg-white/[.018]"><div className="flex items-center justify-between"><span className="text-[9px] tracking-[.2em] text-primary">{n}</span><Target className="h-4 w-4 text-primary" /></div><h2 className="display mt-10 text-lg tracking-wide">{title}</h2><p className="mt-3 text-xs leading-6 text-white/35">{body}</p></Panel>)}</div><div className="mt-10 grid gap-4 lg:grid-cols-3"><Panel><Crosshair className="h-5 w-5 text-primary"/><h3 className="display mt-5 text-lg">BELOW TARGET</h3><p className="mt-2 text-xs leading-6 text-white/35">Increase the control involved by a small step, then repeat the same test.</p></Panel><Panel><Gauge className="h-5 w-5 text-primary"/><h3 className="display mt-5 text-lg">OVERSHOOT</h3><p className="mt-2 text-xs leading-6 text-white/35">Lower the relevant control rather than changing all six values.</p></Panel><Panel><RotateCcw className="h-5 w-5 text-primary"/><h3 className="display mt-5 text-lg">INCONSISTENT</h3><p className="mt-2 text-xs leading-6 text-white/35">Repeat the same motion and check FPS stability before making large sensitivity changes.</p></Panel></div><div className="mt-10 flex flex-col gap-3 sm:flex-row"><Link to="/drag-test"><NeonButton className="h-11 px-6 text-[10px] tracking-[.16em]">RUN DRAG TEST <ArrowRight className="h-4 w-4"/></NeonButton></Link><Link to="/username"><NeonButton variant="outline" className="h-11 px-6 text-[10px] tracking-[.16em]">START CALIBRATION</NeonButton></Link></div><div id="tools" className="mt-20 border-t border-white/[.07] pt-10"><p className="text-[9px] tracking-[.3em] text-primary">DRAG X TOOLS</p><p className="mt-3 text-sm text-white/45">More gaming utilities can live here as they are added. For now, the calibration engine, drag physics test and training workflow stay focused on the core product.</p></div></main></div>;
}
