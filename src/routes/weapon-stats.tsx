import { createFileRoute } from "@tanstack/react-router";
import { Search, Swords } from "lucide-react";
import { useMemo, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { Panel } from "@/components/dx";

export const Route = createFileRoute("/weapon-stats")({ ssr: false, head: () => ({ meta: [{ title: "DRAG X — Weapon Stats" }] }), component: WeaponStats });

type Weapon = { name: string; type: string; damage: number; range: number; fireRate: number; accuracy: number };
const weapons: Weapon[] = [
  { name: "M1887", type: "Shotgun", damage: 100, range: 15, fireRate: 42, accuracy: 10 },
  { name: "M1014", type: "Shotgun", damage: 94, range: 16, fireRate: 55, accuracy: 14 },
  { name: "UMP", type: "SMG", damage: 50, range: 39, fireRate: 75, accuracy: 43 },
  { name: "AC80", type: "Marksman", damage: 61, range: 78, fireRate: 35, accuracy: 55 },
  { name: "Woodpecker", type: "Marksman", damage: 85, range: 63, fireRate: 39, accuracy: 69 },
  { name: "AWM", type: "Sniper", damage: 92, range: 91, fireRate: 27, accuracy: 90 },
  { name: "GROZA", type: "AR", damage: 65, range: 79, fireRate: 58, accuracy: 54 },
  { name: "MP40", type: "SMG", damage: 48, range: 30, fireRate: 92, accuracy: 37 },
];

function WeaponStats() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => weapons.filter(w => `${w.name} ${w.type}`.toLowerCase().includes(query.toLowerCase())), [query]);
  return <div className="min-h-screen bg-[#050505] text-white"><AppHeader /><main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8"><div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[9px] font-bold tracking-[.3em] text-primary">WEAPON LAB</p><h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">WEAPON <span className="neon-text">STATS.</span></h1></div><label className="relative block w-full sm:w-72"><Search className="absolute left-3 top-3 h-4 w-4 text-white/25" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search weapon..." className="h-10 w-full rounded-xl border border-white/10 bg-white/[.03] pl-10 pr-3 text-sm outline-none focus:border-primary/40" /></label></div><Panel className="mt-8 overflow-hidden border-white/10 p-0"><div className="grid grid-cols-[1.4fr_.9fr_repeat(4,.7fr)] border-b border-white/10 bg-white/[.025] px-4 py-3 text-[8px] font-bold tracking-[.18em] text-white/30 sm:px-6"><span>WEAPON</span><span>TYPE</span><span>DAMAGE</span><span>RANGE</span><span>FIRE</span><span>ACC</span></div>{filtered.map(w => <div key={w.name} className="grid grid-cols-[1.4fr_.9fr_repeat(4,.7fr)] items-center border-b border-white/[.06] px-4 py-4 text-sm last:border-0 sm:px-6"><span className="flex items-center gap-2 font-semibold"><Swords className="h-3.5 w-3.5 text-primary" />{w.name}</span><span className="text-xs text-white/40">{w.type}</span><span>{w.damage}</span><span>{w.range}</span><span>{w.fireRate}</span><span>{w.accuracy}</span></div>)}{filtered.length===0&&<div className="p-10 text-center text-sm text-white/35">No weapon matches that search.</div>}</Panel><p className="mt-4 text-xs leading-6 text-white/30">Stats are reference data for comparison and can change with game updates. Treat the table as a guide, not a guarantee of in-match results.</p></main></div>;
}
