import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { LanguageMenu, useI18n } from "@/lib/i18n";
import { PLANS, formatPrice, publicConfigQuery } from "@/lib/public-config";

export const Route = createFileRoute("/premium")({
  head: () => ({
    meta: [
      { title: "Premium Plans — DRAG X" },
      { name: "description", content: "DRAG X premium calibration plans." },
    ],
  }),
  component: PremiumPage,
});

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

    window.open(
      `https://wa.me/${number}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Logo />
        <LanguageMenu />
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[10px] tracking-[.3em] text-muted-foreground">STEP 02</p>
          <h1 className="display mt-3 text-3xl tracking-widest neon-text">{t("premium.title")}</h1>
          <p className="mt-3 text-sm text-muted-foreground">{t("premium.subtitle")}</p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {PLANS.map((plan) => {
            const price = data ? formatPrice(data.pricing, plan.field) : isLoading ? "…" : "—";
            return (
              <Panel key={plan.id} className="flex flex-col text-center">
                <p className="display text-sm tracking-[.3em] text-primary">{plan.label}</p>
                <p className="display mt-3 text-3xl">{price}</p>
                <p className="text-xs text-muted-foreground">{plan.duration}</p>
                <ul className="mt-4 flex-1 space-y-1 text-left text-xs text-muted-foreground">
                  <li>✓ Device-aware calibration</li>
                  <li>✓ Hardware-specific sensitivity</li>
                  <li>✓ Calibration feedback</li>
                  <li>✓ Automatic expiry</li>
                </ul>
                <NeonButton className="mt-5 w-full" onClick={() => contact(plan, price)}>
                  {t("premium.buy")}
                </NeonButton>
              </Panel>
            );
          })}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {data?.pricing.payment_instructions ? (
            <Panel>
              <h2 className="display text-sm tracking-widest">{t("premium.instructions")}</h2>
              <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{data.pricing.payment_instructions}</p>
            </Panel>
          ) : null}
          {data?.pricing.bank_details ? (
            <Panel>
              <h2 className="display text-sm tracking-widest">{t("premium.bank")}</h2>
              <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{data.pricing.bank_details}</p>
            </Panel>
          ) : null}
          {data?.pricing.payment_links ? (
            <Panel className="sm:col-span-2">
              <h2 className="display text-sm tracking-widest">{t("premium.links")}</h2>
              <p className="mt-3 break-words whitespace-pre-line text-sm text-muted-foreground">{data.pricing.payment_links}</p>
            </Panel>
          ) : null}
        </div>

        <div className="mt-10 flex flex-col items-center gap-3">
          <Link to="/calibrate">
            <NeonButton className="min-w-64">
              CONTINUE TO CALIBRATION
              <ArrowRight className="h-4 w-4" />
            </NeonButton>
          </Link>
          <Link to="/access-key" className="text-xs text-muted-foreground transition hover:text-white">
            {t("cta.haveKey")}
          </Link>
        </div>
      </main>
    </div>
  );
}
