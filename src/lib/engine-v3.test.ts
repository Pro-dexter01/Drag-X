import { describe, expect, it } from "vitest";
import { calibrate, deviceResponseScore, type DeviceProfile } from "./engine-v3";

const base: DeviceProfile={brand:"Test",model:"Test Phone",ram_gb:4,chipset:"Snapdragon 685",cpu:null,gpu:"Adreno 610",resolution:"720x1570",refresh_hz:120,os:"Android 16",touch_sampling_hz:240,year:2025};

describe("DRAG X V3",()=>{
 it("is deterministic",()=>{const a=calibrate({deviceLabel:"Test Phone",profileData:base,platform:"ANDROID",ramGb:4,refreshHz:120});const b=calibrate({deviceLabel:"Test Phone",profileData:base,platform:"ANDROID",ramGb:4,refreshHz:120});expect(a).toEqual(b);});
 it("returns six bounded sensitivity values",()=>{const r=calibrate({deviceLabel:"Test Phone",profileData:base,platform:"ANDROID",ramGb:4,refreshHz:120});expect(Object.keys(r.sensitivity)).toHaveLength(6);for(const v of Object.values(r.sensitivity)){expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(200);}});
 it("uses user RAM and refresh overrides",()=>{const a=deviceResponseScore(base,4,60);const b=deviceResponseScore(base,12,120);expect(b.drs).toBeGreaterThan(a.drs);});
});
