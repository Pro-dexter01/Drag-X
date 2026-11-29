import { getAdminClient, normalizeDeviceKey, callMobileApi } from "./dragx.server";
import { normalizeMobileApiPayload } from "./mobileapi-normalizer";
import { hashBridgeToken, type NormalizedDeviceBridge } from "./device-bridge";
import { deriveGfxKnowledge } from "./gfx-overdrive-model";
import { calibrate, type DeviceProfile, type Sensitivity, type DataSource, type SimilarPattern, type TouchProfile } from "./engine-v3";
import { applyFreeFireIntelligence, freeFireIntelligenceReason } from "./freefire-intelligence";

const EMPTY:DeviceProfile={brand:null,model:null,ram_gb:null,chipset:null,cpu:null,gpu:null,resolution:null,native_resolution:null,refresh_hz:null,os:null,touch_sampling_hz:null,year:null};
function matchScore(candidate:string,query:string){const a=normalizeDeviceKey(candidate).split(" ");const q=normalizeDeviceKey(query).split(" ");return q.reduce((n,t)=>n+(a.includes(t)?4:a.some(x=>x.startsWith(t)||t.startsWith(x))?2:0),0);}
function deviceDisplayLabel(profile:DeviceProfile|null, fallback:string){
 const brand=(profile?.brand??"").trim();
 const code=(profile?.model_code??"").trim().toUpperCase();
 const marketing=(profile?.marketing_name??"").trim();
 const model=(profile?.model??"").trim();
 const isCode=(v:string)=>/^(?:CPH\d{4}|SM-[A-Z0-9-]+|RMX\d{3,5})$/i.test(v);
 const base=marketing || (!isCode(model)?model:"");
 const named=base ? (brand && !base.toLowerCase().startsWith(brand.toLowerCase()) ? brand+" "+base : base) : (brand||model);
 return code ? (named ? `${named} (${code})` : `(${code})`) : (named || fallback);
}

export async function registerPublicUsername(username:string){const value=username.trim().replace(/\s+/g," ");if(!/^[A-Za-z0-9_ .-]{3,24}$/.test(value))throw new Error("Username must be 3–24 characters and use letters, numbers, spaces, dots, dashes or underscores.");const db=await getAdminClient();const{data,error}=await db.from("public_users").upsert({username:value,last_seen_at:new Date().toISOString()},{onConflict:"username"}).select("id,username").single();if(error)throw new Error("Could not create your username.");return data;}

export async function resolveDeviceV3(raw:string){
 const db=await getAdminClient(); const key=normalizeDeviceKey(raw);
 const api=await callMobileApi(raw);
 if(api.ok&&api.body){
  const profile=normalizeMobileApiPayload(api.body,key);
  const has=Boolean(profile.model||profile.chipset||profile.cpu||profile.gpu||profile.ram_gb||profile.refresh_hz||profile.resolution||profile.native_resolution||profile.touch_sampling_hz||profile.display_size_inches);
  if(has){
   const up=await db.from("devices").upsert({normalized_key:key,brand:profile.brand,model:profile.model,specs:profile,source:"API",fetched_at:new Date().toISOString()},{onConflict:"normalized_key"}).select("id").maybeSingle();
   return{key,deviceId:(up.data?.id as string)??null,source:"API" as const,profile,apiError:null as string|null};
  }
 }
 const exact=await db.from("devices").select("id,normalized_key,brand,model,specs,source,fetched_at").eq("normalized_key",key).maybeSingle();
 if(exact.data)return{key,deviceId:exact.data.id as string,source:exact.data.source as DataSource,profile:{...EMPTY,...normalizeMobileApiPayload(exact.data.specs??{},key)},apiError:api.error??null as string|null};
 const terms=key.split(" ").filter(Boolean).slice(0,3); let candidates:any[]=[];
 if(terms.length){const{data}=await db.from("devices").select("id,normalized_key,brand,model,specs,source").or(terms.map(t=>`normalized_key.ilike.%${t}%`).join(",")).limit(80);candidates=data??[];}
 const best=candidates.sort((a,b)=>matchScore((b.brand??"")+" "+(b.model??"")+" "+(b.normalized_key??""),key)-matchScore((a.brand??"")+" "+(a.model??"")+" "+(a.normalized_key??""),key))[0];
 if(best&&matchScore((best.brand??"")+" "+(best.model??"")+" "+(best.normalized_key??""),key)>=Math.max(4,terms.length*2))return{key,deviceId:best.id as string,source:best.source as DataSource,profile:{...EMPTY,...normalizeMobileApiPayload(best.specs??{},key)},apiError:api.error??null as string|null};
 return{key,deviceId:null,source:"ESTIMATED" as const,profile:{...EMPTY},apiError:api.error??"No verified device data was found."};
}

