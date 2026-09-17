import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, RotateCcw, Target, Zap } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { FeatureMenu } from "@/components/feature-menu";
import { LanguageMenu } from "@/lib/i18n";

export const Route = createFileRoute("/drag-test")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X — Drag Calibration" }, { name: "description", content: "Measure your real drag speed and consistency for DRAG X calibration." }] }),
  component: DragTest,
});

type Sample = { distance: number; duration: number; speed: number };
type Point = { x: number; y: number; t: number };

function DragTest() {
  const navigate = useNavigate();
  const [samples, setSamples] = useState<Sample[]>([]);
  const [ball, setBall] = useState({ x: 50, y: 78 });
  const [active, setActive] = useState(false);
  const start = useRef<Point | null>(null);
  const done = samples.length >= 5;
  const avgSpeed = samples.length ? samples.reduce((n, x) => n + x.speed, 0) / samples.length : 0;
  const avgDistance = samples.length ? samples.reduce((n, x) => n + x.distance, 0) / samples.length : 0;
  const avgDuration = samples.length ? samples.reduce((n, x) => n + x.duration, 0) / samples.length : 0;
  const mean = avgSpeed || 1;
  const variance = samples.length ? samples.reduce((n, x) => n + Math.pow(x.speed - mean, 2), 0) / samples.length : 0;
  const consistency = samples.length ? Math.max(0, Math.min(1, 1 - Math.sqrt(variance) / mean)) : 0;

  function resetBall() { setBall({ x: 50, y: 78 }); }

  function down(e: PointerEvent<HTMLDivElement>) {
    if (done) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    setActive(true);
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    if (!start.current || done) return;
    const area = e.currentTarget.parentElement?.getBoundingClientRect();
    if (!area) return;
    const x = ((e.clientX - area.left) / area.width) * 100;
    const y = ((e.clientY - area.top) / area.height) * 100;
    setBall({ x: Math.max(7, Math.min(93, x)), y: Math.max(7, Math.min(93, y)) });
  }

  function up(e: PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const s = start.current;
    const distance = Math.hypot(e.clientX - s.x, e.clientY - s.y);
    const duration = Math.max(1, performance.now() - s.t);
    const upward = s.y - e.clientY;
    if (upward >= 40 && distance >= 40) {
      setSamples(v => [...v, { distance, duration, speed: distance / (duration / 1000) }].slice(0, 5));
    }
    start.current = null;
    setActive(false);
    resetBall();
  }

  function saveAndContinue() {
    const profile = {
      averageSpeed: Math.round(avgSpeed),
      averageDistance: Math.round(avgDistance),
      averageDuration: Math.round(avgDuration),
      consistency: Number(consistency.toFixed(3)),
      samples: samples.length,
      measuredAt: new Date().toISOString(),
    };
    sessionStorage.setItem("dragx.dragProfile", JSON.stringify(profile));
    void navigate({ to: "/calibrate" });
  }

  function reset() {
    start.current = null;
    setSamples([]);
    setActive(false);
    resetBall();
    sessionStorage.removeItem("dragx.dragProfile");
  }

  return <div className="min-h-screen bg-[#050505] text-white">
    <header className="sticky top-3 z-40 mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#090909]/90 px-3 py-2.5 shadow-2xl shadow-black/30 backdrop-blur-xl sm:px-4">
      <Logo />
      <div className="flex items-center gap-2"><FeatureMenu /><LanguageMenu /></div>
    </header>
    <main className="mx-auto max-w-4xl px-5 pb-20 pt-8 sm:px-8">
      <div className="mb-8"><p className="text-[9px] tracking-[.3em] text-primary">PHYSICS CALIBRATION</p><h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">TEST YOUR <span className="neon-text">DRAG.</span></h1><p className="mt-4 max-w-2xl text-sm leading-7 text-white/40">Drag the orange target upward five times using the same motion you use for a drag shot. DRAG X measures speed, distance and consistency.</p></div>
      <Panel className="overflow-hidden border-primary/15 p-0">
        <div className="border-b border-white/10 bg-white/[.018] p-5 sm:p-7"><div className="flex items-center justify-between"><div><p className="text-[9px] tracking-[.25em] text-white/30">DRAG TEST</p><p className="display mt-2 text-xl tracking-wider">{samples.length}/5 SWIPES</p></div><div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/[.07]"><Target className="h-5 w-5 text-primary" /></div></div></div>
        <div className="p-5 sm:p-8">
          <div className={`relative min-h-[430px] select-none touch-none overflow-hidden rounded-[2rem] border transition ${active ? "border-primary/60 bg-primary/[.045] shadow-[0_0_70px_rgba(255,115,0,.10)]" : "border-white/10 bg-black/30"}`}>
            <div className="pointer-events-none absolute inset-x-10 top-[22%] h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
            <div className="pointer-events-none absolute inset-x-10 bottom-[20%] h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><div className="h-56 w-28 rounded-full border border-dashed border-primary/10" /></div>
            <div
              role="button"
              tabIndex={0}
              aria-label="Drag target upward"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              className="absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border border-primary/70 bg-primary/15 shadow-[0_0_35px_rgba(255,115,0,.38)] transition-[left,top,transform] duration-75 active:cursor-grabbing"
              style={{ left: `${ball.x}%`, top: `${ball.y}%` }}
            >
              <div className="absolute inset-2 rounded-full border border-primary/50 bg-primary/20" />
              <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-[0_0_18px_rgba(255,115,0,.8)]" />
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-7 text-center"><p className="text-[10px] font-bold tracking-[.25em] text-white/65">{done ? "TEST COMPLETE" : active ? "RELEASE AT THE TOP" : "DRAG THE ORANGE TARGET UP"}</p><p className="mt-2 text-xs text-white/30">Grab the target itself and pull upward in one natural motion.</p></div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-4"><Stat label="AVG SPEED" value={avgSpeed ? `${Math.round(avgSpeed)} px/s` : "—"} /><Stat label="DISTANCE" value={avgDistance ? `${Math.round(avgDistance)} px` : "—"} /><Stat label="TIME" value={avgDuration ? `${Math.round(avgDuration)} ms` : "—"} /><Stat label="CONSISTENCY" value={samples.length ? `${Math.round(consistency * 100)}%` : "—"} /></div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row"><button type="button" onClick={reset} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/10 px-5 text-[10px] font-bold tracking-[.16em] text-white/45 hover:text-white"><RotateCcw className="h-4 w-4" />RESET</button>{done ? <button type="button" onClick={saveAndContinue} className="flex h-11 flex-1 items-center justify-center"><NeonButton className="h-11 w-full text-[10px] tracking-[.16em]"><Check className="h-4 w-4" />USE DRAG TEST FOR CALIBRATION <ArrowRight className="h-4 w-4" /></NeonButton></button> : <div className="flex-1 rounded-xl border border-primary/10 bg-primary/[.025] px-4 py-3 text-[10px] leading-5 text-white/35"><Zap className="mr-2 inline h-3.5 w-3.5 text-primary" />Complete five upward drags to create the calibration profile.</div>}</div>
        </div>
      </Panel>
    </main>
  </div>;
}
function Stat({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-white/[.07] bg-white/[.018] p-4"><p className="text-[8px] tracking-[.18em] text-white/25">{label}</p><p className="display mt-2 text-lg text-white">{value}</p></div>; }
