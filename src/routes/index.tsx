import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Gauge, ShieldCheck, Sparkles } from "lucide-react";
import { Logo, NeonButton } from "@/components/dx";
import { LanguageMenu, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DRAG X — Precision Sensitivity Calibration for Free Fire" },
      { name: "description", content: "A premium, device-aware Free Fire sensitivity calibration experience." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen overflow-hidden bg-black text-white">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <LanguageMenu />
      </header>

      <main className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <section className="relative flex min-h-[78vh] items-center justify-center py-12 sm:py-16">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/[.08] blur-[120px]" />
          <div className="relative mx-auto max-w-4xl text-center">
            <div className="mx-auto mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.035] px-4 py-2 text-[10px] font-medium tracking-[.28em] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_14px_var(--color-neon)]" />
              DEVICE-AWARE CALIBRATION
            </div>

            <h1 className="display text-5xl leading-[.9] tracking-tight sm:text-7xl md:text-8xl lg:text-9xl">
              YOUR DEVICE.
              <br />
              <span className="neon-text">YOUR PRECISION.</span>
            </h1>

            <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              {t("hero.body")}
            </p>

            <div className="mt-9 flex justify-center">
              <Link to="/username">
                <NeonButton className="min-w-56 px-8 py-4 text-sm tracking-[.18em]">
                  START CALIBRATION
                  <ArrowRight className="h-4 w-4" />
                </NeonButton>
              </Link>
            </div>

            <div className="mx-auto mt-12 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
              <Feature icon={Gauge} title="Adaptive" body="Built around your device profile and play setup." />
              <Feature icon={ShieldCheck} title="Verified" body="Hardware data is resolved internally whenever available." />
              <Feature icon={Sparkles} title="Personal" body="A calibration generated specifically for your setup." />
            </div>

            <div className="mx-auto mt-8 flex max-w-2xl flex-wrap justify-center gap-x-6 gap-y-2 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-primary" />Six sensitivity values</span>
              <span className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-primary" />Recommended settings</span>
              <span className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-primary" />Device-specific results</span>
            </div>

            <p className="mt-10 text-[9px] tracking-[.3em] text-white/20">DRAG X • PRODUCTION BUILD</p>
          </div>
        </section>
      </main>
    </div>
  );
}

function Feature({ icon: Icon, title, body }: { icon: any; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5 backdrop-blur-sm">
      <Icon className="h-4 w-4 text-primary" />
      <p className="display mt-5 text-sm tracking-wider">{title}</p>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">{body}</p>
    </div>
  );
}
