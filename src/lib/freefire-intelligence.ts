import { applyRefreshControlCurve, type Sensitivity, type TouchProfile } from "./engine-v3";

export type FreeFireCalibrationContext = {
  refreshHz: number | null;
  ramGb: number | null;
  touchSamplingHz: number | null;
  drs: number;
  axManagerPluginsInstalled: boolean;
  dragProfile: TouchProfile | null;
  dragMethod: "HALF_MOON"|"MOON"|"CHEST_LEVEL"|"LEG_LEVEL"|"DIAGONAL"|"STRAIGHT";
};

const clamp = (n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const slider = (n:number)=>Math.round(clamp(n,1,200));

function refreshFactor(hz:number|null){
  if(hz==null) return 1;
  if(hz<=60) return 1.07;
  if(hz<=75) return 1.05;
  if(hz<=90) return 1.02;
  if(hz<=120) return 1.00;
  if(hz<=144) return .99;
  return .98;
}

function hardwareFactor(c:FreeFireCalibrationContext){
  // Free Fire sensitivity is not a direct Hz control. Device response is the primary signal.
  const lowResponse = clamp((58-c.drs)/58,0,1);
  const lowRam = c.ramGb!=null ? clamp((4-c.ramGb)/4,0,1) : 0;
  const lowTouch = c.touchSamplingHz!=null ? clamp((180-c.touchSamplingHz)/180,0,1) : 0;
  const highTouch = c.touchSamplingHz!=null ? clamp((c.touchSamplingHz-300)/300,0,1) : 0;
  return clamp(1 + lowResponse*.16 + lowRam*.045 + lowTouch*.055 - highTouch*.025, .96, 1.24);
}

function dragFactor(c:FreeFireCalibrationContext){
  const p=c.dragProfile;
  if(!p||p.samples<3) return 1;
  const repeatability=clamp(p.consistency*.65+(p.velocityConsistency??p.consistency)*.35,0,1);
  if(repeatability<.58) return 1;
  // Finger travel distance is the measurable control signal: longer strokes need
  // slightly less camera gain; shorter strokes need slightly more. Never infer pressure.
  const targetDistance=c.dragMethod==="HALF_MOON"?233:
    c.dragMethod==="MOON"?225:
    c.dragMethod==="LEG_LEVEL"?124:
    c.dragMethod==="CHEST_LEVEL"?64:
    c.dragMethod==="DIAGONAL"?178:122;
  const measured=clamp(p.averageDistance,20,500);
  const distanceFactor=clamp(1+((targetDistance-measured)/targetDistance)*.035,.97,1.03);
  // Curved methods are evaluated against their own expected geometry by the capture
  // surface. A weak shape match disables distance tuning rather than adding gain.
  const shapeQuality=clamp(p.pathEfficiency??.5,0,1);
  const shapeGate=shapeQuality>=.62?repeatability:0;
  return clamp(1+(distanceFactor-1)*shapeGate,.97,1.03);
}

export function applyFreeFireIntelligence(base:Sensitivity,c:FreeFireCalibrationContext){
  const factor = clamp(hardwareFactor(c)*refreshFactor(c.refreshHz)*(c.axManagerPluginsInstalled ? 1.01 : 1),.96,1.28);
  const hardwareAdjusted:Sensitivity={
    general:slider(base.general*factor),
    red_dot:slider(base.red_dot*factor),
    scope_2x:slider(base.scope_2x*factor),
    scope_4x:slider(base.scope_4x*factor),
    sniper:slider(base.sniper*clamp(factor,.98,1.16)),
    free_look:slider(base.free_look*clamp(factor,.98,1.14)),
  };

  // Lock the hardware/refresh baseline first, then apply a small measured-motion
  // correction to the two controls most relevant to hip-fire and Red Dot drags.
  const refreshed=applyRefreshControlCurve(hardwareAdjusted,c.refreshHz);
  const dragCorrection=Math.round((dragFactor(c)-1)*100);
  const tuned:Sensitivity={
    general:slider(refreshed.general+dragCorrection),
    red_dot:slider(refreshed.red_dot+dragCorrection),
    scope_2x:refreshed.scope_2x,
    scope_4x:refreshed.scope_4x,
    sniper:refreshed.sniper,
    free_look:refreshed.free_look,
  };
  tuned.red_dot=Math.min(tuned.red_dot,tuned.general-2);
  tuned.scope_2x=Math.min(tuned.scope_2x,tuned.red_dot-2);
  tuned.scope_4x=Math.min(tuned.scope_4x,tuned.scope_2x-2);
  if(tuned.scope_4x<1){
    tuned.scope_4x=1;
    tuned.scope_2x=Math.max(tuned.scope_2x,3);
    tuned.red_dot=Math.max(tuned.red_dot,tuned.scope_2x+2);
    tuned.general=Math.max(tuned.general,tuned.red_dot+2);
  }
  return tuned;
}

export function freeFireIntelligenceReason(c:FreeFireCalibrationContext){
  const refresh = c.refreshHz==null ? "unknown" : String(c.refreshHz);
  const plugin = c.axManagerPluginsInstalled ? "AX Manager plugin context enabled" : "AX Manager plugin context disabled";
  return [
    `Free Fire model: hardware/input response is weighted above refresh rate; refresh is a controlled secondary signal (${refresh} Hz).`,
    `Device response: ${c.drs}/100; RAM: ${c.ramGb??"unknown"} GB; touch sampling: ${c.touchSamplingHz??"unknown"} Hz.`,
    ...(c.dragProfile&&c.dragProfile.samples>=3?[`Measured drag trace: ${Math.round(c.dragProfile.averageDistance)} normalized units average travel, ${Math.round(c.dragProfile.averageSpeed)} units/s, ${Math.round(c.dragProfile.averageDuration)} ms, ${Math.round(c.dragProfile.consistency*100)}% repeatability; bounded distance compensation applied only when path shape and speed repeatability are consistent.`]:["No repeatable drag trace supplied; the engine uses the device baseline without guessing finger force."]),
    `Selected drag method: ${c.dragMethod.replace(/_/g," ").toLowerCase()}; the selected trajectory is compared with a method-specific movement profile. No fixed sensitivity bonus is added.`,
    `${plugin}; plugin knowledge includes touch/input-latency, refresh pacing and performance concepts from the uploaded AX Manager-compatible sources.`,
  ];
}
