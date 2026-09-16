import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Gauge, LockKeyhole, ScanLine, Smartphone, Sparkles, Target, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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

function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`dx-reveal ${visible ? "dx-reveal-visible" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function Landing() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen overflow-hidden bg-[#050505] text-white selection:bg-primary/30">
      <header className="relative z-30 mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8 lg:py-8">
        <Logo />
        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-2 text-[9px] font-medium tracking-[.22em] text-white/35 sm:flex">
            <span className="dx-pulse h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_12px_var(--color-neon)]" />
            CALIBRATION ONLINE
          </div>
          <LanguageMenu />
        </div>
      </header>

      <main className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[900px] bg-[radial-gradient(circle_at_50%_18%,rgba(255,112,0,.14),transparent_40%)]" />
        <div className="pointer-events-none absolute left-1/2 top-32 h-px w-[72%] -translate-x-1/2 bg-gradient-to-r from-transparent via-primary/25 to-transparent" />

        <section className="relative mx-auto flex min-h-[calc(100vh-96px)] max-w-7xl items-center px-5 pb-28 pt-8 sm:px-8 lg:pb-36">
          <div className="grid w-full items-center gap-16 lg:grid-cols-[1.05fr_.95fr] lg:gap-20">
            <Reveal className="max-w-3xl">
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
            </Reveal>

            <Reveal delay={140} className="relative mx-auto w-full max-w-[430px] lg:ml-auto">
              <CalibrationCard />
            </Reveal>
          </div>
        </section>

        <Reveal>
          <section className="border-y border-white/[.06] bg-white/[.012]">
            <div className="mx-auto grid max-w-7xl gap-px bg-white/[.06] sm:grid-cols-3">
              <InfoStrip icon={Smartphone} eyebrow="01 / DEVICE" title="Know the hardware" body="Drag X is designed around the device instead of treating every phone the same." />
              <InfoStrip icon={ScanLine} eyebrow="02 / ANALYZE" title="Read the conditions" body="Refresh rate, performance and available device data shape the calibration." />
              <InfoStrip icon={Target} eyebrow="03 / CALIBRATE" title="Build your setup" body="The engine produces a complete sensitivity profile you can take straight into Free Fire." />
            </div>
          </section>
        </Reveal>

        <section className="mx-auto max-w-7xl px-5 py-32 sm:px-8 lg:py-40">
          <div className="grid gap-16 lg:grid-cols-[.75fr_1.25fr] lg:items-start">
            <Reveal className="lg:sticky lg:top-24">
              <p className="text-[9px] tracking-[.3em] text-primary">THE DRAG X SYSTEM</p>
              <h2 className="display mt-5 text-4xl leading-tight tracking-[-.03em] sm:text-5xl">NOT A RANDOM<br /><span className="neon-text">SENSITIVITY.</span></h2>
              <p className="mt-6 max-w-md text-sm leading-7 text-white/40">The goal is simple: turn the information available about your setup into a controlled starting point, then refine it through your testing.</p>
            </Reveal>

            <div className="grid gap-5 sm:grid-cols-2">
              <FeatureCard number="01" icon={Smartphone} title="DEVICE PROFILE" body="Use the device identity and available hardware data as the foundation of the calculation." />
              <FeatureCard number="02" icon={Zap} title="PERFORMANCE" body="Account for the performance class and refresh environment instead of using one universal preset." />
              <FeatureCard number="03" icon={Target} title="PLAY STYLE" body="Your intended style changes how the sensitivity profile is balanced across the controls." />
              <FeatureCard number="04" icon={Gauge} title="TEST & REFINE" body="Practical weapon tests can be used to refine the starting values around your real aim." />
            </div>
          </div>
        </section>

        <section className="relative border-y border-white/[.06] bg-[#080808]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,112,0,.07),transparent_48%)]" />
          <div className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8 lg:py-40">
            <Reveal className="text-center">
              <p className="text-[9px] tracking-[.3em] text-primary">YOUR OUTPUT</p>
              <h2 className="display mx-auto mt-5 max-w-3xl text-4xl leading-tight tracking-[-.03em] sm:text-6xl">ONE CALIBRATION.<br /><span className="neon-text">SIX CONTROLS.</span></h2>
              <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-white/40">A complete profile instead of a single number. Each value has a role in the final setup.</p>
            </Reveal>

            <div className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <SettingPreview label="GENERAL" value="194" index="01" />
              <SettingPreview label="RED DOT" value="188" index="02" />
              <SettingPreview label="2X SCOPE" value="162" index="03" />
              <SettingPreview label="4X SCOPE" value="142" index="04" />
              <SettingPreview label="SNIPER" value="76" index="05" />
              <SettingPreview label="FREE LOOK" value="130" index="06" />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-32 sm:px-8 lg:py-40">
          <div className="grid items-center gap-16 lg:grid-cols-[1fr_.9fr]">
            <Reveal>
              <p className="text-[9px] tracking-[.3em] text-primary">BUILT AROUND YOUR ENVIRONMENT</p>
              <h2 className="display mt-5 text-4xl leading-tight tracking-[-.03em] sm:text-5xl">YOUR PHONE<br />CHANGES <span className="neon-text">THE FEEL.</span></h2>
              <p className="mt-6 max-w-xl text-sm leading-7 text-white/40">Drag X keeps the calibration aware of the environment you are actually playing in — including refresh rate, FPS mode, aim precision and Android display configuration where applicable.</p>
              <div className="mt-8 flex flex-wrap gap-2">
                {['REFRESH RATE', 'FPS MODE', 'AIM PRECISION', 'DISPLAY SCALE'].map((item) => <span key={item} className="rounded-full border border-white/10 px-3 py-2 text-[8px] tracking-[.16em] text-white/40">{item}</span>)}
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="relative rounded-[2rem] border border-white/10 bg-white/[.02] p-5 shadow-2xl shadow-black/50">
                <div className="absolute -inset-10 -z-10 rounded-full bg-primary/[.05] blur-3xl" />
                <div className="rounded-[1.5rem] border border-white/[.07] bg-[#0b0b0b] p-6">
                  <div className="flex items-center justify-between border-b border-white/[.07] pb-5">
                    <span className="text-[9px] tracking-[.22em] text-white/30">ENVIRONMENT</span>
                    <span className="dx-pulse text-[8px] tracking-[.18em] text-primary">ANALYZING</span>
                  </div>
                  <div className="mt-6 space-y-4">
                    <EnvRow label="REFRESH" value="90 HZ" progress="78%" />
                    <EnvRow label="FPS" value="HIGH" progress="88%" />
                    <EnvRow label="AIM" value="DEFAULT" progress="64%" />
                    <EnvRow label="DISPLAY" value="ADAPTIVE" progress="82%" />
                  </div>
                  <div className="mt-7 flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/[.04] p-4">
                    <LockKeyhole className="h-4 w-4 text-primary" />
                    <span className="text-[9px] tracking-[.12em] text-white/45">NO ACCOUNT REQUIRED FOR CALIBRATION</span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="border-t border-white/[.06] bg-[#070707]">
          <div className="mx-auto max-w-5xl px-5 py-32 text-center sm:px-8 lg:py-44">
            <Reveal>
              <p className="text-[9px] tracking-[.3em] text-primary">READY WHEN YOU ARE</p>
              <h2 className="display mx-auto mt-6 max-w-4xl text-5xl leading-[.95] tracking-[-.04em] sm:text-7xl">STOP COPYING<br /><span className="neon-text">OTHER PEOPLE'S SENSI.</span></h2>
              <p className="mx-auto mt-7 max-w-xl text-sm leading-7 text-white/40">Start with a calibration built around your own device and setup.</p>
              <div className="mt-10 flex justify-center">
                <Link to="/username" className="inline-flex">
                  <NeonButton className="group min-w-64 px-9 py-4 text-[11px] tracking-[.2em]">
                    START CALIBRATION
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </NeonButton>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[.06] px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-[8px] tracking-[.18em] text-white/20 sm:flex-row sm:items-center sm:justify-between">
          <span>DRAG X · PRECISION CALIBRATION SYSTEM</span>
          <span>DEVICE AWARE · NO ACCOUNT REQUIRED</span>
        </div>
      </footer>
    </div>
  );
}

function CalibrationCard() {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#090909]/95 p-2 shadow-2xl shadow-black/70 backdrop-blur-xl">
      <div className="absolute left-0 top-0 h-px w-1/2 bg-gradient-to-r from-transparent via-primary to-transparent dx-sweep" />
      <div className="rounded-[1.55rem] border border-white/[.07] bg-[#0c0c0c] p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-white/[.07] pb-6">
          <div>
            <p className="text-[9px] tracking-[.25em] text-white/30">DRAG X</p>
            <p className="display mt-2 text-xl tracking-wider">CALIBRATION ENGINE</p>
          </div>
          <div className="dx-glow-pulse flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10">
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
  );
}

function InfoStrip({ icon: Icon, eyebrow, title, body }: { icon: any; eyebrow: string; title: string; body: string }) {
  return <div className="bg-[#080808] px-7 py-10 sm:px-10"><Icon className="h-5 w-5 text-primary" /><p className="mt-6 text-[8px] tracking-[.22em] text-primary">{eyebrow}</p><h3 className="display mt-3 text-lg tracking-wide">{title}</h3><p className="mt-3 text-xs leading-6 text-white/30">{body}</p></div>;
}

function FeatureCard({ number, icon: Icon, title, body }: { number: string; icon: any; title: string; body: string }) {
  return <div className="group rounded-2xl border border-white/[.07] bg-white/[.018] p-7 transition duration-500 hover:-translate-y-1 hover:border-primary/25 hover:bg-primary/[.025]"><div className="flex items-center justify-between"><Icon className="h-5 w-5 text-primary" /><span className="text-[8px] tracking-[.2em] text-white/20">{number}</span></div><h3 className="display mt-12 text-base tracking-wide">{title}</h3><p className="mt-3 text-xs leading-6 text-white/30">{body}</p></div>;
}

function SettingPreview({ label, value, index }: { label: string; value: string; index: string }) {
  return <div className="group rounded-2xl border border-white/[.07] bg-white/[.018] p-6 transition duration-500 hover:-translate-y-1 hover:border-primary/25"><div className="flex items-center justify-between"><span className="text-[8px] tracking-[.2em] text-white/25">{index}</span><span className="text-[8px] tracking-[.18em] text-white/30">SENSITIVITY</span></div><div className="mt-8 flex items-end justify-between"><span className="text-[9px] tracking-[.2em] text-white/45">{label}</span><span className="display text-4xl text-white transition duration-500 group-hover:text-primary">{value}</span></div><div className="mt-5 h-px overflow-hidden bg-white/[.07]"><div className="h-full w-[68%] bg-primary/50 transition-all duration-700 group-hover:w-[88%]" /></div></div>;
}

function EnvRow({ label, value, progress }: { label: string; value: string; progress: string }) {
  return <div><div className="flex items-center justify-between text-[8px] tracking-[.16em]"><span className="text-white/25">{label}</span><span className="text-white/55">{value}</span></div><div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-primary/60" style={{ width: progress }} /></div></div>;
}

function Metric({ icon: Icon, value, label }: { icon: any; value: string; label: string }) {
  return <div className="flex items-center gap-3 px-4 py-5 first:pl-0"><Icon className="h-3.5 w-3.5 shrink-0 text-primary" /><div><p className="text-[9px] font-medium tracking-[.16em] text-white/65">{value}</p><p className="mt-1 text-[8px] tracking-[.16em] text-white/25">{label}</p></div></div>;
}

function DataRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between rounded-xl border border-white/[.06] bg-white/[.018] px-4 py-3.5"><span className="text-[8px] tracking-[.18em] text-white/25">{label}</span><span className="text-[9px] tracking-[.14em] text-white/55">{value}</span></div>;
}
