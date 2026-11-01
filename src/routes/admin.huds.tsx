import { useQuery,useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef,useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { Field,NeonButton,Panel,inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminCreateHudUpload,adminDeleteHud,adminListHuds,adminSaveHud } from "@/lib/huds.functions";
export const Route=createFileRoute("/admin/huds")({head:()=>({meta:[{title:"HUD Library — DRAG X Admin"},{name:"robots",content:"noindex,nofollow"}]}),component:HudAdmin});
const empty={id:null as string|null,title:"",hud_code:"",description:"",game_mode:"BOTH",device_label:"",sort_order:"0",is_published:true};
function HudAdmin(){
 const list=useServerFn(adminListHuds),createUpload=useServerFn(adminCreateHudUpload),save=useServerFn(adminSaveHud),remove=useServerFn(adminDeleteHud),qc=useQueryClient(),input=useRef<HTMLInputElement>(null);
 const q=useQuery({queryKey:["admin-huds"],queryFn:()=>list({}),retry:false});
 const[form,setForm]=useState(empty),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(""),[busy,setBusy]=useState(false);
 function reset(){if(preview.startsWith("blob:"))URL.revokeObjectURL(preview);setForm(empty);setFile(null);setPreview("");if(input.current)input.current.value=""}
 async function submit(){
  if(!form.title.trim()){toast.error("Enter a HUD title.");return}
  if(!form.id&&!file){toast.error("Choose a HUD screenshot.");return}
  setBusy(true);
  try{
   let imagePath="";
   if(file){
    const signed=await createUpload({data:{contentType:file.type,size:file.size}});
    const uploaded=await supabase.storage.from("drag-x-huds").uploadToSignedUrl(signed.path,signed.token,file,{contentType:file.type,upsert:false});
    if(uploaded.error)throw new Error("HUD image upload failed: "+uploaded.error.message);
    imagePath=signed.path;
   }
   await save({data:{...form,sort_order:Number(form.sort_order)||0,image_path:imagePath}});
   toast.success(form.id?"HUD updated.":"HUD uploaded.");
   reset();await qc.invalidateQueries({queryKey:["admin-huds"]});
  }catch(e){toast.error(e instanceof Error?e.message:"HUD save failed.");}
  finally{setBusy(false);}
 }
 async function deleteHud(id:string){if(!confirm("Delete this HUD and its image?"))return;try{await remove({data:{id}});toast.success("HUD deleted.");await qc.invalidateQueries({queryKey:["admin-huds"]})}catch(e){toast.error(e instanceof Error?e.message:"Delete failed.")}}
 return <AdminShell title="HUD LIBRARY"><div className="space-y-5">
  <Panel><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[9px] tracking-[.3em] text-primary">CONTENT MANAGEMENT</p><h2 className="display mt-2 text-2xl">{form.id?"EDIT HUD":"ADD HUD LAYOUT"}</h2><p className="mt-2 text-xs leading-6 text-muted-foreground">Upload an actual HUD screenshot, add its HUD code and description, then publish it to the Premium HUD library.</p></div>{form.id&&<NeonButton variant="outline" onClick={reset}>CANCEL EDIT</NeonButton>}</div>
   <div className="mt-5 grid gap-4 md:grid-cols-2">
    <Field label="HUD title"><input className={inputClass} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. 4-Finger Rush HUD"/></Field>
    <Field label="Game mode"><select className={inputClass} value={form.game_mode} onChange={e=>setForm({...form,game_mode:e.target.value})}><option value="BOTH">Both modes</option><option value="BATTLE ROYALE">Battle Royale</option><option value="CLASH SQUAD">Clash Squad</option></select></Field>
    <Field label="Device / screen label"><input className={inputClass} value={form.device_label} onChange={e=>setForm({...form,device_label:e.target.value})} placeholder="e.g. 6.7-inch Android"/></Field>
    <Field label="Display order"><input className={inputClass} type="number" value={form.sort_order} onChange={e=>setForm({...form,sort_order:e.target.value})}/></Field>
    <Field label="HUD code"><textarea className={inputClass+" min-h-24 font-mono"} value={form.hud_code} onChange={e=>setForm({...form,hud_code:e.target.value})} placeholder="Paste the HUD code here…"/></Field>\n    <Field label="Description"><textarea className={inputClass+" min-h-24"} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Finger placement, button sizing, intended play style…"/></Field>
    <div className="space-y-3"><label className="block text-xs font-semibold text-muted-foreground">HUD IMAGE · PNG / JPG / WEBP · MAX 8 MB</label><button type="button" onClick={()=>input.current?.click()} className="flex min-h-28 w-full items-center justify-center rounded-xl border border-dashed border-primary/35 bg-primary/[.035] px-4 text-xs text-primary">{file?.name??(form.id?"Replace image (optional)":"Choose HUD screenshot")}</button><input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>8_000_000){toast.error("Image must be 8 MB or smaller.");return}if(!["image/png","image/jpeg","image/webp"].includes(f.type)){toast.error("Use a PNG, JPG or WEBP image.");return}if(preview.startsWith("blob:"))URL.revokeObjectURL(preview);setFile(f);setPreview(URL.createObjectURL(f))}}/>{preview&&<img src={preview} alt="HUD upload preview" className="max-h-64 w-full rounded-xl border border-white/10 object-contain"/>}</div>
   </div>
   <label className="mt-5 flex items-center gap-3 text-xs text-muted-foreground"><input type="checkbox" checked={form.is_published} onChange={e=>setForm({...form,is_published:e.target.checked})}/> Published in Premium HUD library</label>
   <NeonButton className="mt-5" disabled={busy} onClick={()=>void submit()}>{busy?"SAVING…":form.id?"SAVE HUD":"UPLOAD HUD"}</NeonButton>
  </Panel>
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{(q.data??[]).map(h=><Panel key={h.id} className="overflow-hidden border-white/10 p-0"><div className="flex h-40 items-center justify-center bg-black/50 sm:h-44">{h.image_url&&<img src={h.image_url} alt={h.title} className="h-full w-full object-contain"/>}</div><div className="p-3"><p className="text-[8px] tracking-widest text-primary">{h.game_mode} · {h.is_published?"PUBLISHED":"DRAFT"}</p><h3 className="display mt-1.5 text-base">{h.title}</h3><p className="mt-2 text-[8px] font-bold tracking-[.16em] text-primary">HUD CODE</p><pre className="mt-1 max-h-16 overflow-auto whitespace-pre-wrap break-all rounded-md border border-primary/15 bg-black/30 p-2 font-mono text-[8px] text-white/70">{h.hud_code||"No code added yet."}</pre><p className="mt-3 text-xs text-muted-foreground">{h.description}</p><div className="mt-3 flex flex-wrap gap-2"><NeonButton variant="outline" onClick={()=>{if(preview.startsWith("blob:"))URL.revokeObjectURL(preview);setForm({...empty,id:h.id,title:h.title,hud_code:h.hud_code??"",description:h.description,game_mode:h.game_mode,device_label:h.device_label??"",sort_order:String(h.sort_order),is_published:h.is_published});setPreview(h.image_url??"");setFile(null)}}>EDIT</NeonButton><NeonButton variant="outline" onClick={()=>void navigator.clipboard.writeText(h.hud_code??"").then(()=>toast.success("HUD code copied.")).catch(()=>toast.error("Could not copy HUD code."))} disabled={!h.hud_code}>COPY CODE</NeonButton><NeonButton variant="outline" onClick={()=>void deleteHud(h.id)}>DELETE</NeonButton></div></div></Panel>)}</div>
 </div></AdminShell>;
}
