import type { DeviceProfile } from "./engine-v3";
import { normalizeDeviceKey, splitBrandModel } from "./dragx.server";

function modelCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  const m = v.match(/\b(?:CPH\d{4}|SM-[A-Z0-9-]+|RMX\d{3,5})\b/i);
  return (m?.[0] ?? (/^(?:CPH\d{4}|SM-[A-Z0-9-]+|RMX\d{3,5})$/i.test(v) ? v : null))?.toUpperCase() ?? null;
}

function first(o: Record<string, unknown>, keys: string[]) {
  for (const k of keys) {
    const v = o[k];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
  }
  return null;
}

function firstModelCode(r: Record<string, unknown>) {
  for (const k of ["model_code", "model_number", "device_code", "sku", "model"]) { const code = modelCode(r[k]); if (code) return code; }
  const numbers=r.model_numbers;const parts=typeof numbers==="string"?numbers.split(/[,;|]/):Array.isArray(numbers)?numbers:[];
  for(const part of parts){const code=modelCode(part);if(code)return code;}return null;
}

function num(v: unknown) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const m = v.match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : null;
  }
  return null;
}

function candidates(value: unknown, depth = 0): Record<string, unknown>[] {
  if(depth>8||value==null||typeof value!=="object")return[];
  if(Array.isArray(value))return value.flatMap(v=>candidates(v,depth+1));
  const r=value as Record<string,unknown>,keys=Object.keys(r).map(k=>k.toLowerCase());
  const device=keys.some(k=>["name","full_name","model","device_name","brand","manufacturer","manufacturer_name","hardware","model_code","model_number","model_numbers","device_code","sku"].includes(k));
  return[...(device?[r]:[]),...Object.values(r).flatMap(v=>candidates(v,depth+1))];
}

function choose(payload: unknown, query: string) {
 const rows=candidates(payload);if(!rows.length)return(payload??{}) as Record<string,unknown>;
 const terms=normalizeDeviceKey(query).split(" ").filter(Boolean);
 const score=(r:Record<string,unknown>)=>{const id=normalizeDeviceKey([r.name,r.full_name,r.model,r.device_name,r.model_code,r.model_number,r.model_numbers,r.device_code,r.manufacturer_name,r.brand_name,r.brand].filter(v=>typeof v==="string"||typeof v==="number").join(" "));const certainty=typeof r.match_certainty==="string"?Number.parseFloat(r.match_certainty.replace("%","")):typeof r.match_certainty==="number"?r.match_certainty:0;const type=String(r.match_type??"").toLowerCase();const boost=type==="exact_model"?20:type==="partial_model"?10:type==="name"?5:0;return certainty+boost+terms.reduce((n,t)=>n+(id.split(" ").includes(t)?4:id.includes(t)?1:0),0);};
 return rows.reduce((a,b)=>score(b)>score(a)?b:a);
}

function hardwareParts(h: string | null) {
  if (!h) return { ram: null, chipset: null };
  const ramMatch = h.match(/(\d+(?:\.\d+)?)\s*GB\s*RAM/i);
  const chip = h.match(/(?:Apple\s+)?(?:A\d+\s*(?:Pro|Max|Ultra)?|Snapdragon\s+[\w-]+|Dimensity\s+[\w-]+|Helio\s+[\w-]+|Exynos\s+[\w-]+|Tensor\s+[\w-]+|Unisoc\s+[\w-]+)/i);
  return { ram: ramMatch ? Number(ramMatch[1]) : null, chipset: chip?.[0] ?? null };
}

