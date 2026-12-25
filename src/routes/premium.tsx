import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, ExternalLink, Gauge, KeyRound, LockKeyhole, ShieldCheck, Sparkles, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/dx";
import { AppHeader } from "@/components/app-header";
import { supabase } from "@/integrations/supabase/client";
import { PLANS, formatPrice, publicConfigQuery } from "@/lib/public-config";

export const Route = createFileRoute("/premium")({
  ssr: false,
  head: () => ({ meta: [{ title: "Premium — DRAG X" }, { name: "description", content: "Unlock advanced DRAG X Free Fire sensitivity calibration." }] }),
  component: PremiumPage,
});

const FEATURES = ["Device-aware calibration", "Hardware-specific sensitivity", "Personalized recommendations", "Advanced calibration feedback", "Automatic premium expiry"];

function getPlanPaymentLink(value: string, planId: "DAILY" | "WEEKLY" | "MONTHLY") {
  const lines = value.split("\n").map((line) => line.trim()).filter(Boolean);
  const keyed = lines.find((line) => line.toUpperCase().startsWith(planId + "=") || line.toUpperCase().startsWith(planId + ":"));
  if (keyed) return keyed.slice(keyed.search(/[:=]/) + 1).trim();
  const urls = lines.filter((line) => line.startsWith("https://") || line.startsWith("http://"));
  if (urls.length === 1) return urls[0];
  return urls[planId === "MONTHLY" ? 1 : 0] ?? urls[0] ?? "";
}

