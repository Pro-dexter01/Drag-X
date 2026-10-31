import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Clipboard, RotateCcw, Shield, Swords, Zap } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app-header";
import { Panel, NeonButton } from "@/components/dx";

export const Route=createFileRoute("/skill-combos")({ssr:false,head:()=>({meta:[{title:"DRAG X — Skill Combo Builder"},{name:"description",content:"Build valid Free Fire character loadouts with one active skill and three passive skills."}]}),component:SkillCombos});
type SkillType="ACTIVE"|"PASSIVE";
type Character={name:string;skill:string;type:SkillType;role:string;detail:string};
const characters:Character[]=[
{name:"Alok",skill:"Drop the Beat",type:"ACTIVE",role:"Healing and movement",detail:"Creates an aura that restores HP and increases movement speed for Alok and nearby allies."},
{name:"K",skill:"Master of All",type:"ACTIVE",role:"EP sustain",detail:"Increases EP capacity and switches between EP recovery and faster EP-to-HP conversion modes."},
{name:"Tatsuya",skill:"Rebel Rush",type:"ACTIVE",role:"Rapid entry",detail:"Performs a fast forward dash to close distance or reposition."},
{name:"Oscar",skill:"Valiant Dash",type:"ACTIVE",role:"Gloo Wall breach",detail:"Charges through a Gloo Wall and disrupts enemies in the dash path."},
{name:"Kenta",skill:"Tempest Raid",type:"ACTIVE",role:"Breach and reposition",detail:"Sends a moving tempest through Gloo Walls; can teleport to it and gain temporary damage reduction. OB55 rework."},
{name:"Wukong",skill:"Camouflage",type:"ACTIVE",role:"Ambush and escape",detail:"Transforms into a bush for a limited time; firing cancels the disguise."},
{name:"Chrono",skill:"Time Turner",type:"ACTIVE",role:"Temporary protection",detail:"Deploys a temporary protective force field."},
{name:"Dimitri",skill:"Healing Heartbeat",type:"ACTIVE",role:"Squad recovery",detail:"Creates a healing zone where allies recover HP and can self-recover when knocked."},
{name:"Skyler",skill:"Riptide Rhythm",type:"ACTIVE",role:"Gloo Wall counter",detail:"Sends a sonic wave that damages Gloo Walls and gains recovery value from deploying Gloo Walls."},
{name:"Clu",skill:"Tracing Steps",type:"ACTIVE",role:"Enemy information",detail:"Reveals nearby enemy positions when its detection conditions are met."},
{name:"Morse",skill:"Stealth Bytes",type:"ACTIVE",role:"Flank and stealth",detail:"Enters stealth to reposition. OB55 increased aim-assist counterplay range and reduced maximum stealth duration."},
{name:"Jota",skill:"Sustained Raids",type:"PASSIVE",role:"Fight sustain",detail:"Restores HP through successful firearm engagements and takedowns."},
{name:"Moco",skill:"Hacker's Eye",type:"PASSIVE",role:"Enemy tracking",detail:"Marks enemies you hit so their position stays visible for a short time."},
{name:"Kelly",skill:"Dash",type:"PASSIVE",role:"Movement",detail:"Increases sprint speed; the awakened version adds a first-shot bonus after sprinting."},
{name:"D-Bee",skill:"Bullet Beats",type:"PASSIVE",role:"Moving accuracy",detail:"Improves movement speed and accuracy while firing on the move."},
{name:"Hayato",skill:"Bushido",type:"PASSIVE",role:"Armor penetration",detail:"Increases armor penetration as your HP decreases."},
{name:"Laura",skill:"Sharp Shooter",type:"PASSIVE",role:"Scoped accuracy",detail:"Improves accuracy while scoped in."},
{name:"Maro",skill:"Falcon Fervor",type:"PASSIVE",role:"Range damage",detail:"Increases damage with distance and adds value against marked enemies."},
{name:"Dasha",skill:"Partying On",type:"PASSIVE",role:"Recoil handling",detail:"Reduces fall damage and recoil build-up."},
{name:"Miguel",skill:"Crazy Slayer",type:"PASSIVE",role:"EP on takedown",detail:"Restores EP after securing an elimination."},
{name:"Luqueta",skill:"Hat Trick",type:"PASSIVE",role:"Maximum HP",detail:"Raises maximum HP as you secure eliminations, up to its in-game limit."},
{name:"Shirou",skill:"Damage Delivered",type:"PASSIVE",role:"Counter-mark and penetration",detail:"Marks an enemy who damages you and empowers your next shot against that target."},
{name:"Maxim",skill:"Gluttony",type:"PASSIVE",role:"Fast recovery items",detail:"Reduces the time needed to consume healing items and mushrooms."},
{name:"Kapella",skill:"Healing Song",type:"PASSIVE",role:"Healing support",detail:"Improves healing effects and helps limit HP loss during downs."},
{name:"Thiva",skill:"Vital Vibes",type:"PASSIVE",role:"Revive support",detail:"Speeds up teammate revives and provides post-revive recovery."},
{name:"Rafael",skill:"Dead Silent",type:"PASSIVE",role:"Silent ranged pressure",detail:"Suppresses sniper and marksman rifle shots and applies an anti-heal effect after knocks."},
{name:"Nikita",skill:"Firearms Expert",type:"PASSIVE",role:"Reload handling",detail:"Improves reload speed, with additional value for SMGs."},
{name:"Luna",skill:"Fight or Flight",type:"PASSIVE",role:"Firing mobility",detail:"Adds rate of fire and converts part of that value into movement speed after hitting enemies; OB55 rate-of-fire bonus is 5%."}
];
const presets=[
{id:"br-rush",mode:"BATTLE ROYALE",role:"Aggressive rush",slots:["Alok","Jota","Moco","Kelly"],why:"Healing and movement support entry; Jota rewards weapon engagements, Moco tracks targets and Kelly helps chase or rotate."},
{id:"cs-entry",mode:"CLASH SQUAD",role:"Close-range entry",slots:["Oscar","Jota","D-Bee","Hayato"],why:"Oscar opens a Gloo Wall push; Jota supports sustain, D-Bee helps moving gunfights and Hayato adds pressure at low HP."},
{id:"br-sustain",mode:"BATTLE ROYALE",role:"EP sustain",slots:["K","Miguel","Maxim","Moco"],why:"K and Miguel support EP economy, Maxim speeds item use and Moco helps keep opponents tracked."},
{id:"sniper",mode:"BATTLE ROYALE",role:"Sniper / marksman",slots:["Chrono","Laura","Maro","Rafael"],why:"A defensive active skill supports scoped positioning; Laura adds scoped accuracy, Maro rewards distance and Rafael reduces shot audio."},
{id:"squad-support",mode:"CLASH SQUAD",role:"Squad support",slots:["Dimitri","Kapella","Thiva","Moco"],why:"A recovery zone is supported by healing and revive passives, while Moco provides team information."}
];
const byName=new Map(characters.map(c=>[c.name,c]));
function SkillCombos(){
 const[mode,setMode]=useState<"BATTLE ROYALE"|"CLASH SQUAD">("BATTLE ROYALE");
 const[active,setActive]=useState("Alok");const[passives,setPassives]=useState(["Jota","Moco","Kelly"]);const[search,setSearch]=useState("");const[copied,setCopied]=useState(false);
 const valid=new Set([active,...passives]).size===4&&passives.length===3&&byName.get(active)?.type==="ACTIVE"&&passives.every(n=>byName.get(n)?.type==="PASSIVE");
 const selected=[active,...passives].map(n=>byName.get(n)).filter(Boolean) as Character[];
 const passiveIndex=characters.filter(c=>c.type==="PASSIVE"&&(c.name+" "+c.skill+" "+c.role).toLowerCase().includes(search.toLowerCase()));
 function applyPreset(slots:string[]){setActive(slots[0]);setPassives(slots.slice(1));setCopied(false)}
 function changePassive(index:number,value:string){setPassives(old=>old.map((v,i)=>i===index?value:v));setCopied(false)}
 async function copy(){if(!valid){toast.error("Choose one active skill and three unique passive characters.");return}const value=selected.map((c,i)=>`${i===0?"ACTIVE":"PASSIVE "+i}: ${c.name} — ${c.skill}`).join("\n");try{await navigator.clipboard.writeText(value);setCopied(true);toast.success("Skill loadout copied.")}catch{toast.error("Clipboard access is unavailable in this browser.")}}
 return <div className="min-h-screen bg-[#050505] text-white"><AppHeader/><main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8">
 <p className="text-[9px] font-bold tracking-[.3em] text-primary">LOADOUT LAB / OB55 BASELINE</p><h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">SKILL <span className="neon-text">COMBOS.</span></h1><p className="mt-4 max-w-2xl text-sm leading-7 text-white/45">Build a legal Free Fire character loadout: one active skill and three passive skills. Start with a role-based preset, then change every slot.</p>
 <div className="mt-8 flex flex-wrap gap-2">{(["BATTLE ROYALE","CLASH SQUAD"] as const).map(m=><button key={m} onClick={()=>setMode(m)} className={`rounded-xl border px-4 py-3 text-[9px] font-black tracking-[.16em] transition ${mode===m?"border-primary/50 bg-primary/10 text-primary":"border-white/10 bg-white/[.02] text-white/45"}`}>{m}</button>)}</div>
 <div className="mt-7 grid gap-4 lg:grid-cols-[.95fr_1.05fr]"><section className="space-y-3"><div className="flex items-center justify-between"><h2 className="display text-xl">RECOMMENDED BUILDS</h2>{mode==="BATTLE ROYALE"?<Shield className="h-4 w-4 text-primary"/>:<Swords className="h-4 w-4 text-primary"/>}</div>{presets.filter(p=>p.mode===mode).map(p=><button key={p.id} onClick={()=>applyPreset(p.slots)} className="w-full rounded-2xl border border-white/10 bg-white/[.025] p-4 text-left transition hover:border-primary/35"><p className="text-[8px] font-bold tracking-[.2em] text-primary">{p.mode} · {p.role.toUpperCase()}</p><p className="mt-2 text-sm font-semibold">{p.slots.join(" + ")}</p><p className="mt-2 text-xs leading-5 text-white/40">{p.why}</p><span className="mt-3 inline-block rounded-lg border border-primary/20 bg-primary/[.06] px-2 py-1 text-[8px] font-bold text-primary">LOAD PRESET</span></button>)}</section>
 <section><Panel className="border-white/10 p-5 sm:p-6"><p className="text-[9px] tracking-[.25em] text-primary">CUSTOM LOADOUT</p><h2 className="display mt-2 text-2xl">BUILD YOUR COMBO</h2><div className="mt-6"><label className="text-[9px] font-bold tracking-[.18em] text-white/35">ACTIVE SKILL · ONE ONLY</label><select value={active} onChange={e=>{setActive(e.target.value);setCopied(false)}} className="mt-2 h-12 w-full rounded-xl border border-primary/25 bg-[#0b0b0b] px-3 text-sm text-white outline-none focus:border-primary">{characters.filter(c=>c.type==="ACTIVE").map(c=><option key={c.name} value={c.name}>{c.name} — {c.skill}</option>)}</select><p className="mt-2 text-xs leading-5 text-white/40">{byName.get(active)?.detail}</p></div><div className="mt-6 space-y-4">{passives.map((v,i)=><div key={i}><label className="text-[9px] font-bold tracking-[.18em] text-white/35">PASSIVE SLOT {i+1}</label><select value={v} onChange={e=>changePassive(i,e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-[#0b0b0b] px-3 text-sm text-white outline-none focus:border-primary"><option value="">Choose passive…</option>{characters.filter(c=>c.type==="PASSIVE"&&(c.name===v||!passives.includes(c.name))).map(c=><option key={c.name} value={c.name}>{c.name} — {c.skill}</option>)}</select><p className="mt-2 text-xs leading-5 text-white/40">{byName.get(v)?.detail??"Choose a passive character."}</p></div>)}</div><div className="mt-6 flex flex-wrap gap-2"><NeonButton onClick={()=>void copy()} disabled={!valid}><Clipboard className="h-4 w-4"/>{copied?"COPIED":"COPY LOADOUT"}</NeonButton><NeonButton variant="outline" onClick={()=>{setActive("Alok");setPassives(["Jota","Moco","Kelly"]);setCopied(false)}}><RotateCcw className="h-4 w-4"/>RESET</NeonButton></div><div className="mt-5 rounded-xl border border-white/[.07] bg-black/30 p-4"><div className="flex items-center justify-between"><p className="text-[9px] font-bold tracking-[.2em] text-white/35">LOADOUT VALIDATION</p><span className={valid?"text-primary":"text-red-400"}>{valid?"VALID 4/4":"INVALID"}</span></div><p className="mt-2 text-xs leading-5 text-white/45">{valid?"One active skill and three unique passive characters are selected.":"Select exactly three different passive characters. An active character cannot be repeated in a passive slot."}</p></div></Panel></section></div>
 <section className="mt-10"><div className="flex items-end justify-between gap-4"><div><p className="text-[9px] tracking-[.25em] text-primary">CHARACTER INDEX</p><h2 className="display mt-2 text-2xl">PASSIVE SKILL REFERENCE</h2></div><span className="text-[9px] text-white/30">{passiveIndex.length} MATCHES</span></div><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search passive characters or skills…" className="mt-5 h-11 w-full rounded-xl border border-white/10 bg-white/[.025] px-4 text-sm outline-none focus:border-primary/40"/><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{passiveIndex.map(c=><Panel key={c.name} className="border-white/[.08] p-4"><div className="flex items-center justify-between"><p className="font-semibold">{c.name}</p><span className="text-[8px] tracking-widest text-primary">PASSIVE</span></div><p className="mt-1 text-[10px] font-bold text-white/55">{c.skill} · {c.role}</p><p className="mt-2 text-xs leading-5 text-white/40">{c.detail}</p></Panel>)}</div></section>
 <p className="mt-8 text-[10px] leading-5 text-white/25">Skill effects can be adjusted by Garena between patches. This builder enforces the one-active / three-passive loadout structure; confirm current numeric values on the in-game skill cards. OB55 changes are reflected where noted.</p>
 </main></div>
}
