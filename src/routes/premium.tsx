import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { DXBackground } from "@/components/DXBackground";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { LanguageMenu, useI18n } from "@/lib/i18n";
import { PLANS, formatPrice, publicConfigQuery } from "@/lib/public-config";

export const Route = createFileRoute("/premium")({
  head: () => ({
    meta: [
      { title: "Premium Plans — DRAG X Sensitivity Calibration" },
      {
        name: "description",
        content:
          "Daily, weekly and monthly DRAG X premium access. Pay on WhatsApp and receive an access key that unlocks the calibration engine.",
      },
      { property: "og:title", content: "DRAG X Premium Plans" },
      { property: "og:description", content: "Unlock the DRAG X device calibration engine with premium access." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: PremiumPage,
});

function PremiumPage() {
  const { data, isLoading } = useQuery(publicConfigQuery);
  const { t } = useI18n();

  function contact(plan: string, price: string) {
    const number = data?.pricing.whatsapp_number ?? "";
    if (!number) {
      toast.error("The admin has not published a purchase contact yet. Please try again later.");
      return;
    }
    const message = `DRAG X — I want the ${plan} premium plan (${price}). Please send my access key after payment.`;
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="relative min-h-screen">
      <DXBackground />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Logo />
        <LanguageMenu />
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20">
        <div className="flex justify-end">
          <Link to="/social-access">
            <NeonButton variant="outline" className="text-xs">
              {t("cta.bypass")}
            </NeonButton>
          </Link>
        </div>

        <h1 className="display mt-4 text-center text-3xl tracking-widest neon-text sm:text-4xl">{t("premium.title")}</h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">{t("premium.subtitle")}</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {PLANS.map((plan) => {
            const price = data ? formatPrice(data.pricing, plan.field) : isLoading ? "…" : "—";
            return (
              <Panel key={plan.id} className="flex flex-col text-center">
                <p className="display text-sm tracking-[0.3em] text-primary">{plan.label}</p>
                <p className="display mt-3 text-3xl">{price}</p>
                <p className="mt-1 text-xs tracking-widest text-muted-foreground">{plan.duration}</p>
                <ul className="mt-4 flex-1 space-y-1 text-left text-xs text-muted-foreground">
                  <li>✓ Full device calibration engine</li>
                  <li>✓ Hardware-aware sensitivity profiles</li>
                  <li>✓ Calibration testing and refinement</li>
                  <li>✓ Access locks automatically when the plan ends</li>
                </ul>
                <NeonButton className="mt-5 w-full" onClick={() => contact(plan.label, price)}>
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
              <p className="mt-3 text-sm whitespace-pre-line text-muted-foreground">{data.pricing.payment_instructions}</p>
            </Panel>
          ) : null}
          {data?.pricing.bank_details ? (
            <Panel>
              <h2 className="display text-sm tracking-widest">{t("premium.bank")}</h2>
              <p className="mt-3 text-sm whitespace-pre-line text-muted-foreground">{data.pricing.bank_details}</p>
            </Panel>
          ) : null}
          {data?.pricing.payment_links ? (
            <Panel className="sm:col-span-2">
              <h2 className="display text-sm tracking-widest">{t("premium.links")}</h2>
              <p className="mt-3 text-sm break-words whitespace-pre-line text-muted-foreground">
                {data.pricing.payment_links}
              </p>
            </Panel>
          ) : null}
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/access-key">
            <NeonButton variant="outline">{t("cta.haveKey")}</NeonButton>
          </Link>
          <Link to="/calibrate">
            <NeonButton variant="ghost">{t("cta.calibrate")}</NeonButton>
          </Link>
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          DRAG X provides device-optimized calibration and hardware-aware sensitivity. It does not guarantee headshots,
          one-taps or FPS increases, and it does not modify the game.
        </p>
      </main>
    </div>
  );
}
