import { applyRefreshControlCurve, type Sensitivity, type TouchProfile } from "./engine-v3";

export type FreeFireCalibrationContext = {
  refreshHz: number | null;
  ramGb: number | null;
  touchSamplingHz: number | null;
  drs: number;
  axManagerPluginsInstalled: boolean;
  dragProfile: TouchProfile | null;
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

function dragFactor(p:TouchProfile|null){
  if(!p) return 1;
  const consistency = clamp(p.consistency,0,1);
  const efficiency = clamp(p.pathEfficiency ?? consistency,0,1);
  const vertical = clamp(p.verticality ?? .5,0,1);
  const touch = clamp(p.touchResponseScore ?? 50,0,100);

  // The browser test measures the player's motor pattern, not Free Fire's sensitivity scale.
  // A slow/low-response profile therefore raises the baseline modestly; it never maps pixels to 0-200.
  const behavior = (1-consistency)*.035 + (1-efficiency)*.025 + (1-vertical)*.015;
  const touchCorrection = clamp((55-touch)/1000,0,.055);
  return clamp(1 + behavior + touchCorrection,1,1.09);
}

export function applyFreeFireIntelligence(base:Sensitivity,c:FreeFireCalibrationContext){
  const factor = clamp(hardwareFactor(c)*refreshFactor(c.refreshHz)*dragFactor(c.dragProfile)*(c.axManagerPluginsInstalled ? 1.01 : 1),.96,1.28);
  const out:Sensitivity={
    general:slider(base.general*factor),
    red_dot:slider(base.red_dot*factor),
    scope_2x:slider(base.scope_2x*factor),
    scope_4x:slider(base.scope_4x*factor),
    sniper:slider(base.sniper*clamp(factor,.98,1.16)),
    free_look:slider(base.free_look*clamp(factor,.98,1.14)),
  };

  // Preserve a controlled Free Fire curve after the intelligent lift.
  out.red_dot=Math.min(out.red_dot,out.general-2);
  out.scope_2x=Math.min(out.scope_2x,out.red_dot-2);
  out.scope_4x=Math.min(out.scope_4x,out.scope_2x-2);
  if(out.scope_4x<1){
    out.scope_4x=1;
    out.scope_2x=Math.max(out.scope_2x,3);
    out.red_dot=Math.max(out.red_dot,out.scope_2x+2);
    out.general=Math.max(out.general,out.red_dot+2);
  }
  // Re-apply the canonical refresh band after Free Fire intelligence so hardware/drag
  // multipliers can tune the curve without lowering General below the refresh target.
  return applyRefreshControlCurve(out,c.refreshHz);
}

export function freeFireIntelligenceReason(c:FreeFireCalibrationContext){
  const refresh = c.refreshHz==null ? "unknown" : String(c.refreshHz);
  const plugin = c.axManagerPluginsInstalled ? "AX Manager plugin context enabled" : "AX Manager plugin context disabled";
  return [
    `Free Fire model: hardware/input response is weighted above refresh rate; refresh is a controlled secondary signal (${refresh} Hz).`,
    `Device response: ${c.drs}/100; RAM: ${c.ramGb??"unknown"} GB; touch sampling: ${c.touchSamplingHz??"unknown"} Hz.`,
    `Drag Test is treated as a motor/interaction profile, not a direct pixel-to-sensitivity conversion.`,
    `${plugin}; plugin knowledge includes touch/input-latency, refresh pacing and performance concepts from the uploaded AX Manager-compatible sources.`,
  ];
}
