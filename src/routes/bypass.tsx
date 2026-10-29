import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, KeyRound, ShieldCheck, Users } from "lucide-react";
import { useEffect } from "react";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { LanguageMenu } from "@/lib/i18n";
import { publicConfigQuery } from "@/lib/public-config";

export const Route = createFileRoute("/bypass")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Bypass Premium — DRAG X" },
      { name: "description", content: "Choose how you want to continue with DRAG X bypass access." },
    ],
  }),
  component: BypassPage,
});

function BypassPage() {
  const navigate = useNavigate();
  const { data: config, isLoading } = useQuery(publicConfigQuery);

  useEffect(() => {
    if (!isLoading && config && !config.app.bypass_premium_enabled) {
      navigate({ to: "/premium", replace: true });
    }
  }, [config, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
          <Logo />
          <LanguageMenu />
        </header>
        <main className="mx-auto max-w-2xl px-4 py-24 text-center">
          <p className="text-xs font-medium tracking-[.3em] text-muted-foreground">LOADING ACCESS</p>
        </main>
      </div>
    );
  }

  if (!config?.app.bypass_premium_enabled) return null;

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
        <Logo />
        <LanguageMenu />
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-88px)] max-w-3xl items-center px-4 pb-16 pt-6">
        <section className="w-full">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/[.06] shadow-[0_0_55px_rgba(255,115,0,.13)]">
              <ShieldCheck className="h-7 w-7 text-primary" />
            </div>
            <p className="mt-7 text-[10px] font-bold tracking-[.38em] text-primary">DRAG X · BYPASS PREMIUM</p>
            <h1 className="display mt-3 text-3xl tracking-[.12em] text-white sm:text-5xl">HOW DO YOU WANT TO CONTINUE?</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
              Choose an access method below. If you already have a DRAG X access code, enter it directly. Otherwise, continue through the configured social-access route.
            </p>
          </div>

          <div className="mx-auto mt-9 grid max-w-2xl gap-4">
            <Panel className="border-white/10 bg-white/[.018] p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/[.07]">
                  <KeyRound className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold tracking-[.28em] text-primary">OPTION 01</p>
                  <h2 className="mt-1 text-lg font-bold text-white">Have an access code?</h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">Enter your existing DRAG X access code and continue directly to verification.</p>
                </div>
              </div>
              <NeonButton className="mt-5 w-full" onClick={() => navigate({ to: "/access-key" })}>
                ENTER ACCESS CODE
                <ArrowRight className="h-4 w-4" />
              </NeonButton>
            </Panel>

            <Panel className="border-white/10 bg-white/[.018] p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[.035]">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold tracking-[.28em] text-primary">OPTION 02</p>
                  <h2 className="mt-1 text-lg font-bold text-white">Continue to Social Access</h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">Follow the official WhatsApp and TikTok destinations and submit screenshots for verification. Once both tasks are verified, check those channels for the access key published by DRAG X; this website does not issue keys automatically.</p>
                </div>
              </div>
              <button type="button" className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-4 py-3 text-xs font-bold tracking-wider text-white transition hover:border-primary/30 hover:bg-primary/[.055]" onClick={() => navigate({ to: "/social-access" })}>
                CONTINUE TO SOCIAL ACCESS
                <ArrowRight className="h-4 w-4 text-primary" />
              </button>
            </Panel>
          </div>

          <Panel className="mx-auto mt-5 max-w-2xl border-primary/20 bg-primary/[.025] p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/[.07]">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold tracking-[.28em] text-primary">STAY CONNECTED</p>
                <h2 className="mt-1 text-lg font-bold text-white">Join the DRAG X WhatsApp Channel</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Get official announcements and updates. Joining the channel does not unlock Premium or replace a valid access entitlement.</p>
                <a
                  href="https://whatsapp.com/channel/0029VbCs2cuKLaHkOUWvHS16"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/[.08] px-4 py-3 text-xs font-bold tracking-wider text-white transition hover:bg-primary/[.14]"
                >
                  OPEN WHATSAPP CHANNEL
                  <ArrowRight className="h-4 w-4 text-primary" />
                </a>
              </div>
            </div>
          </Panel>
        </section>
      </main>
    </div>
  );
}
