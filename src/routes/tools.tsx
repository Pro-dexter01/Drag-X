import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Crown, Gamepad2, Gauge, Image as ImageIcon, Sparkles, Swords, Target, Type, Video } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Panel } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { publicText } from "@/lib/public-copy";
export const Route=createFileRoute("/tools")({ssr:false,head:()=>({meta:[{title:"DRAG X — Tools"},{name:"description",content:"DRAG X Free Fire tools, weapon data, training resources and utilities."}]}),component:Tools});
const baseTools=[
 {to:"/weapon-stats",title:"Weapon Stats",text:"Browse damage, range, fire rate and accuracy data in one place.",icon:Swords},
 {to:"/skill-combos",title:"Skill Combos",text:"Build and validate character combinations for different play styles.",icon:Gamepad2},
 {to:"/name-generator",title:"Name Generator",text:"Create clean, stylish Free Fire names without third-party generators.",icon:Type},
 {to:"/guides",title:"Guides",text:"Sensitivity tuning, DPI guidance, FPS setup and training notes.",icon:BookOpen},
] as const;
function Tools(){
 const{lang}=useI18n();const tx=(key:string)=>publicText(lang,key);
 const feature=useQuery({queryKey:["gaming-video-feature"],queryFn:async()=>{const{data}=await(supabase.from("app_settings") as any).select("gaming_video_lab_enabled").eq("id",true).single();return Boolean(data?.gaming_video_lab_enabled)},staleTime:30_000});
 const items=feature.data===true?[...baseTools,{to:"/nexus-v-lab",title:"NEXUS V LAB",text:"Edit gaming clips, enhance quality, interpolate FPS and export locally.",icon:Video}]:[...baseTools];
 return <div className="min-h-screen bg-[#050505] text-white"><AppHeader/><main className="mx-auto max-w-7xl px-5 pb-24 pt-10 sm:px-8"><p className="text-[9px] font-bold tracking-[.3em] text-primary">{tx("tools.eyebrow")}</p><h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">{tx("tools.title")}</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-white/40">{tx("tools.body")}</p><section className="mt-8"><p className="mb-3 text-[9px] font-bold tracking-[.24em] text-primary">DRAG X / MAIN MENU</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[{to:"/username",title:"Calibration",copy:"Start or return to your sensitivity calibration.",Icon:Gauge},{to:"/training",title:"Training",copy:"Open your training tools and practice resources.",Icon:Target},{to:"/tools",title:"Tools",copy:"Browse the complete utility collection.",Icon:BookOpen},{to:"/huds",title:"HUD Library",copy:"Open the community HUD collection.",Icon:ImageIcon},{to:"/premium",title:"Premium",copy:"View plans and manage premium access.",Icon:Crown}].map(({to,title,copy,Icon})=><Link key={to} to={to as any} className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[.025] p-4 transition hover:border-primary/30 hover:bg-primary/[.04]"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/[.08] text-primary"><Icon className="h-4 w-4"/></span><span className="min-w-0 flex-1"><b className="block text-sm text-white/80">{title}</b><small className="mt-1 block text-xs leading-5 text-white/35">{copy}</small></span><span className="text-primary/60">↗</span></Link>)}</div></section><div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map(({to,title,text,icon:Icon})=><Link key={to} to={to as any}><Panel className="h-full border-white/10 p-6 transition hover:-translate-y-0.5 hover:border-primary/30"><Icon className="h-5 w-5 text-primary"/><h2 className="display mt-8 text-xl tracking-wide">{title}</h2><p className="mt-3 text-sm leading-6 text-white/40">{text}</p><div className="mt-7 flex items-center gap-2 text-[9px] font-bold tracking-[.2em] text-primary">{tx("tools.open")} <Sparkles className="h-3.5 w-3.5"/></div></Panel></Link>)}</div></main></div>;
}
