import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { getOrCreateDeviceToken, setStoredAccessKey } from "@/lib/access-client";
import { redeemAccessKey } from "@/lib/access.functions";
import { LanguageMenu, useI18n } from "@/lib/i18n";
import { publicConfigQuery } from "@/lib/public-config";
import { publicText } from "@/lib/public-copy";

export const Route = createFileRoute("/access-key")({ ssr:false, head:()=>({meta:[{title:"Access Key — DRAG X Premium Calibration"},{name:"robots",content:"noindex"}]}), component:AccessKeyPage });
function AccessKeyPage(){const navigate=useNavigate();const {t,lang}=useI18n();const tx=(key:string)=>publicText(lang,key);const redeem=useServerFn(redeemAccessKey);const {data,isLoading}=useQuery(publicConfigQuery);const [code,setCode]=useState("");const [busy,setBusy]=useState(false);
if(!isLoading&&!data?.app.bypass_premium_enabled){navigate({to:"/premium",replace:true});return null;}
async function submit(e:React.FormEvent){e.preventDefault();const value=code.trim().toUpperCase();if(value.length<4){toast.error("Enter your access key.");return;}setBusy(true);try{const sessionToken=crypto.randomUUID()+crypto.randomUUID();const deviceToken=getOrCreateDeviceToken();const res=await redeem({data:{key:value,sessionToken,deviceToken}});if(!res.ok){toast.error(res.message);return;}setStoredAccessKey(value,res.sessionToken);toast.success("Access unlocked.");navigate({to:"/calibrate",replace:true});}catch{toast.error("We could not verify your key right now. Check your connection and try again.");}finally{setBusy(false);}}
return <div className="min-h-screen bg-background"><header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5"><Logo/><LanguageMenu/></header><main className="flex min-h-[78vh] items-center justify-center px-4 pb-16"><div className="w-full max-w-md"><button type="button" onClick={()=>navigate({to:"/bypass"})} className="mb-5 flex items-center gap-2 text-xs text-muted-foreground transition hover:text-white"><ArrowLeft className="h-4 w-4"/> {tx("key.back")}</button><Panel className="relative overflow-hidden border-primary/20 p-7"><div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-primary/10 blur-3xl"/><div className="relative"><div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/25 bg-primary/[.06]"><KeyRound className="h-6 w-6 text-primary"/></div><p className="mt-6 text-[10px] tracking-[.3em] text-primary">{tx("key.step")}</p><h1 className="display mt-2 text-2xl tracking-widest text-white">{t("key.title")}</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">{tx("key.body")}</p><form onSubmit={submit} className="mt-7 space-y-4"><Field label={tx("key.label")}><input autoFocus className={`${inputClass} font-mono tracking-[.22em] uppercase`} placeholder={t("key.placeholder")} value={code} maxLength={64} onChange={e=>setCode(e.target.value.toUpperCase())}/></Field><NeonButton className="w-full" disabled={busy}>{busy?tx("key.busy"):t("key.unlock")}</NeonButton></form><div className="mt-5 flex items-center gap-2 text-[11px] text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary"/> {tx("key.slots")}</div></div></Panel></div></main></div>}
