import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { MatrixRain } from "@/components/MatrixRain";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { PLATFORM_ACTION } from "@/lib/access-client";
import { LanguageMenu, useI18n } from "@/lib/i18n";
import { socialLinksQuery } from "@/lib/public-config";

export const Route = createFileRoute("/social-access")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Social Media Access — DRAG X" },
      {
        name: "description",
        content: "Join an official DRAG X channel to receive a premium access key for the calibration engine.",
      },
      { property: "og:title", content: "DRAG X Social Media Access" },
      { property: "og:description", content: "Follow an official DRAG X channel and unlock your access key." },
    ],
  }),
  component: SocialAccessPage,
});

const LOGO: Record<string, string> = {
  WHATSAPP: "🟢",
  TELEGRAM: "✈️",
  YOUTUBE: "▶️",
  TIKTOK: "🎵",
  INSTAGRAM: "📸",
  FACEBOOK: "📘",
  X: "✖️",
  DISCORD: "🎮",
  WEBSITE: "🌐",
  OTHER: "🔗",
};

function SocialAccessPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { data, isLoading } = useQuery(socialLinksQuery);
  const [verifying, setVerifying] = useState(false);
  const [seconds, setSeconds] = useState(10);

  useEffect(() => {
    if (!verifying) return;
    if (seconds <= 0) {
      navigate({ to: "/access-key" });
      return;
    }
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [verifying, seconds, navigate]);

  function open(url: string) {
    window.open(url, "_blank", "noopener,noreferrer");
    setVerifying(true);
  }

  return (
    <div className="relative min-h-screen">
      <MatrixRain />
      <header className="mx-auto flex max-w-4xl items-center justify-between px-4 py-5">
        <Logo />
        <LanguageMenu />
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-20">
        {verifying ? (
          <Panel className="text-center">
            <h1 className="display text-2xl tracking-widest neon-text">{t("social.verifying")}</h1>
            <div className="mt-6 h-2 w-full overflow-hidden rounded bg-secondary">
              <div
                className="h-full bg-primary transition-all duration-1000 ease-linear"
                style={{ width: `${((10 - seconds) / 10) * 100}%` }}
              />
            </div>
            <p className="mt-4 font-mono text-sm text-muted-foreground">{String(seconds).padStart(2, "0")}s</p>
          </Panel>
        ) : (
          <>
            <h1 className="display text-center text-3xl tracking-widest neon-text">{t("social.title")}</h1>
            <p className="mt-3 text-center text-sm text-muted-foreground">{t("social.body")}</p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {isLoading ? <Panel><p className="font-mono text-sm text-muted-foreground">LOADING…</p></Panel> : null}
              {(data ?? []).map((link) => (
                <Panel key={link.id} className="flex flex-col items-center text-center">
                  <span className="text-6xl leading-none" aria-hidden="true">
                    {LOGO[link.platform] ?? "🔗"}
                  </span>
                  <p className="display mt-4 text-lg tracking-widest neon-text">{link.label ?? link.platform}</p>
                  <NeonButton className="mt-4 w-full" onClick={() => open(link.url)}>
                    {link.action_text || PLATFORM_ACTION[link.platform] || "OPEN LINK"}
                  </NeonButton>
                </Panel>
              ))}
              {!isLoading && (data ?? []).length === 0 ? (
                <Panel className="sm:col-span-2 text-center">
                  <p className="text-sm text-muted-foreground">
                    No social channels have been published yet. Please check back shortly.
                  </p>
                </Panel>
              ) : null}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
