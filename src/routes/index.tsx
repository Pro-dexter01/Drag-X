import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Cpu, Gauge, ShieldCheck, Target } from "lucide-react";

import { MatrixRain } from "@/components/MatrixRain";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { PLANS, formatPrice, publicConfigQuery } from "@/lib/public-config";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DRAG X — Precision Sensitivity Calibration for Free Fire" },
      {
        name: "description",
        content:
          "DRAG X is a premium, device-aware Free Fire sensitivity calibration platform. Hardware analysis, performance classification and personalised aim configuration.",
      },
      { property: "og:title", content: "DRAG X — Precision Sensitivity Calibration" },
      {
        property: "og:description",
        content: "Device-optimized Free Fire sensitivity, generated from real hardware analysis.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { data } = useQuery(publicConfigQuery);

  return (
    <div className="relative min-h-screen">
      <MatrixRain variant="green" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link to="/premium" className="display text-xs tracking-widest text-primary uppercase">
            Premium
          </Link>
          <Link
            to="/admin/login"
            className="display rounded-md border border-border px-3 py-2 text-[11px] tracking-widest text-muted-foreground uppercase hover:text-primary"
          >
            Admin Login
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20">
        <section className="pt-10 pb-14 text-center sm:pt-20">
          <p className="display text-xs tracking-[0.4em] text-muted-foreground uppercase">Premium access only</p>
          <h1 className="display mt-4 text-5xl neon-text sm:text-7xl">DRAG X</h1>
          <p className="display mt-3 text-sm tracking-[0.35em] text-primary/90 uppercase sm:text-base">
            {data?.app.tagline ?? "PRECISION SENSITIVITY CALIBRATION"}
          </p>
          <p className="mx-auto mt-6 max-w-xl text-muted-foreground">
            DEVICE-OPTIMIZED FREE FIRE SENSITIVITY. Your phone's hardware profile is analysed, classified and mapped to a
            personalised aim configuration by the DRAG X calibration engine.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/premium">
              <NeonButton>Get Premium</NeonButton>
            </Link>
            <Link to="/calibrate">
              <NeonButton variant="outline">Open Calibrator</NeonButton>
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Cpu, title: "HARDWARE ANALYSIS", body: "Chipset, RAM, refresh rate and touch sampling are normalised into one internal device profile." },
            { icon: Gauge, title: "PERFORMANCE CLASS", body: "Every device is classified ENTRY to FLAGSHIP from its full hardware profile, not RAM alone." },
            { icon: Target, title: "CALIBRATION ENGINE", body: "Deterministic, versioned sensitivity mapping. Different hardware produces different results." },
            { icon: ShieldCheck, title: "SERVER VERIFIED", body: "Premium access and expiry are enforced by the backend on every protected calibration." },
          ].map((f) => (
            <Panel key={f.title}>
              <f.icon className="h-6 w-6 text-primary" />
              <h2 className="display mt-3 text-sm tracking-widest">{f.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </Panel>
          ))}
        </section>

        <section className="mt-14">
          <h2 className="display text-center text-2xl tracking-widest neon-text">PREMIUM PLANS</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {PLANS.map((plan) => (
              <Panel key={plan.id} className="text-center">
                <p className="display text-sm tracking-[0.3em] text-primary">{plan.label}</p>
                <p className="display mt-3 text-3xl">
                  {data ? formatPrice(data.pricing, plan.field) : "—"}
                </p>
                <p className="mt-1 text-xs tracking-widest text-muted-foreground">{plan.duration}</p>
                <Link to="/premium" className="mt-5 block">
                  <NeonButton className="w-full" variant="outline">
                    Buy Now
                  </NeonButton>
                </Link>
              </Panel>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Prices are managed by the DRAG X admin and read live from the backend.
          </p>
        </section>

        <section className="mt-14">
          <Panel>
            <h2 className="display text-lg tracking-widest">HOW ACCESS WORKS</h2>
            <ol className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              {[
                "Select a premium plan",
                "Send the purchase request on WhatsApp",
                "Complete payment with the admin",
                "Admin confirms your payment",
                "Premium is activated on the backend",
                "Calibrate your device and get your sensitivity",
              ].map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="display text-primary">{String(i + 1).padStart(2, "0")}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-xs text-muted-foreground">
              DRAG X provides device-optimized calibration and hardware-aware sensitivity. It does not guarantee headshots,
              one-taps or FPS increases, and it does not modify the game.
            </p>
          </Panel>
        </section>
      </main>
    </div>
  );
}
