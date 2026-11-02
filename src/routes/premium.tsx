import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, ExternalLink, Gauge, KeyRound, LockKeyhole, ShieldCheck, Sparkles, Smartphone, X, MessageCircle, Instagram, Youtube, Facebook, Send, Music2, Globe, AtSign, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/dx";
import { AppHeader } from "@/components/app-header";
import { PLANS, formatPrice, publicConfigQuery, socialLinksQuery } from "@/lib/public-config";

export const Route = createFileRoute("/premium")({
  head: () => ({ meta: [{ title: "Premium — DRAG X" }, { name: "description", content: "Unlock advanced DRAG X Free Fire sensitivity calibration." }] }),
  component: PremiumPage,
});

const FEATURES = ["Device-aware calibration", "Hardware-specific sensitivity", "Personalized recommendations", "Advanced calibration feedback", "Automatic premium expiry"];

function getPlanPaymentLink(value: string, planId: "WEEKLY" | "MONTHLY") {
  const lines = value.split("\n").map((line) => line.trim()).filter(Boolean);
  const keyed = lines.find((line) => line.toUpperCase().startsWith(planId + "=") || line.toUpperCase().startsWith(planId + ":"));
  if (keyed) return keyed.slice(keyed.search(/[:=]/) + 1).trim();
  const urls = lines.filter((line) => line.startsWith("https://") || line.startsWith("http://"));
  if (urls.length === 1) return urls[0];
  return urls[planId === "MONTHLY" ? 1 : 0] ?? urls[0] ?? "";
}

