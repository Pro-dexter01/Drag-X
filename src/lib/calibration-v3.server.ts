import { getAdminClient, normalizeDeviceKey, callMobileApi, normalizeApiPayload } from "./dragx.server";
import { calibrate, type DeviceProfile, type Sensitivity, type DataSource } from "./engine-v3";

const EMPTY: DeviceProfile = { brand:null, model:null, ram_gb:null, chipset:null, cpu:null, gpu:null, resolution:null, refresh_hz:null, os:null, touch_sampling_hz:null, year:null };
function matchScore(candidate:string, query:string) { const a=normalizeDeviceKey(candidate).split(" "); const q=normalizeDeviceKey(query).split(" "); return q.reduce((n,t)=>n+(a.includes(t)?4:a.some(x=>x.startsWith(t)||t.startsWith(x))?2:0),0); }

export async function registerPublicUsername(username:string) {
  const value=username.trim().replace(/\s+/g," ");
  if (!/^[A-Za-z0-9_ .-]{3,24}$/.test(value)) throw new Error("Username must be 3–24 characters and use letters, numbers, spaces, dots, dashes or underscores.");
  const db=await getAdminClient();
  const {data,error}=await db.from("public_users").upsert({username:value,last_seen_at:new Date().toISOString()},{onConflict:"username"}).select("id,username").single();
  if(error) throw new Error("Could not create your username.");
  return data;
}

export async function resolveDeviceV3(raw:string) {
  const db=await getAdminClient(); const key=normalizeDeviceKey(raw);
  const exact=await db.from("devices").select("id,normalized_key,brand,model,specs,source,fetched_at").eq("normalized_key",key).maybeSingle();
  if(exact.data) return {key,deviceId:exact.data.id as string,source:exact.data.source as DataSource,profile:{...EMPTY,...normalizeApiPayload(exact.data.specs??{},key)},apiError:null as string|null};
  const terms=key.split(" ").filter(Boolean).slice(0,3); let candidates:any[]=[];
  if(terms.length){const {data}=await db.from("devices").select("id,normalized_key,brand,model,specs,source").or(terms.map(t=>`normalized_key.ilike.%${t}%`).join(",")).limit(80);candidates=data??[];}
  const best=candidates.sort((a,b)=>matchScore(`${b.brand??""} ${b.model??""} ${b.normalized_key}`,key)-matchScore(`${a.brand??""} ${a.model??""} ${a.normalized_key}`,key))[0];
  if(best&&matchScore(`${best.brand??""} ${best.model??""} ${best.normalized_key}`,key)>=Math.max(4,terms.length*2)) return {key,deviceId:best.id as string,source:best.source as DataSource,profile:{...EMPTY,...normalizeApiPayload(best.specs??{},key)},apiError:null as string|null};
  const api=await callMobileApi(raw);
  if(api.ok&&api.body){const profile=normalizeApiPayload(api.body,key);const has=Boolean(profile.chipset||profile.cpu||profile.ram_gb||profile.refresh_hz||profile.gpu||profile.resolution);if(has){const up=await db.from("devices").upsert({normalized_key:key,brand:profile.brand,model:profile.model,specs:profile,source:"API",fetched_at:new Date().toISOString()},{onConflict:"normalized_key"}).select("id").maybeSingle();return {key,deviceId:(up.data?.id as string)??null,source:"API" as const,profile,apiError:null as string|null};}}
  return {key,deviceId:null,source:"ESTIMATED" as const,profile:{...EMPTY},apiError:api.error??"No verified device data was found."};
}

export async function runCalibrationV3(input:{device:string;platform:"ANDROID"|"IPHONE";ramGb:number|null;refreshHz:number|null;accessKey:string;username:string}) {
  const db=await getAdminClient(); const {validateAccessKey,accessKeyMessage,rateLimit}=await import("./dragx.server");
  const access=await validateAccessKey(input.accessKey,false); if(!access.ok) throw new Error(accessKeyMessage(access.reason));
  await rateLimit("calibration-v3",access.key.id,30,300); await registerPublicUsername(input.username);
  const resolved=await resolveDeviceV3(input.device); const {data:app}=await db.from("app_settings").select("engine_version").eq("id",true).maybeSingle();
  const {data:patterns}=await db.from("device_patterns").select("sensitivity,samples").eq("normalized_key",resolved.key).order("samples",{ascending:false}).limit(10);
  const usable=(patterns??[]).filter((p:any)=>Number(p.samples)>=3); let learned:Sensitivity|null=null;
  if(usable.length){const total=usable.reduce((n:any,p:any)=>n+Number(p.samples),0);const keys=["general","red_dot","scope_2x","scope_4x","sniper","free_look"];learned=Object.fromEntries(keys.map(k=>[k,Math.round(usable.reduce((n:any,p:any)=>n+Number(p.sensitivity?.[k]??0)*Number(p.samples),0)/total)])) as Sensitivity;}
  const result=calibrate({deviceLabel:input.device,profileData:resolved.profile,platform:input.platform,ramGb:input.ramGb,refreshHz:input.refreshHz,learnedPattern:learned,dataSource:resolved.source,engineVersion:(app?.engine_version as string)||undefined});
  if(resolved.apiError) result.reasons.push(resolved.apiError);
  const {data:row,error}=await db.from("calibrations").insert({user_id:null,username:input.username.trim(),access_key_id:access.key.id,device_query:input.device,normalized_key:resolved.key,device_id:resolved.deviceId,play_style:"BALANCED",profile:"RANK",performance_class:result.performance_class,confidence:result.confidence,confidence_score:result.confidence_score,data_source:result.data_source,engine_version:result.engine_version,drs:result.drs,result:result as any}).select("id").single();
  if(error) throw new Error("Could not save calibration result.");
  if(resolved.deviceId){const {data:d}=await db.from("devices").select("calibration_count").eq("id",resolved.deviceId).maybeSingle();await db.from("devices").update({calibration_count:Number(d?.calibration_count??0)+1}).eq("id",resolved.deviceId);}
  return {calibrationId:(row?.id as string)??null,result,expiresAt:access.expiresAt};
}