export function normalizeMobileApiPayload(payload: unknown, query: string): DeviceProfile {
  const r = choose(payload, query);
  const queryKey = normalizeDeviceKey(query);
  const { brand, model } = splitBrandModel(queryKey);
  const exactCode = firstModelCode(r);
  const marketingName = first(r, ["marketing_name", "marketing_model", "name", "device_name"]);
  const manufacturer = first(r, ["manufacturer_name", "brand_name", "manufacturer"]);
  const nested = r.brand && typeof r.brand === "object" ? first(r.brand as Record<string, unknown>, ["name"]) : null;
  const hw = hardwareParts(first(r, ["hardware"]));
  const memory = r.memory && typeof r.memory === "object" ? r.memory as Record<string, unknown> : {};
  const display = r.display && typeof r.display === "object" ? r.display as Record<string, unknown> : {};
  let ram = num(first(r, ["physical_ram_gb", "ram_gb", "ram", "total_ram_gb", "installed_ram"]))
    ?? num(first(memory, ["physical_ram_gb", "ram_gb", "total_ram_gb", "installed_ram", "total"]))
    ?? hw.ram;
  if (ram !== null && ram > 64) ram = Math.round(ram / 1024);
  const resolution = first(r, ["current_resolution", "screen_resolution", "display_resolution", "resolution"])
    ?? first(display, ["current_resolution", "screen_resolution", "display_resolution", "resolution", "width_height"]);
  const nativeResolution = first(r, ["native_resolution", "native_screen_resolution", "factory_resolution", "baseline_resolution"])
    ?? first(display, ["native_resolution", "native_screen_resolution", "factory_resolution", "baseline_resolution"]);
  const displaySizeInches = num(first(r, ["screen_size", "screen_size_inches", "display_size", "display_size_inches", "diagonal_inches", "screen_diagonal"]))
    ?? num(first(display, ["screen_size_inches", "display_size_inches", "diagonal_inches", "screen_diagonal"]));
  const refresh = num(first(r, ["refresh_rate", "refresh_hz", "screen_refresh_rate"]))
    ?? num(first(display, ["refresh_rate", "refresh_hz", "screen_refresh_rate"]));
  const touch = num(first(r, ["touch_sampling_rate", "touch_sampling_hz", "sampling_rate"]))
    ?? num(first(display, ["touch_sampling_rate", "touch_sampling_hz", "sampling_rate"]));
  const year = num(first(r, ["release_year", "year", "release_date", "announced"]));
  return {
    brand: manufacturer ?? nested ?? brand,
    model: marketingName ?? model,
    model_code: exactCode,
    marketing_name: marketingName,
    ram_gb: ram,
    native_resolution: nativeResolution ?? resolution,
    chipset: hw.chipset ?? first(r, ["chipset", "soc", "platform"]),
    cpu: first(r, ["cpu", "processor"]),
    gpu: first(r, ["gpu", "graphics"]),
    resolution,
    refresh_hz: refresh && refresh >= 30 && refresh <= 240 ? Math.round(refresh) : null,
    os: first(r, ["os", "operating_system"]),
    touch_sampling_hz: touch && touch >= 60 && touch <= 1000 ? Math.round(touch) : null,
    year: year && year > 2000 && year < 2100 ? Math.round(year) : null,
    display_size_inches: displaySizeInches && displaySizeInches >= 3 && displaySizeInches <= 12 ? displaySizeInches : null,
  };
}

export function normalizeMobileApiCandidates(payload: unknown, query: string): DeviceProfile[] {
 const rows=candidates(payload);if(!rows.length)return[normalizeMobileApiPayload(payload,query)];
 const terms=normalizeDeviceKey(query).split(" ").filter(Boolean);
 const score=(r:Record<string,unknown>)=>{const id=normalizeDeviceKey([r.name,r.full_name,r.model,r.device_name,r.model_code,r.model_number,r.model_numbers,r.device_code,r.manufacturer_name,r.brand_name,r.brand,r.hardware].filter(v=>typeof v==="string"||typeof v==="number").join(" "));const certainty=typeof r.match_certainty==="string"?Number.parseFloat(r.match_certainty.replace("%","")):typeof r.match_certainty==="number"?r.match_certainty:0;const type=String(r.match_type??"").toLowerCase();const boost=type==="exact_model"?20:type==="partial_model"?10:type==="name"?5:0;return certainty+boost+terms.reduce((n,t)=>n+(id.split(" ").includes(t)?4:id.includes(t)?1:0),0);};
 const seen=new Set<string>();
 return rows.sort((a,b)=>score(b)-score(a)).map(r=>normalizeMobileApiPayload(r,query)).filter(p=>{const key=normalizeDeviceKey([p.brand??"",p.marketing_name??p.model??"",p.model_code??""].join(" "));if(seen.has(key))return false;seen.add(key);return Boolean(p.model||p.marketing_name||p.model_code);}).slice(0,20);
}