function buildPlanCheckoutUrl(value: string, planId: "WEEKLY" | "MONTHLY", planLabel: string, duration: string, price: string) {
  const checkoutUrl = getPlanPaymentLink(value, planId);
  if (!checkoutUrl) return "";
  try {
    const url = new URL(checkoutUrl);
    const host = url.hostname.toLowerCase();
    const isWhatsApp = host === "wa.me" || host.endsWith(".wa.me") || host === "whatsapp.com" || host.endsWith(".whatsapp.com");
    if (!isWhatsApp) return checkoutUrl;
    const message = [
      "Hello Admin 👋",
      "",
      "I'd like to purchase DRAG X Premium.",
      "",
      "Plan: " + planLabel + " (" + duration.toLowerCase() + ")",
      "Price: " + price,
      "",
      "Please send me the payment details.",
      "",
      "Thank you."
    ].join("\n");
    url.searchParams.set("text", message);
    return url.toString();
  } catch {
    return checkoutUrl;
  }
}
function PremiumPage() {
  const { data, isLoading } = useQuery(publicConfigQuery);
  const { data: socialLinks = [] } = useQuery(socialLinksQuery);
  const [showTrialNotice, setShowTrialNotice] = useState(false);
  const [username, setUsername] = useState("");
  useEffect(() => { try { const value = window.localStorage.getItem("dragx.username") ?? window.sessionStorage.getItem("dragx.username") ?? ""; setUsername(value); window.sessionStorage.setItem("dragx.premiumIntent","1"); } catch {} }, []);
  useEffect(() => {
    if (!data?.app) return;
    if (!data.app.bypass_premium_enabled) { setShowBypassNotice(false); return; }
    try { if (!window.sessionStorage.getItem("dragx.bypassNoticeSeen")) setShowBypassNotice(true); } catch {}
  }, [data?.app?.bypass_premium_enabled]);
  const [showBypassNotice, setShowBypassNotice] = useState(false);
  useEffect(() => { if (!data?.app?.free_trial_enabled) { setShowTrialNotice(false); return; } try { if (!window.sessionStorage.getItem("dragx.freeTrialNoticeSeen")) setShowTrialNotice(true); } catch {} }, [data?.app?.free_trial_enabled]);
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
          <div className="flux-pricing-heading mb-7 flex items-end justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[.25em] text-primary">SELECT YOUR ACCESS LAYER</p><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Choose your level.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-white/40">One premium engine. Pick the access duration that fits you.</p></div><div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[.025] px-4 py-3 text-xs text-white/45 sm:flex"><LockKeyhole className="h-3.5 w-3.5 text-primary" /> Secure activation</div></div>
          <div className="grid gap-5 md:grid-cols-2">
            {PLANS.map((plan) => { const price = data ? formatPrice(data.pricing, plan.field) : isLoading ? "…" : "—"; const popular = plan.id === "MONTHLY"; const description = plan.id === "WEEKLY" ? "Full sensitivity calibration engine for 7 days. Includes device-aware values, personalized recommendations and calibration feedback." : "Full sensitivity calibration engine for 30 days. Includes device-aware values, personalized recommendations and calibration feedback."; return <article key={plan.id} className={`flux-premium-plan group relative flex min-h-[430px] flex-col overflow-hidden rounded-[1.8rem] border p-6 shadow-2xl backdrop-blur-xl transition duration-500 sm:p-8 ${popular ? "flux-premium-plan-featured border-primary/40 ring-1 ring-primary/15" : "border-white/10"}` }>
              {popular && <div className="flux-plan-badge-row"><span style={{ position: "static", display: "inline-flex", width: "fit-content", flex: "0 0 auto" }} className="flux-plan-ribbon">RECOMMENDED</span></div>}
              <div className="flux-plan-heading"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><Sparkles className="h-4 w-4" /></div><div className="flux-plan-heading-copy"><p className="text-xs font-bold tracking-[.22em] text-white/45">PREMIUM ACCESS</p><h3 className="mt-1 whitespace-nowrap text-lg font-black tracking-widest">{plan.label}</h3></div></div>
              <div className="flux-plan-price mt-8 flex items-end gap-2"><span className="font-sans text-[clamp(2.5rem,5.5vw,3.5rem)] font-black leading-none tracking-[-.055em]">{price}</span><span className="mb-2 text-xs text-white/40">/ {plan.duration.toLowerCase()}</span></div><p className="mt-4 text-xs leading-6 text-white/45">{description}</p><div className="my-5 h-px bg-white/10" />
              <ul className="flex-1 space-y-4">{FEATURES.map((feature) => <li key={feature} className="flex items-center gap-3 text-sm text-white/65"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Check className="h-3 w-3" /></span>{feature}</li>)}</ul>
              <button onClick={() => { if (!data) { toast.error("Pricing is still loading. Please try again."); return; } const selectedPrice = formatPrice(data.pricing, plan.field); const checkoutUrl = buildPlanCheckoutUrl(data.pricing.payment_links, plan.id, plan.label, plan.duration, selectedPrice); if (!checkoutUrl) { toast.error("Add a checkout or WhatsApp contact URL in Admin → Payments → Checkout Destination."); return; } window.open(checkoutUrl, "_blank", "noopener,noreferrer"); }} className={`flux-plan-cta mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${popular ? "flux-plan-cta-hot" : "flux-plan-cta-calm"}`}><ExternalLink className="h-4 w-4" /> BUY {plan.label} PREMIUM <ArrowRight className="h-4 w-4" /></button>
            </article>; })}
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


      {showTrialNotice && data?.app.free_trial_enabled && (
        <div className="fixed inset-0 z-[125] flex items-center justify-center bg-black/85 p-5 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="free-trial-notice-title">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-primary/25 bg-[#090909] p-6 shadow-[0_0_70px_rgba(255,115,0,.14)] sm:p-8">
            <button type="button" aria-label="Close notification" onClick={() => { setShowTrialNotice(false); try { window.sessionStorage.setItem("dragx.freeTrialNoticeSeen","1"); } catch {} }} className="absolute right-4 top-4 rounded-lg p-2 text-white/35 transition hover:bg-white/[.06] hover:text-white"><X className="h-4 w-4"/></button>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10"><Sparkles className="h-5 w-5 text-primary"/></div>
            <p className="mt-5 text-[9px] font-black tracking-[.25em] text-primary">YOUR SENSITIVITY TRIAL</p>
            <h2 id="free-trial-notice-title" className="mt-2 text-2xl font-black tracking-tight">Try DRAG X free.</h2>
            <p className="mt-3 text-sm leading-6 text-white/55">Your account may be eligible for free sensitivity calibrations. Start calibration to check your remaining trial allowance.</p>
            <Link to="/calibrate" onClick={() => { setShowTrialNotice(false); try { window.sessionStorage.setItem("dragx.freeTrialNoticeSeen","1"); } catch {} }} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-black tracking-widest text-black transition hover:brightness-110">USE FREE TRIAL <ArrowRight className="h-4 w-4"/></Link>
            <div className="mt-7 border-t border-white/10 pt-5">
              <p className="text-[10px] font-black tracking-[.2em] text-white/75">SUPPORT US!</p>
              <p className="mt-2 text-xs text-white/40">Join official channels for more updates.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {socialLinks.map((item) => { const platform=item.platform.toUpperCase(); const Icon=platform==="WHATSAPP"?MessageCircle:platform==="TELEGRAM"?Send:platform==="YOUTUBE"?Youtube:platform==="TIKTOK"?Music2:platform==="INSTAGRAM"?Instagram:platform==="FACEBOOK"?Facebook:platform==="X"?AtSign:platform==="DISCORD"?MessageSquare:Globe; return <a key={item.id} href={item.url} target="_blank" rel="noreferrer" aria-label={item.label||platform} title={item.label||platform} className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[.035] text-white/65 transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary"><Icon className="h-5 w-5"/></a>; })}
                {!socialLinks.length && <p className="text-[10px] text-white/25">Official channel links will appear here when configured by Admin.</p>}
              </div>
            </div>
          </div>
        </div>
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
