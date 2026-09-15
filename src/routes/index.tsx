import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Crosshair, Gauge, RefreshCw, Smartphone, Target, Zap } from "lucide-react";

import { DXBackground } from "@/components/DXBackground";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { LanguageMenu } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n";
import { publicConfigQuery } from "@/lib/public-config";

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
  const { t } = useI18n();

  return (
    <div className="relative min-h-screen">
      <DXBackground />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <LanguageMenu />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20">
        <section className="pt-8 pb-14 text-center sm:pt-16">
          <div className="flex justify-end">
            <Link to="/social-access"><NeonButton variant="outline" className="dx-glow-pulse text-xs">{t("cta.bypass")}</NeonButton></Link>
          </div>
          <p className="display mt-8 text-xs tracking-[0.4em] text-muted-foreground uppercase">{t("hero.kicker")}</p>
          <h1 className="display mt-4 text-4xl neon-text sm:text-6xl">DRAG X</h1>
          <p className="display mt-3 text-lg text-foreground sm:text-2xl">{t("hero.tagline")}</p>
          <p className="mx-auto mt-6 max-w-2xl text-muted-foreground">{t("hero.body")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/premium">
              <NeonButton>{t("cta.premium")}</NeonButton>
            </Link>
            <Link to="/calibrate">
              <NeonButton variant="outline">{t("cta.calibrate")}</NeonButton>
            </Link>
          </div>
        </section>

        <section>
          <h2 className="display mb-6 text-center text-2xl tracking-widest neon-text">{t("why.title")}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Smartphone, title: t("why.f1.title"), body: t("why.f1.body") },
            { icon: Gauge, title: t("why.f2.title"), body: t("why.f2.body") },
            { icon: Crosshair, title: t("why.f3.title"), body: t("why.f3.body") },
            { icon: RefreshCw, title: t("why.f4.title"), body: t("why.f4.body") },
            { icon: Zap, title: t("why.f5.title"), body: t("why.f5.body") },
            { icon: Target, title: t("why.f6.title"), body: t("why.f6.body") },
          ].map((f) => (
            <Panel key={f.title}>
              <f.icon className="h-6 w-6 text-primary" />
              <h2 className="display mt-3 text-sm tracking-widest">{f.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </Panel>
          ))}
          </div>
        </section>

        <section className="mt-14">
          <Panel>
            <h2 className="display text-lg tracking-widest">{t("how.title")}</h2>
            <ol className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              {[
                t("how.s1"), t("how.s2"), t("how.s3"), t("how.s4"), t("how.s5"), t("how.s6"),
              ].map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="display text-primary">{String(i + 1).padStart(2, "0")}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-xs text-muted-foreground">
              {t("disclaimer")}
            </p>
          </Panel>
        </section>
      </main>
    </div>
  );
}
