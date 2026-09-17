import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Gauge, RotateCcw, Target } from "lucide-react";
import { useRef, useState } from "react";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { FeatureMenu } from "@/components/feature-menu";
import { LanguageMenu } from "@/lib/i18n";

export const Route = createFileRoute("/drag-test")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X — Drag Calibration" }, { name: "description", content: "Measure your real drag speed and consistency for DRAG X calibration." }] }),
  component: DragTest,
});

type Sample = { distance: number; duration: number; speed: number };

function DragTest() {
  const [samples, setSamples] = useState<Sample[]>([]);
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const [active, setActive] = useState(false);
  const done = samples.length >= 5;
  const avgSpeed = samples.length ? samples.reduce((n, x) => n + x.speed, 0) / samples.length : 0;
  const avgDistance = samples.length ? samples.reduce((n, x) => n + x.distance, 0) / samples.length : 0;
  const avgDuration = samples.length ? samples.reduce((n, x) => n + x.duration, 0) / samples.length : 0;
  const mean = avgSpeed || 1;
  const variance = samples.length ? samples.reduce((n, x) => n + Math.pow(x.speed - mean, 2), 0) / samples.length : 0;
  const consistency = samples.length ? Math.max(0, Math.min(1, 1 - Math.sqrt(variance) / mean)) : 0;

  function down(e: React.PointerEvent<HTMLDivElement>) {
    if (done) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    setActive(true);
  }
  function up(e: React.PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const s = start.current;
    const distance = Math.hypot(e.clientX - s.x, e.clientY - s.y);
    const duration = Math.max(1, performance.now() - s.t);
    if (distance >= 40) setSamples(v => [...v, { distance, duration, speed: distance / (duration / 1000) }].slice(0, 5));
    start.current = null;
    setActive(false);
  }
  function save() {
    const profile = { averageSpeed: Math.round(avgSpeed), averageDistance: Math.round(avgDistance), averageDuration: Math.round(avgDuration), consistency: Number(consistency.toFixed(3)), samples: samples.length, measuredAt: new Date().toISOString() };
    sessionStorage.setItem("dragx.dragProfile", JSON.stringify(profile));
  }
  function reset() { start.current = null; setSamples([]); setActive(false); sessionStorage.removeItem("dragx.dragProfile"); }

  return <div className="min-h-screen bg-[#050505] text-white">
    <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8"><Logo /><div className="flex items-center gap-2"><FeatureMenu /><LanguageMenu /></div></header>
    <main className="mx-auto max-w-4xl px-5 pb-20 pt-8 sm:px-8">
      <div className="mb-8"><p className="text-[9px] tracking-[.3em] text-primary">PHYSICS CALIBRATION</p><h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">TEST YOUR <span className="neon-text">DRAG.</span></h1><p className="mt-4 max-w-2xl text-sm leading-7 text-white/40">Perform five natural upward swipes. DRAG X measures speed, distance and consistency. No game login, macro or game-file access is used.</p></div>
      <Panel className="overflow-hidden border-primary/15 p-0">
        <div className="border-b border-white/10 bg-white/[.018] p-5 sm:p-7"><div className="flex items-center justify-between"><div><p className="text-[9px] tracking-[.25em] text-white/30">DRAG TEST</p><p className="display mt-2 text-xl tracking-wider">{samples.length}/5 SWIPES</p></div><div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/[.07]"><Target className="h-5 w-5 text-primary" /></div></div></div>
        <div className="p-5 sm:p-8"><div onPointerDown={down} onPointerUp={up} onPointerCancel={up} className={`relative flex min-h-[390px] select-none touch-none items-center justify-center overflow-hidden rounded-[2rem] border transition ${active ? "border-primary/60 bg-primary/[.045] shadow-[0_0_70px_rgba(255,115,0,.10)]" : "border-white/10 bg-black/30"}`}>
          <div className="pointer-events-none absolute inset-x-8 top-1/2 h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent" />
          <div className="pointer-events-none text-center"><div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-primary/25 bg-primary/[.06]"><Gauge className="h-8 w-8 text-primary" /></div><p className="mt-5 text-[10px] font-bold tracking-[.25em] text-white/65">{done ? "TEST COMPLETE" : active ? "KEEP DRAGGING" : "SWIPE UP HERE"}</p><p className="mt-2 max-w-xs text-xs leading-5 text-white/30">Use the same motion you normally use for a drag shot.</p></div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-4"><Stat label="AVG SPEED" value={avgSpeed ? `${Math.round(avgSpeed)} px/s` : "—"} /><Stat label="DISTANCE" value={avgDistance ? `${Math.round(avgDistance)} px` : "—"} /><Stat label="TIME" value={avgDuration ? `${Math.round(avgDuration)} ms` : "—"} /><Stat label="CONSISTENCY" value={samples.length ? `${Math.round(consistency * 100)}%` : "—"} /></div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row"><button type="button" onClick={reset} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 px-5 text-[10px] font-bold tracking-[.16em] text-white/45 hover:text-white"><RotateCcw className="h-4 w-4" />RESET</button>{done ? <Link to="/calibrate" onClick={save} className="flex-1"><NeonButton className="h-11 w-full text-[10px] tracking-[.16em]"><Check className="h-4 w-4" />USE DRAG PROFILE <ArrowRight className="h-4 w-4" /></NeonButton></Link> : <div className="flex-1 rounded-xl border border-primary/10 bg-primary/[.025] px-4 py-3 text-[10px] leading-5 text-white/35">Complete five swipes to create a calibration profile.</div>}</div></div>
      </Panel>
    </main>
  </div>;
}
function Stat({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-white/[.07] bg-white/[.018] p-4"><p className="text-[8px] tracking-[.18em] text-white/25">{label}</p><p className="display mt-2 text-lg text-white">{value}</p></div>; }
