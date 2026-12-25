import { useEffect, useMemo, useRef, useState } from "react";
import type { TouchProfile } from "@/lib/engine-v3";

type Method="HALF_MOON"|"MOON"|"CHEST_LEVEL"|"LEG_LEVEL"|"DIAGONAL"|"STRAIGHT";
type Point={x:number;y:number;t:number};
type Stroke={points:Point[];distance:number;duration:number;speed:number;verticality:number;horizontal:number;upward:boolean;efficiency:number;turns:number;acceleration:number};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
function analyze(points:Point[]):Stroke{
 let distance=0,turns=0,acceleration=0;const velocities:number[]=[];const angles:number[]=[];
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dt=Math.max(1,b.t-a.t),dx=b.x-a.x,dy=b.y-a.y,step=Math.hypot(dx,dy);distance+=step;velocities.push(step/dt*1000);angles.push(Math.atan2(dy,dx));}
 for(let i=1;i<angles.length;i++){let d=Math.abs(angles[i]-angles[i-1]);if(d>Math.PI)d=2*Math.PI-d;if(d>.42)turns++;}
 for(let i=1;i<velocities.length;i++)acceleration+=Math.abs(velocities[i]-velocities[i-1]);
 const first=points[0],last=points[points.length-1],duration=Math.max(1,last.t-first.t),straight=Math.hypot(last.x-first.x,last.y-first.y);
 return{points,distance,duration,speed:distance/duration*1000,verticality:distance?Math.abs(last.y-first.y)/distance:0,horizontal:distance?(last.x-first.x)/distance:0,upward:last.y<first.y,efficiency:distance?straight/distance:0,turns,acceleration:velocities.length>1?acceleration/(velocities.length-1):0};
}
const target=(method:Method)=>method==="HALF_MOON"?{verticality:.68,horizontal:.48,efficiency:.78,turns:0}:method==="MOON"?{verticality:.48,horizontal:.78,efficiency:.91,turns:0}:method==="DIAGONAL"?{verticality:.62,horizontal:.79,efficiency:1,turns:0}:{verticality:1,horizontal:0,efficiency:1,turns:0};
export function DragMotionCapture({method,onProfileChange}:{method:Method;onProfileChange:(profile:TouchProfile|null)=>void}){
 const surface=useRef<HTMLDivElement>(null);const active=useRef<Point[]>([]);const[strokes,setStrokes]=useState<Stroke[]>([]);const[drawing,setDrawing]=useState(false);
 const goal=target(method);const best=useMemo(()=>strokes.length?strokes[strokes.length-1]:null,[strokes]);
 const guide=method==="HALF_MOON"?"M78 146 C120 177 222 171 250 108 C278 44 221 18 79 54":method==="MOON"?"M75 38 C110 145 215 145 250 38":method==="CHEST_LEVEL"?"M160 112 C158 91 162 70 160 48":method==="LEG_LEVEL"?"M160 154 C158 120 162 80 160 30":method==="DIAGONAL"?"M90 145 L230 35":"M160 150 L160 28";
 function emit(next:Stroke[]){setStrokes(next);if(!next.length){onProfileChange(null);return;}
  const mean=(key:keyof Stroke)=>next.reduce((n,s)=>n+Number(s[key]??0),0)/next.length;
  const dist=mean("distance"),duration=mean("duration"),speed=mean("speed"),verticality=mean("verticality"),horizontal=mean("horizontal"),efficiency=mean("efficiency"),turns=mean("turns"),accel=mean("acceleration");
  const cv=(key:"distance"|"duration"|"speed")=>{const m=mean(key);return m?Math.sqrt(next.reduce((n,s)=>n+Math.pow(s[key]-m,2),0)/next.length)/m:1;};
  const consistency=clamp(1-(cv("distance")*.55+cv("duration")*.45),0,1);
  const directionFit=next.reduce((n,s)=>n+(s.upward?1:0),0)/next.length;
  const shapeFit=clamp(1-(Math.abs(verticality-goal.verticality)*.9+Math.abs(horizontal-goal.horizontal)*.65+Math.abs(efficiency-goal.efficiency)*.7+Math.abs(turns-goal.turns)*.06+(1-directionFit)*.35),0,1);
  onProfileChange({averageSpeed:Math.round(clamp(speed,1,20000)),averageDistance:Math.round(clamp(dist,1,5000)),averageDuration:Math.round(clamp(duration,1,10000)),consistency:Number(consistency.toFixed(3)),velocityConsistency:Number(clamp(1-cv("speed"),0,1).toFixed(3)),pathEfficiency:Number((efficiency*.7+shapeFit*.3).toFixed(3)),verticality:Number(verticality.toFixed(3)),acceleration:Math.round(clamp(accel,0,100000)),directionChanges:Math.round(clamp(turns,0,500)),touchResponseVersion:"drag-path-v1",samples:next.length});
 }
 useEffect(()=>{setStrokes([]);onProfileChange(null);},[method,onProfileChange]);
 function down(e:React.PointerEvent<HTMLDivElement>){if(e.button!==0&&e.pointerType==="mouse")return;const rect=e.currentTarget.getBoundingClientRect();active.current=[{x:(e.clientX-rect.left)/rect.width*320,y:(e.clientY-rect.top)/rect.height*178,t:performance.now()}];e.currentTarget.setPointerCapture(e.pointerId);setDrawing(true);}
 function move(e:React.PointerEvent<HTMLDivElement>){if(!drawing||!active.current.length)return;const rect=e.currentTarget.getBoundingClientRect(),last=active.current[active.current.length-1];const point={x:(e.clientX-rect.left)/rect.width*320,y:(e.clientY-rect.top)/rect.height*178,t:performance.now()};if(Math.hypot(point.x-last.x,point.y-last.y)>=2)active.current.push(point);}
 function up(){if(!drawing)return;setDrawing(false);const pts=active.current;active.current=[];if(pts.length<4)return;const sample=analyze(pts);if(sample.duration<80||sample.distance<12)return;emit([...strokes,sample].slice(-5));}
 const clear=()=>emit([]);
 return <div className="mt-5 rounded-2xl border border-orange-400/15 bg-[linear-gradient(145deg,rgba(255,130,20,.055),rgba(255,255,255,.012)_55%,rgba(255,130,20,.025))] p-4 sm:p-5">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[9px] font-bold tracking-[.2em] text-orange-300">LIVE DRAG SIGNATURE</p><h4 className="mt-1 text-sm font-semibold text-white">Trace your real finger movement</h4><p className="mt-1 max-w-xl text-[11px] leading-5 text-white/45">Use the same finger and motion you use on the fire button. Repeat the selected shape {3-strokes.length>0?3-strokes.length:0} more time{3-strokes.length===1?"":"s"} for a steadier profile.</p></div><span className="rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[9px] font-bold tracking-wider text-white/55">{strokes.length}/3 SAMPLES</span></div>
  <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_190px]">
   <div ref={surface} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="relative flex min-h-[178px] touch-none select-none items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#050607] [background-image:linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px)] [background-size:24px_24px]">
    <div className="pointer-events-none absolute inset-x-5 top-1/2 border-t border-dashed border-white/10"/>
    <div className="pointer-events-none absolute left-1/2 top-4 bottom-4 border-l border-dashed border-white/10"/>
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 320 178" preserveAspectRatio="none"><path d={guide} className="drag-guide-path" fill="none" stroke="#ff9a36" strokeWidth="2.4" strokeDasharray="5 6" strokeLinecap="round" opacity=".48"/><circle cx={method==="HALF_MOON"?78:method==="DIAGONAL"?90:method==="MOON"?75:160} cy={method==="HALF_MOON"?146:method==="DIAGONAL"?145:method==="MOON"?38:method==="LEG_LEVEL"?154:150} r="4" fill="#ff9a36" opacity=".9"/><circle cx={method==="HALF_MOON"?79:method==="MOON"?250:method==="DIAGONAL"?230:160} cy={method==="HALF_MOON"?54:method==="MOON"?38:method==="DIAGONAL"?35:method==="CHEST_LEVEL"?48:30} r="3" fill="#ffd09a" opacity=".9"/>{method==="HALF_MOON"?<path d="M92 50 L79 54 L88 43" fill="none" stroke="#ffd09a" strokeWidth="2.4" strokeLinecap="round"/>:method==="MOON"?<path d="M246 42 L250 38 L250 44" fill="none" stroke="#ffd09a" strokeWidth="2.4" strokeLinecap="round"/>:null}<path d={guide} fill="none" stroke="transparent" strokeWidth="12"/></svg>
    <div className="pointer-events-none absolute left-3 top-3 text-[8px] tracking-widest text-white/25">START / TRACE / RELEASE</div>
    {strokes.map((s,i)=><svg key={i} className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 320 178" preserveAspectRatio="none"><polyline points={s.points.map(p=>`${p.x},${p.y}`).join(" ")} fill="none" stroke="#ff922e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity={.28+i*.15}/></svg>)}
    {drawing?<span className="pointer-events-none absolute bottom-3 rounded-full bg-orange-500/15 px-3 py-1 text-[9px] font-bold text-orange-200">KEEP MOVING…</span>:<span className="pointer-events-none rounded-full border border-orange-400/20 bg-orange-500/[.07] px-4 py-2 text-[10px] font-bold tracking-widest text-orange-200">TOUCH & TRACE</span>}
   </div>
   <div className="flex flex-col justify-between gap-3">
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-1"><div className="rounded-xl border border-white/[.07] bg-black/25 p-3"><p className="text-[8px] tracking-widest text-white/35">AVG. TRAVEL</p><b className="mt-1 block text-lg text-white">{strokes.length?Math.round(strokes.reduce((n,s)=>n+s.distance,0)/strokes.length)+" u":"—"}</b></div><div className="rounded-xl border border-white/[.07] bg-black/25 p-3"><p className="text-[8px] tracking-widest text-white/35">AVG. SPEED</p><b className="mt-1 block text-lg text-white">{strokes.length?Math.round(strokes.reduce((n,s)=>n+s.speed,0)/strokes.length)+" u/s":"—"}</b></div></div>
    <div className="rounded-xl border border-white/[.07] bg-black/25 p-3"><p className="text-[8px] tracking-widest text-white/35">MOVEMENT QUALITY</p><b className="mt-1 block text-sm text-orange-200">{strokes.length>=3?"PROFILE CAPTURED":strokes.length?"KEEP GOING":"AWAITING INPUT"}</b><p className="mt-1 text-[9px] leading-4 text-white/35">Use light, steady contact. Pressing harder does not replace a controlled swipe; distance and speed are the measurable signals.</p></div>
    <button type="button" onClick={clear} disabled={!strokes.length} className="rounded-lg border border-white/10 px-3 py-2 text-[9px] font-bold tracking-widest text-white/45 transition hover:border-orange-400/30 hover:text-orange-200 disabled:opacity-30">RESET SAMPLES</button>
   </div>
  </div>
  {best&&<p className="mt-3 text-[9px] text-white/35">Latest trace: {Math.round(best.duration)} ms · {best.turns} direction changes · {Math.round(best.verticality*100)}% vertical travel. {strokes.length>=3?"Your measured movement will be used as a tuning signal.":"Capture at least three repeats."}</p>}
 </div>;
}
