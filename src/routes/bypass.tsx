import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppHeader } from "@/components/app-header";
import { ArrowRight, KeyRound, ShieldCheck, Users } from "lucide-react";
import { NeonButton, Panel } from "@/components/dx";

export const Route = createFileRoute("/bypass")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Get a New Free Trial — DRAG X" },
      { name: "description", content: "Choose how you want to continue with DRAG X social access." },
    ],
  }),
  component: BypassPage,
});

function BypassPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto flex min-h-[calc(100vh-88px)] max-w-3xl items-center px-4 pb-16 pt-6">
        <section className="w-full">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/[.06] shadow-[0_0_55px_rgba(255,115,0,.13)]">
              <ShieldCheck className="h-7 w-7 text-primary" />
            </div>
            <p className="mt-7 text-[10px] font-bold tracking-[.38em] text-primary">DRAG X · FREE TRIAL ACCESS</p>
            <h1 className="display mt-3 text-3xl tracking-[.12em] text-white sm:text-5xl">GET A NEW FREE TRIAL</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
              Continue through the social-access steps, then enter your DRAG X access code.
            </p>
          </div>

          <div className="mx-auto mt-9 grid max-w-2xl gap-4">
            <Panel className="border-white/10 bg-white/[.018] p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[.035]">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold tracking-[.28em] text-primary">OPTION 01</p>
                  <h2 className="mt-1 text-lg font-bold text-white">Continue to Social Access</h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">Follow the official WhatsApp and TikTok destinations and submit screenshots for verification. Once both tasks are verified, check those channels for the access key published by DRAG X; this website does not issue keys automatically.</p>
                </div>
              </div>
              <button type="button" className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-4 py-3 text-xs font-bold tracking-wider text-white transition hover:border-primary/30 hover:bg-primary/[.055]" onClick={() => navigate({ to: "/social-access" })}>
                CONTINUE TO SOCIAL ACCESS
                <ArrowRight className="h-4 w-4 text-primary" />
              </button>
            </Panel>

            <Panel className="border-white/10 bg-white/[.018] p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/[.07]">
                  <KeyRound className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold tracking-[.28em] text-primary">OPTION 02</p>
                  <h2 className="mt-1 text-lg font-bold text-white">Have an access code?</h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">Continue to the social tasks first, or skip them and enter your access code on the next screen.</p>
                </div>
              </div>
              <NeonButton className="mt-5 w-full" onClick={() => navigate({ to: "/social-access" })}>
                ENTER ACCESS CODE
                <ArrowRight className="h-4 w-4" />
              </NeonButton>
            </Panel>
          </div>
        </section>
      </main>
    </div>
  );
}
