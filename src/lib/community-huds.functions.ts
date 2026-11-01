import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const prepareCommunityHud = createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>{
 const i=v as Record<string,unknown>;const title=String(i.title??"").trim(),code=String(i.code??"").trim(),description=String(i.description??"").trim(),mode=String(i.mode??"BOTH"),mime=String(i.mime??""),size=Number(i.size);
 if(title.length<3||title.length>100)throw new Error("HUD title must be 3–100 characters.");
 if(!code||code.length>2000)throw new Error("Enter a valid HUD code.");
 if(description.length>800)throw new Error("Description is too long.");
 if(!["BATTLE ROYALE","CLASH SQUAD","BOTH"].includes(mode))throw new Error("Choose a game mode.");
 if(!["image/png","image/jpeg","image/webp"].includes(mime)||!Number.isFinite(size)||size<1||size>8000000)throw new Error("Use a PNG, JPG or WEBP screenshot under 8 MB.");
 return{title,code,description,mode,mime};
}).handler(async({data,context})=>{
 const{getAdminClient}=await import("./dragx.server");const db=await getAdminClient();
 const{data:settings}=await db.from("app_settings").select("community_hud_uploads_enabled").eq("id",true).single();
 if(!settings?.community_hud_uploads_enabled)throw new Error("Community HUD uploads are disabled.");
 const ext=data.mime==="image/png"?"png":data.mime==="image/webp"?"webp":"jpg";const path=`community/${context.userId}/${crypto.randomUUID()}.${ext}`;
 const{data:upload,error}=await db.storage.from("drag-x-huds").createSignedUploadUrl(path);
 if(error||!upload?.token)throw new Error("Could not prepare screenshot upload.");
 return{path,token:upload.token,title:data.title,code:data.code,description:data.description,mode:data.mode};
});

export const publishCommunityHudSubmission = createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>{
 const i=v as Record<string,unknown>;const path=String(i.path??"");
 if(!/^community\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg|webp)$/i.test(path))throw new Error("Invalid image reference.");
 return{path,title:String(i.title??"").slice(0,100),code:String(i.code??"").slice(0,2000),description:String(i.description??"").slice(0,800),mode:String(i.mode??"BOTH")};
}).handler(async({data,context})=>{
 const{getAdminClient}=await import("./dragx.server");const db=await getAdminClient();
 const{data:settings}=await db.from("app_settings").select("community_hud_uploads_enabled").eq("id",true).single();
 if(!settings?.community_hud_uploads_enabled)throw new Error("Community HUD uploads are disabled.");
 const{error}=await db.from("huds").insert({title:data.title,hud_code:data.code,description:data.description,game_mode:data.mode,image_path:data.path,owner_id:context.userId,moderation_status:"PENDING",is_published:false,sort_order:0});
 if(error)throw new Error("Your HUD could not be submitted.");
 return{ok:true};
});
