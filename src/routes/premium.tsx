import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, KeyRound, LockKeyhole, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Logo, NeonButton } from "@/components/dx";
import { LanguageMenu, useI18n } from "@/lib/i18n";
import { PLANS, formatPrice, publicConfigQuery } from "@/lib/public-config";

export const Route = createFileRoute("/premium")({
  head: () => ({
    meta: [
      { title: "Premium — DRAG X" },
      { name: "description", content: "Unlock advanced DRAG X Free Fire sensitivity calibration." },
    ],
  }),
  component: PremiumPage,
});

const FEATURES = [
  "Device-aware calibration",
  "Hardware-specific sensitivity",
  "Personalized recommendations",
  "Advanced calibration feedback",
  "Automatic premium expiry",
];

function PremiumPage() {
  const { data, isLoading } = useQuery(publicConfigQuery);
  const { t } = useI18n();

  function contact(plan: (typeof PLANS)[number], price: string) {
    const number = data?.pricing.whatsapp_number ?? "";
    if (!number) return toast.error("Purchase contact is not configured yet.");
    const message = (data?.pricing.purchase_message || "DRAG X — I want the {plan} premium plan ({price}). Please send my payment instructions.")
      .replaceAll("{plan}", plan.label)
      .replaceAll("{price}", price)
      .replaceAll("{user}", "DRAG X user")
      .replaceAll("{duration}", plan.duration);
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[#050505] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,92,0,.14),transparent_34%)]" />
      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <LanguageMenu />
      </header>

      <main className="relative mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <section className="mx-auto max-w-3xl pt-10 text-center sm:pt-16">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[.06] px-4 py-2 text-[10px] font-semibold tracking-[.22em] text-primary">
            <Sparkles className="h-3.5 w-3.5" /> DRAG X PREMIUM
          </div>
          <h1 className="mt-6 text-4xl font-black tracking-tight sm:text-6xl">
            Precision, <span className="text-primary">upgraded.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/55 sm:text-base">
            Unlock the full DRAG X calibration experience with device-aware recommendations built around your setup.
          </p>
        </section>

        <section className="mt-12 sm:mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold tracking-[.25em] text-primary">CHOOSE YOUR ACCESS</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Simple plans. Full calibration.</h2>
            </div>
            <div className="hidden items-center gap-2 text-xs text-white/40 sm:flex"><LockKeyhole className="h-3.5 w-3.5" /> Secure checkout</div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {PLANS.map((plan) => {
              const price = data ? formatPrice(data.pricing, plan.field) : isLoading ? "…" : "—";
              const popular = plan.id === "MONTHLY";
              return (
                <article
                  key={plan.id}
                  className={`relative flex min-h-[430px] flex-col overflow-hidden rounded-3xl border bg-white/[.025] p-7 shadow-2xl backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-primary/40 sm:p-9 ${popular ? "border-primary/50 ring-1 ring-primary/20" : "border-white/10"}`}
                >
                  {popular && <div className="absolute right-5 top-5 rounded-full bg-primary px-3 py-1 text-[9px] font-black tracking-[.16em] text-black">MOST POPULAR</div>}
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary"><Sparkles className="h-4 w-4" /></div>
                    <div><p className="text-xs font-bold tracking-[.22em] text-white/45">PREMIUM ACCESS</p><h3 className="mt-1 text-lg font-black tracking-widest">{plan.label}</h3></div>
                  </div>
                  <div className="mt-8 flex items-end gap-2"><span className="text-5xl font-black tracking-tight">{price}</span><span className="mb-2 text-xs text-white/40">/ {plan.duration.toLowerCase()}</span></div>
                  <div className="my-7 h-px bg-white/10" />
                  <ul className="flex-1 space-y-4">{FEATURES.map((feature) => <li key={feature} className="flex items-center gap-3 text-sm text-white/65"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Check className="h-3 w-3" /></span>{feature}</li>)}</ul>
                  <button onClick={() => contact(plan, price)} className={`mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${popular ? "bg-primary text-black hover:brightness-110" : "border border-white/15 bg-white/[.05] text-white hover:border-primary/40 hover:bg-primary/10"}`}>
                    <MessageCircle className="h-4 w-4" /> Get Premium <ArrowRight className="h-4 w-4" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-7 grid gap-4 sm:grid-cols-3">
          {[
            [ShieldCheck, "DEVICE-AWARE", "Calibration uses your device profile."],
            [LockKeyhole, "CONTROLLED ACCESS", "Premium activates only after confirmation."],
            [Check, "CLEAR EXPIRY", "Your access automatically expires when due."],
          ].map(([Icon, title, copy]) => {
            const I = Icon as typeof ShieldCheck;
            return <div key={String(title)} className="rounded-2xl border border-white/8 bg-white/[.02] p-5"><I className="h-5 w-5 text-primary" /><p className="mt-4 text-[10px] font-black tracking-[.18em] text-white/55">{title as string}</p><p className="mt-2 text-xs leading-5 text-white/35">{copy as string}</p></div>;
          })}
        </section>

        {(data?.pricing.payment_instructions || data?.pricing.bank_details || data?.pricing.payment_links) && (
          <section className="mt-10 rounded-3xl border border-white/10 bg-white/[.02] p-6 sm:p-8">
            <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><LockKeyhole className="h-4 w-4" /></div><div><h2 className="text-sm font-bold tracking-widest">PAYMENT INFORMATION</h2><p className="mt-1 text-xs text-white/35">Follow the configured payment instructions after selecting a plan.</p></div></div>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {data?.pricing.payment_instructions && <div><p className="text-[10px] font-bold tracking-widest text-primary">INSTRUCTIONS</p><p className="mt-2 whitespace-pre-line text-sm leading-6 text-white/55">{data.pricing.payment_instructions}</p></div>}
              {data?.pricing.bank_details && <div><p className="text-[10px] font-bold tracking-widest text-primary">BANK / TRANSFER</p><p className="mt-2 whitespace-pre-line text-sm leading-6 text-white/55">{data.pricing.bank_details}</p></div>}
              {data?.pricing.payment_links && <div className="md:col-span-2"><p className="text-[10px] font-bold tracking-widest text-primary">PAYMENT LINKS</p><p className="mt-2 break-words whitespace-pre-line text-sm leading-6 text-white/55">{data.pricing.payment_links}</p></div>}
            </div>
          </section>
        )}

        <section className="mt-10 flex flex-col items-center gap-4 text-center">
          {data?.app.bypass_premium_enabled && <Link to="/social-access" className="group inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[.04] px-5 py-3 text-xs font-semibold tracking-wide text-white/55 transition hover:border-primary/50 hover:text-white"><KeyRound className="h-4 w-4 text-primary" /> HAVE AN ACCESS KEY? <span className="font-bold text-primary">UNLOCK</span></Link>}
          <Link to="/calibrate"><NeonButton className="min-w-64">{t("premium.continue") || "CONTINUE TO CALIBRATION"}<ArrowRight className="h-4 w-4" /></NeonButton></Link>
        </section>
      </main>
    </div>
  );
}
