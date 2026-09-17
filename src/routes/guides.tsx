import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, ChevronRight, Gauge, Smartphone, Target } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Panel } from "@/components/dx";

export const Route = createFileRoute("/guides")({ ssr: false, head: () => ({ meta: [{ title: "DRAG X — Guides" }] }), component: Guides });
const guides=[
 {title:"Sensitivity tuning",icon:Target,text:"Treat generated sensitivity as a starting point. Test the same drag repeatedly, then adjust one control at a time in small increments."},
 {title:"Device & DPI setup",icon:Smartphone,text:"Use the detected device profile where available. Android display density and Smallest Width should come from trusted device data or the user's own settings rather than guesses."},
 {title:"FPS & performance",icon:Gauge,text:"Prefer a stable FPS mode over a higher mode that causes frame drops. Keep animations off when that is part of the player's chosen setup."},
 {title:"Training method",icon:BookOpen,text:"Repeat the same movement, observe whether you stop short or overshoot, change one control, and repeat. Consistency matters more than a single perfect-looking result."},
];
function Guides(){return <div className="min-h-screen bg-[#050505] text-white"><AppHeader/><main className="mx-auto max-w-5xl px-5 pb-20 pt-10 sm:px-8"><p className="text-[9px] font-bold tracking-[.3em] text-primary">DRAG X ACADEMY</p><h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">PLAY <span className="neon-text">SMARTER.</span></h1><div className="mt-10 space-y-3">{guides.map(({title,icon:Icon,text})=><Panel key={title} className="border-white/10 p-5 sm:p-6"><div className="flex items-start gap-4"><div className="rounded-xl border border-primary/15 bg-primary/[.05] p-3"><Icon className="h-5 w-5 text-primary"/></div><div className="flex-1"><h2 className="display text-xl tracking-wide">{title}</h2><p className="mt-2 max-w-3xl text-sm leading-7 text-white/40">{text}</p></div><ChevronRight className="mt-1 h-4 w-4 text-white/20"/></div></Panel>)}</div></main></div>}
