import { describe, expect, it } from "vitest";
import { applyFreeFireIntelligence, type FreeFireCalibrationContext } from "./freefire-intelligence";
import type { Sensitivity } from "./engine-v3";

const base:Sensitivity={general:180,red_dot:170,scope_2x:150,scope_4x:130,sniper:90,free_look:120};
const context:FreeFireCalibrationContext={refreshHz:120,ramGb:8,touchSamplingHz:240,drs:70,axManagerPluginsInstalled:false,dragProfile:null,dragMethod:"STRAIGHT"};

describe("Free Fire drag-method intelligence",()=>{
  it("does not add a fixed method bonus without a measured drag trace",()=>{
    const straight=applyFreeFireIntelligence(base,context);
    const halfMoon=applyFreeFireIntelligence(base,{...context,dragMethod:"HALF_MOON"});
    expect(straight.general).toBe(181);
    expect(halfMoon.general).toBe(straight.general);
    expect(halfMoon.red_dot).toBe(straight.red_dot);
  });
  it("does not invent a diagonal Red Dot nudge without a measured drag trace",()=>{
    const straight=applyFreeFireIntelligence(base,context);
    const diagonal=applyFreeFireIntelligence(base,{...context,dragMethod:"DIAGONAL"});
    expect(diagonal.general).toBe(straight.general);
    expect(diagonal.red_dot).toBe(straight.red_dot);
  });
  it("does not invent a sensitivity increase for chest/leg starting height",()=>{
    const straight=applyFreeFireIntelligence(base,context);
    const chest=applyFreeFireIntelligence(base,{...context,dragMethod:"CHEST_LEVEL"});
    const leg=applyFreeFireIntelligence(base,{...context,dragMethod:"LEG_LEVEL"});
    expect(chest).toEqual(straight);
    expect(leg).toEqual(straight);
  });
  it("keeps every generated slider within Free Fire's 1–200 range",()=>{
    for(const method of ["HALF_MOON","MOON","CHEST_LEVEL","LEG_LEVEL","DIAGONAL","STRAIGHT"] as const){
      const result=applyFreeFireIntelligence(base,{...context,dragMethod:method});
      expect(Object.values(result).every(v=>Number.isInteger(v)&&v>=1&&v<=200)).toBe(true);
    }
  });
});
