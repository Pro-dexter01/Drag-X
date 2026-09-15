import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { CalibrationMachine } from "@/components/CalibrationMachine";
import { DXBackground } from "@/components/DXBackground";
import { Badge, Countdown, Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { clearStoredAccessKey, getStoredAccessKey } from "@/lib/access-client";
import { checkAccessKey, runCalibration, submitCalibrationFeedback } from "@/lib/access.functions";
import { PLAY_STYLES, type CalibrationResult, type DevicePlatform, type PlayStyle } from "@/lib/engine";
import { LanguageMenu, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/calibrate")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Device Calibration — DRAG X Premium" },
      {
        name: "description",
        content:
          "Run the DRAG X V2 device response engine on your phone and get a hardware-aware Free Fire sensitivity configuration.",
      },
      { property: "og:title", content: "DRAG X Device Calibration" },
      { property: "og:description", content: "Hardware-aware sensitivity generated from your device response score." },
    ],
  }),
  component: CalibratePage,
});

function CalibratePage() {
  const { t } = useI18n();
  const check = useServerFn(checkAccessKey);
  const calibrate = useServerFn(runCalibration);
  const feedback = useServerFn(submitCalibrationFeedback);

  const [accessKey, setAccessKey] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [plan, setPlan] = useState<string | null>(null);
  const [lockMessage, setLockMessage] = useState<string | null>(null);

  const [device, setDevice] = useState("");
  const [platform, setPlatform] = useState<DevicePlatform>("ANDROID");
  const [smallestWidth, setSmallestWidth] = useState("");
  const [style, setStyle] = useState<PlayStyle>("BALANCED");
  const [fingers, setFingers] = useState(4);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [result, setResult] = useState<CalibrationResult | null>(null);
  const [calibrationId, setCalibrationId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refinement, setRefinement] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [aim, setAim] = useState<"TOO LOW" | "GOOD" | "TOO HIGH" | null>(null);
  const [headshot, setHeadshot] = useState<"WORSE" | "SAME" | "BETTER" | null>(null);
  const [comment, setComment] = useState("");

  const verify = useCallback(async () => {
    const stored = getStoredAccessKey();
    setAccessKey(stored);
    if (!stored) {
      setChecking(false);
      return;
    }
    try {
      const res = await check({ data: { key: stored } });
      if (res.active) {
        setExpiresAt(res.expiresAt ? new Date(res.expiresAt).getTime() : null);
        setPlan(res.plan);
        setLockMessage(null);
      } else {
        setLockMessage(res.message);
        setExpiresAt(null);
        clearStoredAccessKey();
        setAccessKey(null);
      }
    } catch {
      setLockMessage("We could not verify your access right now. Check your connection and try again.");
    } finally {
      setChecking(false);
    }
  }, [check]);

  useEffect(() => {
    void verify();
  }, [verify]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Client-side expiry only mirrors the server: every calibration re-checks the key.
  const premiumActive = Boolean(accessKey && expiresAt && expiresAt > now);

  async function run(step: number) {
    if (!device.trim()) {
      toast.error("Enter your phone model first.");
      return;
    }
    const parsedWidth = platform === "ANDROID" ? Number(smallestWidth) : null;
    if (
      platform === "ANDROID" &&
      (parsedWidth === null || !Number.isInteger(parsedWidth) || parsedWidth < 200 || parsedWidth > 1200)
    ) {
      toast.error("Enter a valid Android smallest width between 200 and 1200.");
      return;
    }
    if (!accessKey) return;
    setRunning(true);
    setDone(false);
    setResult(null);
    const started = Date.now();
    try {
      const res = await calibrate({
        data: {
          key: accessKey,
          device: device.trim(),
          platform,
          playStyle: style,
          fingers,
          fps: null,
          aimPrecision: null,
          smallestWidth: parsedWidth,
          tests: [],
          refinement: step,
        },
      });
      const elapsed = Date.now() - started;
      if (elapsed < 3600) await new Promise((r) => setTimeout(r, 3600 - elapsed));
      setDone(true);
      setResult(res.result as CalibrationResult);
      setCalibrationId(res.calibrationId);
      setNotice(res.apiNotice);
      setRefinement(step);
      setAim(null);
      setHeadshot(null);
      setComment("");
      if (res.expiresAt) setExpiresAt(new Date(res.expiresAt).getTime());
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Calibration failed";
      toast.error(msg);
      if (/expired|cancelled|not found/i.test(msg)) await verify();
    } finally {
      setRunning(false);
    }
  }

  async function sendFeedback() {
    if (!calibrationId || !accessKey) return;
    try {
      await feedback({ data: { key: accessKey, calibrationId, aim, headshot, comment: comment.trim() || null } });
      toast.success("Feedback stored. Thank you.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save feedback");
    }
  }

  async function refine() {
    if (!aim || aim === "GOOD") {
      toast.info("Select TOO LOW or TOO HIGH to refine.");
      return;
    }
    const step = Math.max(-3, Math.min(3, refinement + (aim === "TOO LOW" ? 1 : -1)));
    await sendFeedback();
    await run(step);
  }

  function copySettings() {
    if (!result) return;
    const s = result.sensitivity;
    const text = [
      `DRAG X CALIBRATION RESULT — ${result.device}`,
      `DRS: ${result.drs}/100 | Tier: ${result.response_tier} | Profile shape: ${result.profile_shape}`,
      `Confidence: ${result.confidence_score}% | Engine ${result.engine_version}`,
      `Platform: ${result.environment.platform}`,
      `General: ${s.general}`,
      `Red Dot: ${s.red_dot}`,
      `2X Scope: ${s.scope_2x}`,
      `4X Scope: ${s.scope_4x}`,
      `Sniper Scope: ${s.sniper}`,
      `Free Look: ${s.free_look}`,
      `Recommended game environment: ${result.fps_recommendation.recommended}`,
      ...(result.environment.platform === "ANDROID" && result.suggested_dpi !== null
        ? [`Suggested DPI: ${result.suggested_dpi}`]
        : []),
    ].join("\n");
    navigator.clipboard.writeText(text).then(
      () => toast.success("Settings copied."),
      () => toast.error("Clipboard unavailable."),
    );
  }

  return (
    <div className="relative min-h-screen">
      <DXBackground />
      <header className="mx-auto flex max-w-4xl items-center justify-between px-4 py-5">
        <Logo />
        <LanguageMenu />
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-20">
        {checking ? (
          <Panel>
            <p className="font-mono text-sm text-muted-foreground">VERIFYING ACCESS…</p>
          </Panel>
        ) : !premiumActive ? (
          <>
            <div className="flex justify-end">
              <Link to="/social-access">
                <NeonButton variant="outline" className="text-xs">
                  {t("cta.bypass")}
                </NeonButton>
              </Link>
            </div>
            <Panel className="mt-4 text-center">
              <h1 className="display text-2xl tracking-widest neon-text">
                {lockMessage ? t("locked.expired") : t("locked.title")}
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">{lockMessage ?? t("locked.body")}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to="/premium">
                  <NeonButton>{t("cta.premium")}</NeonButton>
                </Link>
                <Link to="/access-key">
                  <NeonButton variant="outline">{t("cta.haveKey")}</NeonButton>
                </Link>
              </div>
            </Panel>
          </>
        ) : (
          <>
            <Panel className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs tracking-widest text-muted-foreground uppercase">Premium access</p>
                <p className="display mt-1 text-xl">
                  <Countdown ms={(expiresAt ?? 0) - now} />{" "}
                  <span className="text-xs tracking-widest">{t("calibrate.remaining")}</span>
                </p>
              </div>
              {plan ? <Badge>{plan} PLAN</Badge> : null}
            </Panel>

            {running ? (
              <CalibrationMachine device={device} done={done} />
            ) : result ? (
              <ResultView
                result={result}
                notice={notice}
                onRecalibrate={() => {
                  setResult(null);
                  setRefinement(0);
                }}
                onCopy={copySettings}
                onRefine={refine}
                aim={aim}
                setAim={setAim}
                headshot={headshot}
                setHeadshot={setHeadshot}
                comment={comment}
                setComment={setComment}
                onSendFeedback={sendFeedback}
              />
            ) : (
              <Panel>
                <h1 className="display text-xl tracking-widest neon-text">{t("calibrate.title")}</h1>
                <div className="mt-5 space-y-4">
                  <Field label="Operating system">
                    <div className="grid grid-cols-2 rounded-md border border-border bg-input/40 p-1" role="group" aria-label="Operating system">
                      {(["ANDROID", "IPHONE"] as const).map((option) => (
                        <NeonButton
                          key={option}
                          type="button"
                          variant={platform === option ? "solid" : "ghost"}
                          className="min-h-11 px-3 py-2 text-xs"
                          aria-pressed={platform === option}
                          onClick={() => {
                            setPlatform(option);
                            if (option === "IPHONE") setSmallestWidth("");
                          }}
                        >
                          {option === "IPHONE" ? "iPhone" : "Android"}
                        </NeonButton>
                      ))}
                    </div>
                  </Field>
                  <Field label={t("calibrate.device")}>
                    <input
                      className={inputClass}
                      placeholder="INFINIX GT 20 PRO"
                      value={device}
                      maxLength={60}
                      onChange={(e) => setDevice(e.target.value)}
                    />
                  </Field>
                  {platform === "ANDROID" ? (
                    <Field
                      label="Smallest width (DPI)"
                      hint="Android: Settings → Developer options → Smallest width. Enter the current value."
                    >
                      <input
                        className={inputClass}
                        type="number"
                        inputMode="numeric"
                        min={200}
                        max={1200}
                        step={1}
                        required
                        placeholder="360"
                        value={smallestWidth}
                        onChange={(event) => setSmallestWidth(event.target.value)}
                      />
                    </Field>
                  ) : null}
                  <Field label={t("calibrate.style")}>
                    <div className="flex flex-wrap gap-2">
                      {PLAY_STYLES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setStyle(s)}
                          className={
                            s === style
                              ? "neon-border rounded px-3 py-1.5 text-xs tracking-widest text-primary uppercase"
                              : "rounded border border-border px-3 py-1.5 text-xs tracking-widest text-muted-foreground uppercase hover:text-primary"
                          }
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </Field>
                  <Field label={t("calibrate.fingers")}>
                    <div className="flex flex-wrap gap-2">
                      {[2, 3, 4, 5].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFingers(f)}
                          className={
                            f === fingers
                              ? "neon-border rounded px-3 py-1.5 text-xs tracking-widest text-primary"
                              : "rounded border border-border px-3 py-1.5 text-xs tracking-widest text-muted-foreground hover:text-primary"
                          }
                        >
                          {f === 5 ? "5+ FINGERS" : `${f} FINGERS`}
                        </button>
                      ))}
                    </div>
                  </Field>
                  <NeonButton className="w-full" onClick={() => run(0)}>
                    {t("calibrate.run")}
                  </NeonButton>
                </div>
              </Panel>
            )}
          </>
        )}
      </main>
    </div>
  );
}


