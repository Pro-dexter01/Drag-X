import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronRight, Gauge, LockKeyhole, Sparkles } from "lucide-react";
import { Logo, NeonButton } from "@/components/dx";
import { LanguageMenu, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DRAG X — Free Fire Sensitivity Calibration" },
      { name: "description", content: "Device-aware Free Fire sensitivity calibration built for precision." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen overflow-hidden bg-[#050505] text-white selection:bg-primary/30">
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8 lg:py-8">
        <Logo />
        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-2 text-[9px] font-medium tracking-[.22em] text-white/35 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_12px_var(--color-neon)]" />
            CALIBRATION ONLINE
          </div>
          <LanguageMenu />
        </div>
      </header>

      <main className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[720px] bg-[radial-gradient(circle_at_50%_32%,rgba(255,112,0,.13),transparent_35%)]" />
        <div className="pointer-events-none absolute left-1/2 top-44 h-[1px] w-[70%] -translate-x-1/2 bg-gradient-to-r from-transparent via-primary/30 to-transparent" />

        <section className="relative mx-auto flex min-h-[calc(100vh-96px)] max-w-7xl items-center px-5 pb-20 pt-10 sm:px-8 lg:pb-24">
          <div className="grid w-full items-center gap-14 lg:grid-cols-[1.15fr_.85fr] lg:gap-20">
            <div className="max-w-3xl">
              <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[.035] px-3.5 py-2 text-[9px] tracking-[.24em] text-white/45 backdrop-blur-xl">
                <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_14px_var(--color-neon)]" />
                FREE FIRE · PRECISION SYSTEM
              </div>

              <h1 className="display text-[clamp(3.7rem,8vw,7.8rem)] font-semibold leading-[.82] tracking-[-.055em]">
                CALIBRATE
                <br />
                <span className="neon-text">YOUR AIM.</span>
              </h1>

              <p className="mt-8 max-w-xl text-sm leading-7 text-white/50 sm:text-base sm:leading-8">
                {t("hero.body")} Built to turn your device profile into a clean, controlled sensitivity setup for the way you actually play.
              </p>

              <div className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <Link to="/username">
                  <NeonButton className="group min-w-60 px-8 py-4 text-[11px] tracking-[.2em]">
                    START CALIBRATION
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </NeonButton>
                </Link>
                <span className="text-[10px] tracking-[.12em] text-white/25">NO ACCOUNT REQUIRED</span>
              </div>

              <div className="mt-14 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-6 text-[10px] tracking-[.12em] text-white/35">
                <span className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-primary" />DEVICE AWARE</span>
                <span className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-primary" />6 VALUES</span>
                <span className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-primary" />RECOMMENDED SETTINGS</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:ml-auto">
              <div className="absolute -inset-10 rounded-full bg-primary/[.07] blur-3xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#0a0a0a]/90 p-2 shadow-2xl shadow-black/60 backdrop-blur-xl">
                <div className="rounded-[1.55rem] border border-white/[.07] bg-[#0d0d0d] p-6 sm:p-7">
                  <div className="flex items-center justify-between border-b border-white/[.07] pb-5">
                    <div>
                      <p className="text-[9px] tracking-[.25em] text-white/30">DRAG X SYSTEM</p>
                      <p className="display mt-2 text-lg tracking-wider">READY TO CALIBRATE</p>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/10">
                      <Gauge className="h-4 w-4 text-primary" />
                    </div>
                  </div>

                  <div className="mt-6 space-y-3">
                    <MiniRow label="DEVICE PROFILE" value="AUTO RESOLVED" />
                    <MiniRow label="PLAY STYLE" value="PRECISION" />
                    <MiniRow label="SENSITIVITY" value="ADAPTIVE" />
                  </div>

                  <div className="mt-6 rounded-2xl border border-primary/15 bg-primary/[.045] p-5">
                    <div className="flex items-start gap-3">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <div>
                        <p className="text-[10px] font-medium tracking-[.15em] text-white/70">PERSONAL CALIBRATION</p>
                        <p className="mt-2 text-xs leading-5 text-white/35">Your setup is generated from the device information available to the system.</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between text-[9px] tracking-[.16em] text-white/25">
                    <span>SECURE SESSION</span>
                    <span className="flex items-center gap-1.5"><LockKeyhole className="h-3 w-3" />PRIVATE</span>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-2xl border border-white/10 bg-[#0b0b0b]/95 px-4 py-3 shadow-xl backdrop-blur-xl sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[.05]"><ChevronRight className="h-4 w-4 text-primary" /></div>
                <div><p className="text-[8px] tracking-[.2em] text-white/25">NEXT</p><p className="mt-1 text-[10px] text-white/60">USERNAME</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-white/[.06] bg-white/[.018]">
          <div className="mx-auto grid max-w-7xl gap-px bg-white/[.06] px-5 sm:grid-cols-3 sm:px-8">
            <Info title="ADAPTIVE" body="Built around the hardware profile behind your device." icon={Gauge} />
            <Info title="CONTROLLED" body="Designed for clean drag movement instead of random numbers." icon={Check} />
            <Info title="PERSONAL" body="One calibration flow for your own setup and play style." icon={Sparkles} />
          </div>
        </section>
      </main>
    </div>
  );
}

function MiniRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/[.06] bg-white/[.018] px-4 py-3">
      <span className="text-[8px] tracking-[.18em] text-white/25">{label}</span>
      <span className="text-[9px] tracking-[.14em] text-white/55">{value}</span>
    </div>
  );
}

function Info({ title, body, icon: Icon }: { title: string; body: string; icon: any }) {
  return (
    <div className="bg-[#080808] px-6 py-8 sm:px-8">
      <Icon className="h-4 w-4 text-primary" />
      <p className="display mt-5 text-sm tracking-[.18em]">{title}</p>
      <p className="mt-2 max-w-sm text-xs leading-5 text-white/30">{body}</p>
    </div>
  );
}
