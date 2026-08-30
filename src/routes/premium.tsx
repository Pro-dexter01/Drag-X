import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { MatrixRain } from "@/components/MatrixRain";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { PLANS, formatPrice, publicConfigQuery } from "@/lib/public-config";
import { startPurchase } from "@/lib/user.functions";

export const Route = createFileRoute("/premium")({
  head: () => ({
    meta: [
      { title: "Premium Plans — DRAG X Sensitivity Calibration" },
      {
        name: "description",
        content: "Daily, weekly and monthly DRAG X premium access. Purchase on WhatsApp; access is activated after the admin confirms payment.",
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
  const buy = useServerFn(startPurchase);
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);

  async function onBuy(plan: "DAILY" | "WEEKLY" | "MONTHLY") {
    setBusy(plan);
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        toast.info("Sign in first so your premium access can be linked to your account.");
        navigate({ to: "/auth" });
        return;
      }
      const res = await buy({ data: { plan } });
      if (!res.whatsappUrl) {
        toast.error("The admin has not configured a WhatsApp purchase destination yet.");
        return;
      }
      window.open(res.whatsappUrl, "_blank", "noopener,noreferrer");
      toast.success("Purchase request recorded. Premium activates once the admin confirms your payment.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start the purchase.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="relative min-h-screen">
      <MatrixRain variant="green" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Logo />
        <Link to="/calibrate" className="display text-xs tracking-widest text-primary uppercase">
          Calibrator
        </Link>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20">
        <h1 className="display text-center text-3xl tracking-widest neon-text sm:text-4xl">PREMIUM ACCESS</h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          DRAG X is a premium calibration platform. Access is granted by the admin after payment is confirmed.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {PLANS.map((plan) => (
            <Panel key={plan.id} className="flex flex-col text-center">
              <p className="display text-sm tracking-[0.3em] text-primary">{plan.label}</p>
              <p className="display mt-3 text-3xl">{data ? formatPrice(data.pricing, plan.field) : isLoading ? "…" : "—"}</p>
              <p className="mt-1 text-xs tracking-widest text-muted-foreground">{plan.duration}</p>
              <ul className="mt-4 flex-1 space-y-1 text-left text-xs text-muted-foreground">
                <li>✓ Full device calibration engine</li>
                <li>✓ Hardware-aware sensitivity profiles</li>
                <li>✓ FPS + aim precision recommendation</li>
                <li>✓ Refinement from your own feedback</li>
              </ul>
              <NeonButton className="mt-5 w-full" disabled={busy !== null} onClick={() => onBuy(plan.id)}>
                {busy === plan.id ? "Opening…" : "Buy Now"}
              </NeonButton>
            </Panel>
          ))}
        </div>

        {data?.pricing.payment_instructions ? (
          <Panel className="mt-8">
            <h2 className="display text-sm tracking-widest">PAYMENT INSTRUCTIONS</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{data.pricing.payment_instructions}</p>
          </Panel>
        ) : null}

        {data && !data.pricing.whatsapp_configured ? (
          <Panel className="mt-8">
            <p className="text-sm text-destructive">
              The purchase destination has not been configured by the admin yet, so Buy Now cannot open a chat.
            </p>
          </Panel>
        ) : null}

        <Panel className="mt-8">
          <p className="text-xs text-muted-foreground">
            Clicking Buy Now records a pending purchase request and opens WhatsApp. It does not activate premium and it is
            not a payment confirmation. Premium starts only when the admin confirms your payment, and expiry is calculated
            on the backend.
          </p>
        </Panel>
      </main>
    </div>
  );
}
