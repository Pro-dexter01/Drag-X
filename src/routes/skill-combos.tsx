import { createFileRoute } from "@tanstack/react-router";
import { Check, Shield, Swords, Zap } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Panel } from "@/components/dx";

export const Route = createFileRoute("/skill-combos")({ ssr: false, head: () => ({ meta: [{ title: "DRAG X — Skill Combos" }] }), component: SkillCombos });

const combos = [
  { title: "Aggressive Entry", use: "Close-range fights", skills: ["Damage / pressure skill", "Mobility skill", "Shield or recovery skill"], icon: Swords },
  { title: "Balanced Clash", use: "Ranked mixed fights", skills: ["Damage skill", "Utility skill", "Recovery skill"], icon: Zap },
  { title: "Survival", use: "Late-zone play", skills: ["Defensive skill", "Mobility skill", "Recovery skill"], icon: Shield },
];

function SkillCombos() { return <div className="min-h-screen bg-[#050505] text-white"><AppHeader /><main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8"><p className="text-[9px] font-bold tracking-[.3em] text-primary">LOADOUT LAB</p><h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">SKILL <span className="neon-text">COMBOS.</span></h1><p className="mt-4 max-w-2xl text-sm leading-7 text-white/40">Build around your role instead of copying one universal loadout. Character names and effects can change between updates, so use these as composition patterns.</p><div className="mt-10 grid gap-4 md:grid-cols-3">{combos.map(({title,use,skills,icon:Icon})=><Panel key={title} className="border-white/10 p-6"><Icon className="h-5 w-5 text-primary"/><h2 className="display mt-7 text-2xl">{title}</h2><p className="mt-2 text-xs uppercase tracking-[.18em] text-white/25">{use}</p><div className="mt-7 space-y-3">{skills.map(s=><div key={s} className="flex items-center gap-3 rounded-xl border border-white/[.07] bg-white/[.02] p-3 text-sm text-white/60"><Check className="h-4 w-4 text-primary"/>{s}</div>)}</div></Panel>)}</div></main></div>; }