async function consumeBridge(db:any, token:string, owner:{accessKeyId:string;sessionToken:string}|{userId:string}):Promise<NormalizedDeviceBridge|null>{
  const hash=await hashBridgeToken(token);
  let query=db.from("device_bridge_sessions")
    .select("id,status,expires_at,raw_profile,normalized_profile")
    .eq("bridge_token_hash",hash);
  query="userId" in owner
    ? query.eq("owner_user_id",owner.userId)
    : query.eq("access_key_id",owner.accessKeyId).eq("session_token_hash",await hashBridgeToken(owner.sessionToken));
  const {data:row}=await query.maybeSingle();
  if(!row) throw new Error("Device bridge session is invalid.");
  if(row.status!=="RECEIVED") throw new Error(row.status==="EXPIRED"?"Device bridge session expired.":"Connect the Mirakuru app and wait for device data.");
  if(new Date(row.expires_at).getTime()<=Date.now()){await db.from("device_bridge_sessions").update({status:"EXPIRED"}).eq("id",row.id);throw new Error("Device bridge session expired.");}
  return row.normalized_profile as NormalizedDeviceBridge;
}

export async function runCalibrationV3(input:{device:string;platform:"ANDROID"|"IPHONE";ramGb:number|null;refreshHz:number|null;smallestWidth:number|null;dpi:number|null;nativeResolutionWidth:number|null;nativeResolutionHeight:number|null;resolutionWidth:number|null;resolutionHeight:number|null;fpsMode:"NORMAL"|"ENHANCED"|"HIGH"|null;aimPrecision:"DEFAULT"|"PRECISE ON SCOPE"|"FULL CONTROL"|null;dragProfile:TouchProfile|null;dragMethod:"HALF_MOON"|"MOON"|"CHEST_LEVEL"|"LEG_LEVEL"|"DIAGONAL"|"STRAIGHT";axManagerPluginsInstalled:boolean;accessKey:string;sessionToken:string;bridgeToken:string|null;username:string;ownerUserId?:string|null}){
 const db=await getAdminClient();
 const nowIso = new Date().toISOString();
 const { data: premiumEntitlement, error: premiumLookupError } = input.ownerUserId
   ? await db.from("entitlements").select("expires_at").eq("user_id", input.ownerUserId).eq("status", "ACTIVE").gt("expires_at", nowIso).order("expires_at", { ascending: false }).limit(1).maybeSingle()
   : { data: null, error: null };
 if (premiumLookupError) throw new Error("Could not verify Premium access. Please try again.");
 const hasPremium = Boolean(premiumEntitlement);
 const {data:accessRow,error:accessError}=input.accessKey
   ? await db.from("access_keys").select("id,plan,status,max_uses,uses,expires_at").eq("code",input.accessKey).maybeSingle()
   : {data:null,error:null};
 const {data:accessSession}=accessRow?await db.from("access_key_sessions").select("id").eq("access_key_id",accessRow.id).eq("session_token",input.sessionToken).maybeSingle():{data:null};
 const hasValidKey = Boolean(accessRow && accessSession && accessRow.status==="ACTIVE" && Number(accessRow.uses)<=Number(accessRow.max_uses) && (!accessRow.expires_at || new Date(accessRow.expires_at).getTime()>Date.now()));
 let usedFreeTrial = false;

 let bridge:NormalizedDeviceBridge|null=null;
 const bridgeOwner=accessRow&&accessSession?{accessKeyId:accessRow.id as string,sessionToken:input.sessionToken}:input.ownerUserId?{userId:input.ownerUserId}:null;
 if(input.bridgeToken && bridgeOwner){try{bridge=await consumeBridge(db,input.bridgeToken,bridgeOwner);}catch{bridge=null;}}

 if (input.username.trim().length >= 3) await registerPublicUsername(input.username);
 const resolved=await resolveDeviceV3(input.device);
 const{data:app}=await db.from("app_settings").select("engine_version").eq("id",true).maybeSingle();
 const{data:exactPattern}=await db.from("device_patterns").select("sensitivity,samples,drs").eq("normalized_key",resolved.key).order("samples",{ascending:false}).limit(1).maybeSingle();
 const learnedPattern=exactPattern&&Number(exactPattern.samples)>=3?(exactPattern.sensitivity as Sensitivity):null;
 const{data:patternRows}=await db.from("device_patterns").select("normalized_key,sensitivity,samples,drs").gte("samples",1).order("samples",{ascending:false}).limit(150);
 const keys=[...new Set((patternRows??[]).map((x:any)=>x.normalized_key).filter(Boolean))];const deviceMap=new Map<string,any>();if(keys.length){const{data:devices}=await db.from("devices").select("normalized_key,brand,model,specs").in("normalized_key",keys.slice(0,150));for(const d of devices??[])deviceMap.set(d.normalized_key,d);}
 const similarPatterns:SimilarPattern[]=(patternRows??[]).map((row:any)=>{const d=deviceMap.get(row.normalized_key);return{sensitivity:row.sensitivity as Sensitivity,samples:Number(row.samples??1),drs:row.drs==null?null:Number(row.drs),profile:d?{...EMPTY,...normalizeMobileApiPayload(d.specs??{},row.normalized_key)}:null,label:d?.brand&&d?.model?`${d.brand} ${d.model}`:row.normalized_key};});
 const isAndroid=input.platform==="ANDROID";
 const bp=bridge?.profile??null;
 const effectiveRam=isAndroid?(bp?.ram_gb??input.ramGb):input.ramGb;
 const effectiveRefresh=isAndroid?(bp?.refresh_hz??input.refreshHz):input.refreshHz;
 const effectiveResolution=isAndroid?(bp?.resolution??null):null;
 const resolutionMatch=effectiveResolution?.match(/(\d{3,5})[×x](\d{3,5})/i);
 let effectiveDeviceId=resolved.deviceId;
 if(bridge){
   const bridgeKey=normalizeDeviceKey(bridge.profile.model??input.device);
   const up=await db.from("devices").upsert({
     normalized_key:bridgeKey,
     brand:bridge.profile.brand,
     model:bridge.profile.model??input.device,
     specs:bridge.profile,
     source:"BRIDGE",
     fetched_at:new Date().toISOString()
   },{onConflict:"normalized_key"}).select("id").maybeSingle();
   effectiveDeviceId=(up.data?.id as string)??resolved.deviceId;
 }
 const gfxProfile=deriveGfxKnowledge(bp??resolved.profile,isAndroid?(bridge?.rawSignals.density_dpi??input.dpi):null,bridge?.rawSignals.thermal_status??null,bridge?.rawSignals.thermal_headroom??null);
 const result=calibrate({
   deviceLabel:input.device.trim(),
   profileData:bp?{...resolved.profile,...bp,native_resolution:bp.native_resolution??resolved.profile.native_resolution??resolved.profile.resolution}:resolved.profile,
   platform:input.platform,
   ramGb:effectiveRam,
   refreshHz:effectiveRefresh,
   smallestWidth:isAndroid?(bridge?.rawSignals.smallest_width_dp??input.smallestWidth):null,
   dpi:isAndroid?(bp?bridge?.rawSignals.density_dpi??input.dpi:input.dpi):null,
   nativeResolutionWidth:input.nativeResolutionWidth,
   nativeResolutionHeight:input.nativeResolutionHeight,
   resolutionWidth:resolutionMatch?Number(resolutionMatch[1]):input.resolutionWidth,
   resolutionHeight:resolutionMatch?Number(resolutionMatch[2]):input.resolutionHeight,
   fpsMode:input.fpsMode,
   aimPrecision:input.aimPrecision,
   learnedPattern,
   similarPatterns,
   dataSource:bridge&&isAndroid?"BRIDGE":resolved.source,
   engineVersion:(app?.engine_version as string)||undefined,
   gfxProfile,
   touchProfile:input.dragProfile,
   dragMethod:input.dragMethod
 });
 const ffContext={refreshHz:effectiveRefresh,ramGb:effectiveRam,touchSamplingHz:(bp?.touch_sampling_hz??resolved.profile.touch_sampling_hz??null),drs:result.drs,axManagerPluginsInstalled:input.axManagerPluginsInstalled,dragProfile:input.dragProfile,dragMethod:input.dragMethod};
 result.sensitivity=applyFreeFireIntelligence(result.sensitivity,ffContext);
 // Learn only from prior feedback on this exact device model; never infer from unrelated phones.
 const {data:recentDeviceCalibrations}=await db.from("calibrations").select("id").eq("normalized_key",resolved.key).order("created_at",{ascending:false}).limit(40);
 const feedbackIds=(recentDeviceCalibrations??[]).map((x:any)=>x.id).filter(Boolean);
 let feedbackSamples=0;
 if(feedbackIds.length){
   const {data:deviceFeedback}=await db.from("feedback").select("aim_feel,headshot").in("calibration_id",feedbackIds).limit(100);
   const votes=(deviceFeedback??[]).filter((x:any)=>x.aim_feel||x.headshot);
   feedbackSamples=votes.length;
   if(feedbackSamples>=3){
     const aimVotes=votes.filter((x:any)=>x.aim_feel);
     const headshotVotes=votes.filter((x:any)=>x.headshot);
     const direction=aimVotes.length?votes.filter((x:any)=>x.aim_feel==="TOO LOW").length/aimVotes.length-votes.filter((x:any)=>x.aim_feel==="TOO HIGH").length/aimVotes.length:0;
     const outcome=headshotVotes.length?votes.filter((x:any)=>x.headshot==="BETTER").length/headshotVotes.length-votes.filter((x:any)=>x.headshot==="WORSE").length/headshotVotes.length:0;
     const delta=Math.round(Math.max(-4,Math.min(4,direction*4+outcome*1.5)));
     if(delta!==0){
       const clampValue=(n:number)=>Math.max(1,Math.min(200,n));
       result.sensitivity={...result.sensitivity,general:clampValue(result.sensitivity.general+delta),red_dot:clampValue(result.sensitivity.red_dot+delta),scope_2x:clampValue(result.sensitivity.scope_2x+Math.round(delta*.4))};
       result.reasons.push(`Historical feedback from ${feedbackSamples} calibrations on this exact device applied a bounded ${delta>0?"+":""}${delta}-point General/Red Dot refinement.`);
     }else result.reasons.push(`Historical feedback checked: ${feedbackSamples} reports on this exact device; no consistent directional correction was justified.`);
   }
 }
 result.reasons.push(...freeFireIntelligenceReason(ffContext));
 if(bridge){
   result.reasons.push(`Live Android bridge data received: ${bridge.verifiedFieldCount} verified device/display fields.`);
   result.reasons.push(`Display response class: ${gfxProfile.displayResponseClass}; stability class: ${gfxProfile.stabilityClass}.`);
   if(bridge.rawSignals.density_dpi)result.reasons.push(`Display density reported by Android: ${bridge.rawSignals.density_dpi} dpi.`);
   if(bridge.rawSignals.smallest_width_dp)result.reasons.push(`Smallest width reported by Android: ${bridge.rawSignals.smallest_width_dp} dp.`);
   if(bridge.rawSignals.refresh_rates_hz.length)result.reasons.push(`Supported refresh-rate modes reported: ${bridge.rawSignals.refresh_rates_hz.join(", ")} Hz.`);
   if(bridge.rawSignals.thermal_status)result.reasons.push(`Thermal state reported by Android: ${bridge.rawSignals.thermal_status}.`);
   if(bridge.rawSignals.thermal_headroom!==null)result.reasons.push(`Thermal headroom reported by Android: ${bridge.rawSignals.thermal_headroom}.`);
 }
 result.reasons.push(input.dragProfile&&input.dragProfile.samples>=3?`Selected drag method: ${input.dragMethod.replace(/_/g," ").toLowerCase()}; three-repeat finger-path signature measured and used for bounded General/Red Dot travel compensation.`:`Selected drag method: ${input.dragMethod.replace(/_/g," ").toLowerCase()}; no repeatable movement trace was supplied, so the engine kept the device-based baseline without guessing finger force.`);
 if(resolved.apiError&&!bridge)result.reasons.push(resolved.apiError);
 if (!hasPremium && !hasValidKey) {
   if (!input.ownerUserId) throw new Error("Sign in to use a free sensitivity trial.");
   const {data:trial,error:trialError}=await db.rpc("consume_sensitivity_free_trial",{p_user_id:input.ownerUserId});
   if(trialError) throw new Error("Could not verify your free trial. Please try again.");
   if(!trial?.allowed) {
     if(trial?.reason==="DISABLED") throw new Error("Free sensitivity trials are currently disabled.");
     if(trial?.reason==="LIMIT_REACHED") throw new Error("You have used all your free sensitivity trials. Choose a Premium package to continue.");
     throw new Error("Your free trial is not available for this account.");
   }
   usedFreeTrial = true;
 }
 const{data:row,error}=await db.from("calibrations").insert({user_id:input.ownerUserId ?? null,username:input.username.trim() || null,access_key_id:accessRow?.id ?? null,device_query:input.device,normalized_key:resolved.key,device_id:effectiveDeviceId,play_style:"BALANCED",profile:"RANK",performance_class:result.performance_class,confidence:result.confidence,confidence_score:result.confidence_score,data_source:result.data_source,engine_version:result.engine_version,drs:result.drs,result:result as any}).select("id").single();if(error)throw new Error("Could not save calibration result.");
 if(effectiveDeviceId){const{data:d}=await db.from("devices").select("calibration_count").eq("id",effectiveDeviceId).maybeSingle();await db.from("devices").update({calibration_count:Number(d?.calibration_count??0)+1}).eq("id",effectiveDeviceId);}
 return{calibrationId:(row?.id as string)??null,result,expiresAt:hasPremium ? premiumEntitlement?.expires_at ?? null : hasValidKey ? accessRow?.expires_at ?? null : null,ownerPremium:hasPremium,usedFreeTrial};
}