function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 py-2 text-sm">
      <span className="tracking-widest text-muted-foreground uppercase">{label}</span>
      <span className="display neon-text">{value}</span>
    </div>
  );
}

function ResultView(props: {
  result: CalibrationResult;
  notice: string | null;
  onRecalibrate: () => void;
  onCopy: () => void;
  onRefine: () => void;
  aim: "TOO LOW" | "GOOD" | "TOO HIGH" | null;
  setAim: (v: "TOO LOW" | "GOOD" | "TOO HIGH") => void;
  headshot: "WORSE" | "SAME" | "BETTER" | null;
  setHeadshot: (v: "WORSE" | "SAME" | "BETTER") => void;
  comment: string;
  setComment: (v: string) => void;
  onSendFeedback: () => void;
}) {
  const r = props.result;
  const s = r.sensitivity;
  return (
    <div className="space-y-5">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs tracking-widest text-muted-foreground uppercase">Device</p>
            <h2 className="display text-xl neon-text">{r.device}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>{r.performance_class}</Badge>
            <Badge tone={r.confidence === "HIGH" ? "neon" : r.confidence === "MEDIUM" ? "muted" : "warn"}>
              {r.confidence} CONFIDENCE {r.confidence_score}%
            </Badge>
            <Badge tone="muted">
              {r.data_source === "ESTIMATED"
                ? "ESTIMATED CALIBRATION"
                : `${r.cached ? "CACHED " : ""}${r.data_source} DATA`}
            </Badge>
          </div>
        </div>
        <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
          <Row label="Profile" value={r.profile} />
          <Row label="Operating system" value={r.environment.platform === "IPHONE" ? "iPhone" : "Android"} />
          <Row label="Play style" value={r.play_style} />
          <Row label="Engine" value={`ENGINE ${r.engine_version}`} />
          <Row label="Performance score" value={`${r.performance_score}/100`} />
        </div>
        {props.notice ? <p className="mt-3 text-xs text-destructive">{props.notice}</p> : null}
      </Panel>

      <Panel>
        <h3 className="display text-sm tracking-widest">SENSITIVITY</h3>
        <div className="mt-3 grid gap-x-8 sm:grid-cols-2">
          <Row label="General" value={s.general} />
          <Row label="Red Dot" value={s.red_dot} />
          <Row label="2X Scope" value={s.scope_2x} />
          <Row label="4X Scope" value={s.scope_4x} />
          <Row label="Sniper Scope" value={s.sniper} />
          <Row label="Free Look" value={s.free_look} />
        </div>
      </Panel>

      <div className="grid gap-5 sm:grid-cols-2">
        <Panel>
          <h3 className="display text-sm tracking-widest">FREE FIRE FPS RECOMMENDATION</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {r.fps_recommendation.options.map((o) => (
              <span
                key={o}
                className={
                  o === r.fps_recommendation.recommended
                    ? "neon-border rounded px-3 py-1 text-xs tracking-widest text-primary"
                    : "rounded border border-border px-3 py-1 text-xs tracking-widest text-muted-foreground"
                }
              >
                {o}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {r.fps_recommendation.experimental_boost
              ? "EXPERIMENTAL FRAME RATE BOOST: available on this hardware class. "
              : "EXPERIMENTAL FRAME RATE BOOST: not recommended for this hardware class. "}
            {r.fps_recommendation.note}
          </p>
        </Panel>
        <Panel>
          <h3 className="display text-sm tracking-widest">AIM PRECISION</h3>
          <p className="mt-3 text-sm text-muted-foreground">{r.aim_precision}</p>
          {r.environment.platform === "ANDROID" && r.suggested_dpi !== null ? (
            <div className="mt-3 border-t border-border/60 pt-1">
              <Row label="Suggested DPI" value={r.suggested_dpi} />
              {r.dpi_hint ? <p className="mt-2 text-xs text-muted-foreground">{r.dpi_hint}</p> : null}
            </div>
          ) : null}
        </Panel>
      </div>

      <Panel>
        <h3 className="display text-sm tracking-widest">WHY THIS CALIBRATION?</h3>
        <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
          {r.reasons.map((x) => (
            <li key={x}>
              <span className="text-primary">✓</span> {x}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <h3 className="display text-sm tracking-widest">HOW DOES YOUR AIM FEEL?</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["TOO LOW", "GOOD", "TOO HIGH"] as const).map((v) => (
            <button
              key={v}
              onClick={() => props.setAim(v)}
              className={
                props.aim === v
                  ? "neon-border rounded px-3 py-1.5 text-xs tracking-widest text-primary"
                  : "rounded border border-border px-3 py-1.5 text-xs tracking-widest text-muted-foreground hover:text-primary"
              }
            >
              {v}
            </button>
          ))}
        </div>
        <h3 className="display mt-5 text-sm tracking-widest">HEADSHOT PERFORMANCE</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["WORSE", "SAME", "BETTER"] as const).map((v) => (
            <button
              key={v}
              onClick={() => props.setHeadshot(v)}
              className={
                props.headshot === v
                  ? "neon-border rounded px-3 py-1.5 text-xs tracking-widest text-primary"
                  : "rounded border border-border px-3 py-1.5 text-xs tracking-widest text-muted-foreground hover:text-primary"
              }
            >
              {v}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <Field label="Tell us what to improve (optional)">
            <textarea
              className={inputClass}
              rows={3}
              maxLength={500}
              value={props.comment}
              onChange={(e) => props.setComment(e.target.value)}
            />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <NeonButton variant="outline" onClick={props.onSendFeedback}>
            Send Feedback
          </NeonButton>
          <NeonButton onClick={props.onRefine}>Refine Calibration</NeonButton>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Refinement applies a controlled deterministic step to your configuration. The engine does not learn automatically.
        </p>
      </Panel>

      <div className="flex flex-wrap gap-3">
        <NeonButton onClick={props.onCopy}>Copy Settings</NeonButton>
        <NeonButton variant="outline" onClick={props.onRecalibrate}>
          Recalibrate
        </NeonButton>
      </div>
    </div>
  );
}
