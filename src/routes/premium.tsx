import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, KeyRound, LockKeyhole, MessageCircle, ShieldCheck, Sparkles, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/dx";
import { AppHeader } from "@/components/app-header";
import { PLANS, formatPrice, publicConfigQuery } from "@/lib/public-config";

export const Route = createFileRoute("/premium")({
  head: () => ({ meta: [{ title: "Premium — DRAG X" }, { name: "description", content: "Unlock advanced DRAG X Free Fire sensitivity calibration." }] }),
  component: PremiumPage,
});

const FEATURES = ["Device-aware calibration", "Hardware-specific sensitivity", "Personalized recommendations", "Advanced calibration feedback", "Automatic premium expiry"];
const BOT_URL = (import.meta.env.VITE_WHATSAPP_BOT_URL || "").replace(/\/$/, "");

function PremiumPage() {
  const { data, isLoading } = useQuery(publicConfigQuery);
  const [username, setUsername] = useState("");
  useEffect(() => { try { const value = window.localStorage.getItem("dragx.username") ?? window.sessionStorage.getItem("dragx.username") ?? ""; setUsername(value); window.sessionStorage.setItem("dragx.premiumIntent","1"); if (!window.sessionStorage.getItem("dragx.bypassNoticeSeen")) setShowBypassNotice(true); } catch {} }, []);
  const [showBypassNotice, setShowBypassNotice] = useState(false);
  const [purchasePlan, setPurchasePlan] = useState<(typeof PLANS)[number] | null>(null);
  const [purchasePhone, setPurchasePhone] = useState("");
  const [pairingCode, setPairingCode] = useState("");
  const [purchaseId, setPurchaseId] = useState("");
  const [purchaseBusy, setPurchaseBusy] = useState(false);
  const [purchaseError, setPurchaseError] = useState("");

  async function startPurchase(plan: (typeof PLANS)[number], price: string) {
    if (!BOT_URL) return toast.error("WhatsApp purchase service is not configured yet.");
    if (!data) return toast.error("Pricing is still loading. Please try again in a moment.");
    setPurchasePlan(plan);
    setPurchasePhone("");
    setPairingCode("");
    setPurchaseId("");
    setPurchaseError("");
  }

  async function createPurchasePairing() {
    if (!purchasePlan || !data) return;
    const phone = purchasePhone.replace(/\D/g, "");
    const amount = Number(data.pricing[purchasePlan.field]);
    if (!/^\d{8,15}$/.test(phone)) {
      setPurchaseError("Enter your WhatsApp number with country code, e.g. 2348012345678.");
      return;
    }
    setPurchaseBusy(true);
    setPurchaseError("");
    try {
      const response = await fetch(BOT_URL + "/purchase/pair", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          phone,
          plan: purchasePlan.id,
          amount,
          currency: data.pricing.currency_symbol,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to create pairing code.");
      setPairingCode(String(result.pairingCode || ""));
      setPurchaseId(String(result.purchaseId || ""));
    } catch (error) {
      setPurchaseError(error instanceof Error ? error.message : "Unable to create pairing code.");
    } finally {
      setPurchaseBusy(false);
    }
  }

  function closePurchase() {
    if (purchaseBusy) return;
    setPurchasePlan(null);
    setPurchasePhone("");
    setPairingCode("");
    setPurchaseId("");
    setPurchaseError("");
  }

  return (
    <div className="flux-premium relative min-h-screen overflow-hidden bg-[#050505] text-white">
      <div className="flux-premium-nanofield pointer-events-none fixed inset-0" aria-hidden="true"><div className="flux-premium-aurora flux-premium-aurora-one" /><div className="flux-premium-aurora flux-premium-aurora-two" /><div className="flux-premium-scan" /></div>
      <AppHeader />
      <main className="relative mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <section className="flux-premium-hero relative pt-10 sm:pt-16">
          <p className="text-sm font-semibold tracking-[.12em] text-white/55">Hi, <span className="text-primary">{username || "there"}</span></p>
          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[.06] px-4 py-2 text-[10px] font-semibold tracking-[.22em] text-primary"><Sparkles className="h-3.5 w-3.5" /> DRAG X PREMIUM</div>
          <p className="flux-premium-kicker mt-7 text-[9px] font-bold tracking-[.3em] text-white/35">PERSONALIZED ACCESS / SYSTEM ONLINE</p><h1 className="flux-premium-title mt-4 text-4xl font-black tracking-tight sm:text-6xl">Precision, <span className="text-primary">upgraded.</span></h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-white/55 sm:text-base">Unlock the full DRAG X calibration experience with device-aware recommendations built around your setup.</p>
        </section>
        <section className="mt-12 sm:mt-16">
          <div className="mb-6 flex items-end justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[.25em] text-primary">CHOOSE YOUR ACCESS</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Simple plans. Full calibration.</h2></div><div className="hidden items-center gap-2 text-xs text-white/40 sm:flex"><LockKeyhole className="h-3.5 w-3.5" /> Secure checkout</div></div>
          <div className="grid gap-5 md:grid-cols-2">
            {PLANS.map((plan) => { const price = data ? formatPrice(data.pricing, plan.field) : isLoading ? "…" : "—"; const popular = plan.id === "MONTHLY"; return <article key={plan.id} className={`flux-premium-plan group relative flex min-h-[430px] flex-col overflow-hidden rounded-3xl border bg-white/[.025] p-7 shadow-2xl backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:border-primary/40 sm:p-9 ${popular ? "border-primary/50 ring-1 ring-primary/20" : "border-white/10"}` }>
              {popular && <div className="absolute right-5 top-5 rounded-full bg-primary px-3 py-1 text-[9px] font-black tracking-[.16em] text-black">MOST POPULAR</div>}
              <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><Sparkles className="h-4 w-4" /></div><div><p className="text-xs font-bold tracking-[.22em] text-white/45">PREMIUM ACCESS</p><h3 className="mt-1 text-lg font-black tracking-widest">{plan.label}</h3></div></div>
              <div className="mt-8 flex items-end gap-2"><span className="text-5xl font-black tracking-tight">{price}</span><span className="mb-2 text-xs text-white/40">/ {plan.duration.toLowerCase()}</span></div><div className="my-7 h-px bg-white/10" />
              <ul className="flex-1 space-y-4">{FEATURES.map((feature) => <li key={feature} className="flex items-center gap-3 text-sm text-white/65"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Check className="h-3 w-3" /></span>{feature}</li>)}</ul>
              <button onClick={() => void startPurchase(plan, price)} className={`mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${popular ? "bg-primary text-black hover:brightness-110" : "border border-white/15 bg-white/[.05] text-white hover:border-primary/40 hover:bg-primary/10"}`}><MessageCircle className="h-4 w-4" /> Get Premium <ArrowRight className="h-4 w-4" /></button>
            </article>; })}
          </div>
        </section>
        <section className="mt-7 grid gap-4 sm:grid-cols-3">{[[ShieldCheck, "DEVICE-AWARE", "Calibration uses your device profile."], [LockKeyhole, "CONTROLLED ACCESS", "Premium activates only after confirmation."], [Check, "CLEAR EXPIRY", "Your access automatically expires when due."]].map(([Icon, title, copy]) => { const I = Icon as typeof ShieldCheck; return <div key={String(title)} className="rounded-2xl border border-white/8 bg-white/[.02] p-5"><I className="h-5 w-5 text-primary" /><p className="mt-4 text-[10px] font-black tracking-[.18em] text-white/55">{title as string}</p><p className="mt-2 text-xs leading-5 text-white/35">{copy as string}</p></div>; })}</section>
        {(data?.pricing.payment_instructions || data?.pricing.bank_details || data?.pricing.payment_links) && <section className="mt-10 rounded-3xl border border-white/10 bg-white/[.02] p-6 sm:p-8"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><LockKeyhole className="h-4 w-4" /></div><div><h2 className="text-sm font-bold tracking-widest">PAYMENT INFORMATION</h2><p className="mt-1 text-xs text-white/35">Follow the configured payment instructions after selecting a plan.</p></div></div><div className="mt-6 grid gap-5 md:grid-cols-2">{data?.pricing.payment_instructions && <div><p className="text-[10px] font-bold tracking-widest text-primary">INSTRUCTIONS</p><p className="mt-2 whitespace-pre-line text-sm leading-6 text-white/55">{data.pricing.payment_instructions}</p></div>}{data?.pricing.bank_details && <div><p className="text-[10px] font-bold tracking-widest text-primary">BANK / TRANSFER</p><p className="mt-2 whitespace-pre-line text-sm leading-6 text-white/55">{data.pricing.bank_details}</p></div>}{data?.pricing.payment_links && <div className="md:col-span-2"><p className="text-[10px] font-bold tracking-widest text-primary">PAYMENT LINKS</p><p className="mt-2 break-words whitespace-pre-line text-sm leading-6 text-white/55">{data.pricing.payment_links}</p></div>}</div></section>}
        <section id="bypass-premium-section" className="mt-14 flex flex-col items-center gap-4 border-t border-white/[.07] pt-10 text-center">
          <Link to="/bypass" className="group inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/[.06] px-7 py-4 text-xs font-black tracking-[.16em] text-primary transition hover:border-primary/70 hover:bg-primary/10"><KeyRound className="h-4 w-4" /> BYPASS PREMIUM <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
          <p className="max-w-lg text-xs leading-6 text-white/35">Can’t afford a Premium package right now? Complete the DRAG X WhatsApp and TikTok social tasks and submit screenshots for verification. After both tasks are verified, check the official WhatsApp channel or TikTok account for the access key published by DRAG X.</p>
        </section>
      {showBypassNotice && (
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
      {purchasePlan && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-5 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#0a0a0a] p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[9px] font-black tracking-[.22em] text-primary">WHATSAPP PREMIUM LINK</p>
                <h2 className="mt-2 text-2xl font-black">Connect to purchase</h2>
                <p className="mt-2 text-xs leading-5 text-white/40">Package: {purchasePlan.label} · {formatPrice(data!.pricing, purchasePlan.field)}</p>
              </div>
              <button type="button" onClick={closePurchase} className="rounded-xl p-2 text-white/30 hover:bg-white/[.04] hover:text-white"><X className="h-4 w-4" /></button>
            </div>

            {!pairingCode ? (
              <>
                <label className="mt-7 block text-[9px] font-black tracking-widest text-white/30">WHATSAPP NUMBER</label>
                <input
                  value={purchasePhone}
                  onChange={(e) => setPurchasePhone(e.target.value)}
                  placeholder="2348012345678"
                  inputMode="numeric"
                  autoFocus
                  className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/30 px-4 text-sm outline-none focus:border-primary/50"
                />
                <button
                  type="button"
                  disabled={purchaseBusy || purchasePhone.length < 8}
                  onClick={() => void createPurchasePairing()}
                  className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-xs font-black tracking-widest text-black disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Smartphone className="h-4 w-4" /> {purchaseBusy ? "CREATING CODE..." : "GET PAIRING CODE"}
                </button>
              </>
            ) : (
              <div className="mt-7 rounded-2xl border border-primary/20 bg-primary/[.05] p-6 text-center">
                <p className="text-[9px] font-black tracking-[.2em] text-primary">PAIRING CODE</p>
                <p className="mt-3 font-mono text-3xl font-black tracking-[.18em]">{pairingCode}</p>
                <p className="mt-5 text-xs leading-6 text-white/45">
                  On WhatsApp, open <strong className="text-white/70">Settings → Linked Devices → Link with phone number</strong> and enter this code.
                </p>
                <div className="mt-5 rounded-xl border border-white/8 bg-black/20 p-4 text-left">
                  <p className="text-[9px] font-black tracking-widest text-white/30">PURCHASE SESSION</p>
                  <p className="mt-2 font-mono text-xs text-primary">{purchaseId}</p>
                  <p className="mt-3 text-xs leading-5 text-white/35">
                    After WhatsApp connects, DRAG X will automatically send your selected {purchasePlan.label} package and exact amount to the DRAG X payment number.
                  </p>
                </div>
              </div>
            )}

            {purchaseError && <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/[.04] p-3 text-xs text-red-300">{purchaseError}</p>}
          </div>
        </div>
      )}
      </main>
    </div>
  );
}
