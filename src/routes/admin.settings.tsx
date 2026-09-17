import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { adminGetSettings, adminSaveSettings } from "@/lib/admin.functions";
import { appSettingsSchema } from "@/lib/schemas";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({ meta: [{ title: "App Settings — DRAG X" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const get = useServerFn(adminGetSettings);
  const save = useServerFn(adminSaveSettings);
  const [siteName,setSiteName]=useState("DRAG X"),[tagline,setTagline]=useState(""),[engine,setEngine]=useState("v1.0"),[currencies,setCurrencies]=useState("NGN, USD, GHS, KES"),[maintenance,setMaintenance]=useState(false),[allowAdminRegistration,setAllowAdminRegistration]=useState(true),[bypassPremium,setBypassPremium]=useState(false),[accessKeyDeviceLock,setAccessKeyDeviceLock]=useState(false);
  const q=useQuery({queryKey:["admin-settings"],queryFn:()=>get({}),retry:false});
  useEffect(()=>{if(!q.data)return;const d=q.data as Record<string,unknown>;setSiteName(String(d.site_name??"DRAG X"));setTagline(String(d.tagline??""));setEngine(String(d.engine_version??"v1.0"));setCurrencies(((d.supported_currencies as string[])??["NGN","USD","GHS","KES"]).join(", "));setMaintenance(Boolean(d.maintenance_mode));setAllowAdminRegistration(d.allow_admin_registration!==false);setBypassPremium(Boolean(d.bypass_premium_enabled));setAccessKeyDeviceLock(Boolean(d.access_key_device_lock_enabled));},[q.data]);
  const m=useMutation({mutationFn:(payload:unknown)=>save({data:payload}),onSuccess:()=>{toast.success("Settings saved.");qc.invalidateQueries({queryKey:["admin-settings"]});qc.invalidateQueries({queryKey:["public-config"]});},onError:e=>toast.error(e instanceof Error?e.message:"Save failed")});
  function submit(e:React.FormEvent){e.preventDefault();const parsed=appSettingsSchema.safeParse({site_name:siteName,tagline,engine_version:engine,supported_currencies:currencies.split(",").map(c=>c.trim()).filter(Boolean),maintenance_mode:maintenance,allow_admin_registration:allowAdminRegistration,bypass_premium_enabled:bypassPremium,access_key_device_lock_enabled:accessKeyDeviceLock});if(!parsed.success)return toast.error(parsed.error.issues[0]!.message);m.mutate(parsed.data);}
  return <AdminShell title="SETTINGS"><form onSubmit={submit} className="grid gap-5 xl:grid-cols-2"><Panel><h2 className="display text-sm tracking-widest">APPLICATION</h2><div className="mt-4 space-y-4"><Field label="Site name"><input className={inputClass} value={siteName} onChange={e=>setSiteName(e.target.value)}/></Field><Field label="Tagline"><input className={inputClass} value={tagline} onChange={e=>setTagline(e.target.value)}/></Field><Field label="Engine version"><input className={inputClass} value={engine} onChange={e=>setEngine(e.target.value)}/></Field><Field label="Supported currencies" hint="Comma separated"><input className={inputClass} value={currencies} onChange={e=>setCurrencies(e.target.value)}/></Field></div></Panel><Panel><h2 className="display text-sm tracking-widest">SYSTEM CONTROLS</h2><div className="mt-4 space-y-4"><Toggle checked={maintenance} onChange={setMaintenance} title="Maintenance mode" body="Temporarily disable user calibration."/><Toggle checked={allowAdminRegistration} onChange={setAllowAdminRegistration} title="Allow admin account creation" body="When OFF, /x/register is closed. Existing admins can still sign in."/><Toggle checked={bypassPremium} onChange={setBypassPremium} title="Bypass Premium" body="When ON, the Social Access Key route becomes available. When OFF, bypass entry points are hidden and direct access is blocked."/><Toggle checked={accessKeyDeviceLock} onChange={setAccessKeyDeviceLock} title="Lock access keys to one device" body="OFF is the default: a key with 1 use can unlock 1 device, 2 uses can unlock 2 devices, and so on. Turn ON when all uses of a key must stay on the same device."/><div className="rounded-xl border border-primary/20 bg-primary/[.04] p-4 text-xs text-muted-foreground"><b className="text-primary">Private admin entry:</b> /x/login<br/>Typing /admin redirects away instead of exposing a login form.</div></div></Panel><div><NeonButton disabled={m.isPending}>{m.isPending?"Saving…":"Save Settings"}</NeonButton></div></form></AdminShell>;
}
function Toggle({checked,onChange,title,body}:{checked:boolean;onChange:(v:boolean)=>void;title:string;body:string}){return <button type="button" onClick={()=>onChange(!checked)} className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 ${checked?"border-primary/40 bg-primary/[.05]":"border-white/10 bg-black/20"}`}><span className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${checked?"bg-primary":"bg-white/15"}`}><span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${checked?"translate-x-4":"translate-x-0"}`}/></span><span><span className="block text-sm font-semibold">{title} <span className={checked?"text-primary":"text-muted-foreground"}>· {checked?"ON":"OFF"}</span></span><span className="mt-1 block text-xs text-muted-foreground">{body}</span></span></button>}
