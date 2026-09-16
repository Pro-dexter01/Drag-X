import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Gauge, LockKeyhole, Sparkles } from "lucide-react";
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
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] bg-[radial-gradient(circle_at_50%_30%,rgba(255,112,0,.12),transparent_38%)]" />
        <div className="pointer-events-none absolute left-1/2 top-36 h-px w-[72%] -translate-x-1/2 bg-gradient-to-r from-transparent via-primary/25 to-transparent" />

        <section className="relative mx-auto flex min-h-[calc(100vh-96px)] max-w-7xl items-center px-5 pb-20 pt-8 sm:px-8 lg:pb-24">
          <div className="grid w-full items-center gap-16 lg:grid-cols-[1.05fr_.95fr] lg:gap-20">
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
                {t("hero.body")} Get a device-aware sensitivity setup tuned around your hardware, refresh rate and play style.
              </p>

              <div className="mt-10">
                <Link to="/username" className="inline-flex">
                  <NeonButton className="group min-w-64 px-8 py-4 text-[11px] tracking-[.2em]">
                    START CALIBRATION
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </NeonButton>
                </Link>
              </div>

              <div className="mt-12 grid max-w-2xl grid-cols-3 border-y border-white/[.07]">
                <Metric icon={Gauge} value="DEVICE" label="AWARE" />
                <Metric icon={Sparkles} value="6" label="VALUES" />
                <Metric icon={Check} value="SETUP" label="RECOMMENDED" />
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[430px] lg:ml-auto">
              <div className="absolute -inset-12 rounded-full bg-primary/[.07] blur-3xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#090909]/95 p-2 shadow-2xl shadow-black/70 backdrop-blur-xl">
                <div className="rounded-[1.55rem] border border-white/[.07] bg-[#0c0c0c] p-6 sm:p-8">
                  <div className="flex items-center justify-between border-b border-white/[.07] pb-6">
                    <div>
                      <p className="text-[9px] tracking-[.25em] text-white/30">DRAG X</p>
                      <p className="display mt-2 text-xl tracking-wider">CALIBRATION ENGINE</p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10">
                      <Gauge className="h-4 w-4 text-primary" />
                    </div>
                  </div>

                  <div className="mt-7 space-y-3">
                    <DataRow label="DEVICE PROFILE" value="AUTO RESOLVED" />
                    <DataRow label="HARDWARE" value="ANALYZED" />
                    <DataRow label="SENSITIVITY" value="ADAPTIVE" />
                    <DataRow label="OUTPUT" value="PERSONAL" />
                  </div>

                  <div className="mt-7 rounded-2xl border border-primary/15 bg-primary/[.045] p-5">
                    <div className="flex items-start gap-3">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <div>
                        <p className="text-[10px] font-medium tracking-[.15em] text-white/70">BUILT FOR YOUR DEVICE</p>
                        <p className="mt-2 text-xs leading-5 text-white/35">The calibration flow uses the device information available to the system instead of giving everyone the same numbers.</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 flex items-center justify-between text-[9px] tracking-[.16em] text-white/25">
                    <span>NO ACCOUNT REQUIRED</span>
                    <span className="flex items-center gap-1.5"><LockKeyhole className="h-3 w-3" />PRIVATE SESSION</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function Metric({ icon: Icon, value, label }: { icon: any; value: string; label: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-5 first:pl-0">
      <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
      <div>
        <p className="text-[9px] font-medium tracking-[.16em] text-white/65">{value}</p>
        <p className="mt-1 text-[8px] tracking-[.16em] text-white/25">{label}</p>
      </div>
    </div>
  );
}

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/[.06] bg-white/[.018] px-4 py-3.5">
      <span className="text-[8px] tracking-[.18em] text-white/25">{label}</span>
      <span className="text-[9px] tracking-[.14em] text-white/55">{value}</span>
    </div>
  );
}