function buildPlanCheckoutUrl(whatsappNumber: string, messageTemplate: string, fallbackLinks: string, planId: "DAILY" | "WEEKLY" | "MONTHLY", planLabel: string, duration: string, price: string, services: string[], username: string, currency: string) {
  const template = messageTemplate.trim() || "Hello DRAG X Admin 👋\n\nI would like to purchase DRAG X Premium.\n\nPlan: {plan} ({duration})\nService(s): {services}\nTotal: {price}\nUsername: {username}\n\nPlease send me the payment details.\n\nThank you.";
  const values: Record<string, string> = { plan: planLabel, duration, services: services.join(", "), price, username, currency };
  const message = template.replace(/\{(plan|duration|services|price|username|currency)\}/gi, (_match, key: string) => values[key.toLowerCase()] ?? "");
  const digits = whatsappNumber.replace(/\D/g, "");
  if (digits) return "https://wa.me/" + digits + "?text=" + encodeURIComponent(message);
  const checkoutUrl = getPlanPaymentLink(fallbackLinks, planId);
  if (!checkoutUrl) return "";
  try {
    const url = new URL(checkoutUrl);
    const host = url.hostname.toLowerCase();
    const isWhatsApp = host === "wa.me" || host.endsWith(".wa.me") || host === "whatsapp.com" || host.endsWith(".whatsapp.com");
    if (!isWhatsApp) return checkoutUrl;
    url.searchParams.set("text", message);
    return url.toString();
  } catch { return checkoutUrl; }
}
function PremiumPage() {
  const navigate = useNavigate();
  const [authState, setAuthState] = useState<"checking" | "authenticated" | "signed-out">("checking");
  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setAuthState(session ? "authenticated" : "signed-out");
    });
    void supabase.auth.getSession()
      .then(({ data: { session } }) => {
        if (active) setAuthState(session ? "authenticated" : "signed-out");
      })
      .catch(() => {
        if (active) setAuthState("signed-out");
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (authState === "signed-out") {
      void navigate({ to: "/account", search: { next: "/premium" }, replace: true });
    }
  }, [authState, navigate]);

  const { data, isLoading } = useQuery({ ...publicConfigQuery, enabled: authState === "authenticated" });
  const [username, setUsername] = useState("");
  // Set only after the purchase is recorded, so the backup number never skips the admin record.
  const [backupUrl, setBackupUrl] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<"DAILY" | "WEEKLY" | "MONTHLY">("DAILY");
  const [includeSensitivity, setIncludeSensitivity] = useState(true);
  const [includeFiles, setIncludeFiles] = useState(false);
  const [showBypassNotice, setShowBypassNotice] = useState(false);
  useEffect(() => {
    if (authState !== "authenticated") return;
    try {
      const value = window.localStorage.getItem("dragx.username") ?? window.sessionStorage.getItem("dragx.username") ?? "";
      setUsername(value);
      window.sessionStorage.setItem("dragx.premiumIntent", "1");
    } catch {}
  }, [authState]);
  useEffect(() => {
    if (!data?.app) return;
    if (!data.app.bypass_premium_enabled) { setShowBypassNotice(false); return; }
    try { if (!window.sessionStorage.getItem("dragx.bypassNoticeSeen")) setShowBypassNotice(true); } catch {}
  }, [data?.app?.bypass_premium_enabled]);
  const activePlan = PLANS.find((plan) => plan.id === selectedPlan)!;
  const sensitivitySelected = Boolean(includeSensitivity && data?.pricing.sensitivity_enabled);
  const filesSelected = Boolean(includeFiles && data?.pricing.file_support_enabled && Number(data?.pricing[activePlan.fileField]) > 0);
  const totalPrice = data ? (sensitivitySelected ? Number(data.pricing[activePlan.field]) : 0) + (filesSelected ? Number(data.pricing[activePlan.fileField]) : 0) : 0;
  if (authState !== "authenticated") {
    return <div className="min-h-screen bg-[#050505] text-white"><AppHeader /><main className="mx-auto flex min-h-[70vh] max-w-6xl items-center justify-center px-5"><p className="text-sm text-white/50">Checking account access…</p></main></div>;
  }
  return (
    <div className="flux-premium relative min-h-screen overflow-hidden bg-[#050505] text-white">
      <div className="flux-premium-nanofield pointer-events-none fixed inset-0" aria-hidden="true"><div className="flux-premium-silk-sheet" /><div className="flux-premium-aurora flux-premium-aurora-one" /><div className="flux-premium-aurora flux-premium-aurora-two" /><div className="flux-premium-scan" /></div>
      <AppHeader />
      <main className="relative mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <section className="flux-premium-hero relative grid items-center gap-10 pt-8 sm:pt-14 lg:grid-cols-[1.08fr_.92fr] lg:gap-14">{data?.app.free_trial_enabled && <div className="absolute right-0 top-0 z-20 pt-2"><Link to="/calibrate" className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary/40 bg-primary/[.10] px-4 text-[10px] font-black tracking-[.12em] text-primary shadow-[0_0_24px_rgba(255,112,0,.12)] transition hover:bg-primary/20"><Sparkles className="h-3.5 w-3.5"/> USE FREE TRIAL <ArrowRight className="h-3.5 w-3.5"/></Link></div>}
          <div className="relative z-10">
            <p className="text-sm font-semibold tracking-[.12em] text-white/55">Welcome back, <span className="text-primary">{username || "player"}</span></p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[.06] px-4 py-2 text-[10px] font-semibold tracking-[.22em] text-primary"><Sparkles className="h-3.5 w-3.5" /> DRAG X / FLUX ACCESS</div>
            <p className="flux-premium-kicker mt-8 text-[9px] font-bold tracking-[.3em] text-white/35">YOUR DEVICE. YOUR CONTROL. YOUR EDGE.</p>
            <h1 className="flux-premium-title mt-4 block w-full max-w-full min-w-0 break-normal text-[clamp(2.45rem,9vw,5.8rem)] font-black leading-[.98] tracking-tight">Precision<span>without limits.</span></h1>
            <p className="mt-6 max-w-xl text-sm leading-7 text-white/55 sm:text-base">Unlock the complete DRAG X calibration system, shaped around your device profile, display environment and play style.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3"><a href="#premium-plans" className="flux-premium-primary inline-flex h-12 items-center gap-3 rounded-xl px-5 text-xs font-black tracking-[.14em]">EXPLORE ACCESS <ArrowRight className="h-4 w-4"/></a><span className="inline-flex items-center gap-2 text-[10px] tracking-[.14em] text-white/35"><LockKeyhole className="h-3.5 w-3.5 text-primary"/> VERIFIED ACTIVATION</span></div>
          </div>
          <div className="flux-premium-console relative overflow-hidden rounded-[2rem] p-5 sm:p-7">
            <div className="flux-console-orbit" aria-hidden="true"/><div className="relative z-10 flex items-start justify-between gap-4"><div><p className="text-[9px] font-bold tracking-[.28em] text-primary">FLUX SYSTEM / 01</p><h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">Calibration core</h2><p className="mt-2 max-w-xs text-xs leading-5 text-white/40">A precision workflow built around your hardware.</p></div><div className="flux-console-mark"><Smartphone className="h-5 w-5"/></div></div>
            <div className="flux-console-visual mt-7 flex items-center justify-center"><div className="flux-console-ring flux-console-ring-a"/><div className="flux-console-ring flux-console-ring-b"/><div className="flux-console-core"><Sparkles className="h-7 w-7"/></div><span className="flux-console-node flux-console-node-a"/><span className="flux-console-node flux-console-node-b"/><span className="flux-console-node flux-console-node-c"/></div>
            <div className="mt-5 grid grid-cols-3 gap-2"><div className="flux-console-stat"><span>01</span><b>DEVICE</b></div><div className="flux-console-stat"><span>02</span><b>ANALYZE</b></div><div className="flux-console-stat"><span>03</span><b>CALIBRATE</b></div></div>
          </div>
        </section>
        <section id="premium-plans" className="flux-premium-pricing mt-16 scroll-mt-8 sm:mt-24">
          <div className="flux-pricing-heading mb-7"><p className="text-[10px] font-bold tracking-[.25em] text-primary">BUILD YOUR ACCESS</p><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Choose what you need.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-white/40">Choose a duration, then select Sensitivity, File Support, or both. The total is shown before you continue.</p></div>
          <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
            <div className="space-y-3">
              {PLANS.map((plan) => <button key={plan.id} type="button" onClick={() => setSelectedPlan(plan.id)} className={`w-full rounded-2xl border p-5 text-left transition ${selectedPlan===plan.id?"border-primary/60 bg-primary/[.09] shadow-[0_0_28px_rgba(255,112,0,.10)]":"border-white/10 bg-white/[.025] hover:border-white/25"}`}>
                <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.22em] text-white/40">{plan.duration}</p><h3 className="mt-1 text-lg font-black tracking-widest">{plan.label}</h3>{plan.id==="MONTHLY"&&<p className="mt-1 text-[10px] font-bold tracking-wider text-primary">NOT REALLY RECOMMENDED</p>}</div><div className="text-right"><p className="text-2xl font-black">{data?formatPrice(data.pricing,plan.field):"…"}</p><p className="text-[10px] text-white/35">Sensitivity price</p></div></div>
                <div className={`mt-3 h-1 rounded-full ${selectedPlan===plan.id?"bg-primary":"bg-white/10"}`}/>
              </button>)}
            </div>
            <div className="rounded-[1.8rem] border border-white/10 bg-[#0b0b0b]/90 p-6 sm:p-8">
              <p className="text-[10px] font-bold tracking-[.24em] text-primary">SELECT SERVICES</p>
              <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[.025] p-4">
                <input type="checkbox" checked={sensitivitySelected} disabled={!data?.pricing.sensitivity_enabled} onChange={e=>setIncludeSensitivity(e.target.checked)} className="mt-1 accent-orange-500"/>
                <span className="min-w-0 flex-1"><span className="block text-sm font-bold">Sensitivity</span><span className="mt-1 block text-xs text-white/40">Premium calibration access for the selected duration.</span></span>
                <strong className="text-sm">{data?formatPrice(data.pricing,PLANS.find(p=>p.id===selectedPlan)!.field):"…"}</strong>
              </label>
              <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[.025] p-4">
                <input type="checkbox" checked={filesSelected} disabled={!data?.pricing.file_support_enabled || !data?.pricing[activePlan.fileField]} onChange={e=>setIncludeFiles(e.target.checked)} className="mt-1 accent-orange-500"/>
                <span className="min-w-0 flex-1"><span className="block text-sm font-bold">File Support</span><span className="mt-1 block text-xs text-white/40">Access to the files published in the DRAG X Download Center.</span>{data?.pricing.file_support_enabled && !data?.pricing[PLANS.find(p=>p.id===selectedPlan)!.fileField] ? <span className="mt-1 block text-[10px] text-primary">File support price has not been configured yet.</span>:null}</span>
                <strong className="text-sm">{data?formatPrice(data.pricing,PLANS.find(p=>p.id===selectedPlan)!.fileField):"…"}</strong>
              </label>
              <button type="button" onClick={()=>{const all=!(includeSensitivity&&includeFiles);setIncludeSensitivity(all&&Boolean(data?.pricing.sensitivity_enabled));setIncludeFiles(all&&Boolean(data?.pricing.file_support_enabled&&data?.pricing[PLANS.find(p=>p.id===selectedPlan)!.fileField]));}} className="mt-4 text-[10px] font-black tracking-[.18em] text-primary hover:text-white">SELECT ALL / CLEAR ALL</button>
              <div className="my-6 h-px bg-white/10"/>
              <div className="space-y-2 text-sm"><div className="flex justify-between text-white/50"><span>Sensitivity</span><span>{data&&sensitivitySelected?formatPrice(data.pricing,activePlan.field):"—"}</span></div><div className="flex justify-between text-white/50"><span>File Support</span><span>{data&&filesSelected?formatPrice(data.pricing,activePlan.fileField):"—"}</span></div><div className="flex justify-between border-t border-white/10 pt-4 text-base font-black"><span>TOTAL</span><span className="text-primary">{data?data.pricing.currency_symbol+totalPrice.toLocaleString():"…"}</span></div></div>
              <button onClick={async()=>{if(!data){toast.error("Pricing is still loading. Please try again.");return;}if(!sensitivitySelected&&!filesSelected){toast.error("Select at least one available service.");return;}const plan=activePlan;const total=(sensitivitySelected?Number(data.pricing[plan.field]):0)+(filesSelected?Number(data.pricing[plan.fileField]):0);const services=[...(sensitivitySelected?["Sensitivity"]:[]),...(filesSelected?["File Support"]:[])];const checkoutUrl=buildPlanCheckoutUrl(data.pricing.whatsapp_number,data.pricing.whatsapp_message_template,data.pricing.payment_links,plan.id,plan.label,plan.duration,data.pricing.currency_symbol+total.toLocaleString(),services,username||"Not provided",data.pricing.currency);if(!checkoutUrl){toast.error("Add a WhatsApp payment number or optional checkout URL in Admin → Payments.");return;}const popup=window.open("about:blank","_blank");if(!popup){toast.error("Allow pop-ups to continue to payment.");return;}try{const {data:auth}=await supabase.auth.getUser();if(!auth.user){popup.close();toast.error("Sign in to your DRAG X account before making a purchase.");return;}const {error}=await supabase.from("purchases").insert({user_id:auth.user.id,plan:plan.id,amount:total,currency:data.pricing.currency,features:{sensitivity:sensitivitySelected,file_support:filesSelected},status:"PENDING"} as any);if(error)throw error;const backup=data.pricing.whatsapp_secondary_number;setBackupUrl(backup.replace(/\D/g,"")?buildPlanCheckoutUrl(backup,data.pricing.whatsapp_message_template,"",plan.id,plan.label,plan.duration,data.pricing.currency_symbol+total.toLocaleString(),services,username||"Not provided",data.pricing.currency):"");popup.location.href=checkoutUrl;toast.success("Payment request saved. Complete payment and wait for admin verification.");}catch(e){popup.close();toast.error(e instanceof Error?e.message:"Could not create your payment request. Please try again.");}}} className="flux-plan-cta flux-plan-cta-hot mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"><ExternalLink className="h-4 w-4"/> CONTINUE TO PAYMENT <ArrowRight className="h-4 w-4"/></button>
              {backupUrl && <a href={backupUrl} target="_blank" rel="noreferrer" className="mt-3 block text-center text-xs text-primary underline">No reply? Send your last order to the backup number</a>}
              <p className="mt-3 text-center text-[10px] leading-5 text-white/30">Your selected services and total will be included in the payment message. Access is activated after payment verification.</p>
            </div>
          </div>
        </section>
        <section className="flux-premium-trust mt-7 grid gap-4 sm:grid-cols-3">{[[ShieldCheck, "DEVICE-AWARE", "Calibration uses your device profile."], [LockKeyhole, "CONTROLLED ACCESS", "Premium activates only after confirmation."], [Check, "CLEAR EXPIRY", "Your access automatically expires when due."]].map(([Icon, title, copy]) => { const I = Icon as typeof ShieldCheck; return <div key={String(title)} className="rounded-2xl border border-white/8 bg-white/[.02] p-5"><I className="h-5 w-5 text-primary" /><p className="mt-4 text-[10px] font-black tracking-[.18em] text-white/55">{title as string}</p><p className="mt-2 text-xs leading-5 text-white/35">{copy as string}</p></div>; })}</section>
        {(data?.pricing.payment_instructions || data?.pricing.bank_details) && <section className="mt-10 rounded-3xl border border-white/10 bg-white/[.02] p-6 sm:p-8"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><LockKeyhole className="h-4 w-4" /></div><div><h2 className="text-sm font-bold tracking-widest">PAYMENT INFORMATION</h2><p className="mt-1 text-xs text-white/35">Follow the configured payment instructions after selecting a plan.</p></div></div><div className="mt-6 grid gap-5 md:grid-cols-2">{data?.pricing.payment_instructions && <div><p className="text-[10px] font-bold tracking-widest text-primary">INSTRUCTIONS</p><p className="mt-2 whitespace-pre-line text-sm leading-6 text-white/55">{data.pricing.payment_instructions}</p></div>}{data?.pricing.bank_details && <div><p className="text-[10px] font-bold tracking-widest text-primary">BANK / TRANSFER</p><p className="mt-2 whitespace-pre-line text-sm leading-6 text-white/55">{data.pricing.bank_details}</p></div>}</div></section>}
        {data?.app.bypass_premium_enabled && (
        <section id="bypass-premium-section" className="mt-14 flex flex-col items-center gap-4 border-t border-white/[.07] pt-10 text-center">
          <Link to="/bypass" className="group inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/[.06] px-7 py-4 text-xs font-black tracking-[.16em] text-primary transition hover:border-primary/70 hover:bg-primary/10"><KeyRound className="h-4 w-4" /> BYPASS PREMIUM <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
          <p className="max-w-lg text-xs leading-6 text-white/35">Can’t afford a Premium package right now? Complete the DRAG X WhatsApp and TikTok social tasks and submit screenshots for verification. After both tasks are verified, check the official WhatsApp channel or TikTok account for the access key published by DRAG X.</p>
        </section>
        )}


      {data?.app.bypass_premium_enabled && showBypassNotice && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-5 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="bypass-notice-title">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-primary/25 bg-[#0a0a0a] p-6 shadow-[0_0_70px_rgba(255,115,0,.12)] sm:p-8">
            <button type="button" aria-label="Close notification" onClick={() => { setShowBypassNotice(false); try { window.sessionStorage.setItem("dragx.bypassNoticeSeen", "1"); } catch {} }} className="absolute right-4 top-4 rounded-lg p-2 text-white/35 transition hover:bg-white/[.06] hover:text-white"><X className="h-4 w-4" /></button>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10"><KeyRound className="h-5 w-5 text-primary" /></div>
            <p className="mt-5 text-[9px] font-black tracking-[.25em] text-primary">AN ALTERNATIVE WAY</p>
            <h2 id="bypass-notice-title" className="mt-2 text-2xl font-black tracking-tight">Can’t afford Premium?</h2>
            <p className="mt-3 text-sm leading-6 text-white/55">Scroll below the packages and click <strong className="text-primary">BYPASS PREMIUM</strong>. Follow the official DRAG X WhatsApp channel and TikTok account, then send screenshots for verification.</p>
            <p className="mt-3 text-xs leading-5 text-white/35">After both tasks are verified, check the official DRAG X WhatsApp channel or TikTok account for the access key published there. This website does not generate or automatically send keys. Screenshot evidence may require manual review.</p>
            <button type="button" onClick={() => { setShowBypassNotice(false); try { window.sessionStorage.setItem("dragx.bypassNoticeSeen", "1"); } catch {} document.getElementById("bypass-premium-section")?.scrollIntoView({ behavior: "smooth", block: "center" }); }} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-black tracking-widest text-black transition hover:brightness-110">SHOW BYPASS PREMIUM <ArrowRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
      </main>
    </div>
  );
}
