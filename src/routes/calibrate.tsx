import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { CalibrationMachine } from "@/components/CalibrationMachine";
import { MatrixRain } from "@/components/MatrixRain";
import { Badge, Countdown, Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { PLAY_STYLES, type CalibrationResult, type PlayStyle } from "@/lib/engine";
import { getAccess, runCalibration, submitFeedback } from "@/lib/user.functions";

export const Route = createFileRoute("/calibrate")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Device Calibration — DRAG X Premium" },
      {
        name: "description",
        content: "Run the DRAG X premium calibration engine on your phone model and get a hardware-aware Free Fire sensitivity configuration.",
      },
      { property: "og:title", content: "DRAG X Device Calibration" },
      { property: "og:description", content: "Hardware-aware sensitivity generated from your device profile." },
    ],
  }),
  component: CalibratePage,
});

function CalibratePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const access = useServerFn(getAccess);
  const calibrate = useServerFn(runCalibration);
  const feedback = useServerFn(submitFeedback);

  const [device, setDevice] = useState("");
  const [style, setStyle] = useState<PlayStyle>("BALANCED");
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

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) navigate({ to: "/auth", replace: true });
    });
  }, [navigate]);

  const accessQuery = useQuery({
    queryKey: ["access"],
    queryFn: () => access({}),
    refetchInterval: 60_000,
    retry: false,
  });

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const a = accessQuery.data;
  const expiresAt = a?.premium.expiresAt ? new Date(a.premium.expiresAt).getTime() : null;
  const premiumActive = Boolean(a?.isAdmin || (a?.premium.active && expiresAt && expiresAt > now));

  async function run(step: number) {
    if (!device.trim()) {
      toast.error("Enter your phone model first.");
      return;
    }
    setRunning(true);
    setDone(false);
    setResult(null);
    const started = Date.now();
    try {
      const res = await calibrate({ data: { device: device.trim(), playStyle: style, refinement: step } });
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
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Calibration failed";
      if (msg.includes("PREMIUM_REQUIRED")) {
        toast.error("Premium access is required.");
        qc.invalidateQueries({ queryKey: ["access"] });
      } else {
        toast.error(msg);
      }
    } finally {
      setRunning(false);
    }
  }

  async function sendFeedback() {
    if (!calibrationId) return;
    try {
      await feedback({ data: { calibrationId, aim, headshot, comment: comment.trim() || null } });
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
      `DRAG X — ${result.device}`,
      `Profile: ${result.profile} | Play style: ${result.play_style} | Engine ${result.engine_version}`,
      `General: ${s.general}`,
      `Red Dot: ${s.red_dot}`,
      `2X Scope: ${s.scope_2x}`,
      `4X Scope: ${s.scope_4x}`,
      `Sniper Scope: ${s.sniper}`,
      `Free Look: ${s.free_look}`,
      `FPS: ${result.fps_recommendation.recommended}`,
    ].join("\n");
    navigator.clipboard.writeText(text).then(
      () => toast.success("Settings copied."),
      () => toast.error("Clipboard unavailable."),
    );
  }

  return (
    <div className="relative min-h-screen">
      <MatrixRain variant="green" />
      <header className="mx-auto flex max-w-4xl items-center justify-between px-4 py-5">
        <Logo />
        <div className="flex items-center gap-3">
          <Link to="/premium" className="display text-xs tracking-widest text-primary uppercase">
            Plans
          </Link>
          <button
            className="display text-xs tracking-widest text-muted-foreground uppercase hover:text-primary"
            onClick={async () => {
              await qc.cancelQueries();
              qc.clear();
              await supabase.auth.signOut();
              navigate({ to: "/auth", replace: true });
            }}
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-20">
        {accessQuery.isLoading ? (
          <Panel>
            <p className="font-mono text-sm text-muted-foreground">VERIFYING ACCESS…</p>
          </Panel>
        ) : !premiumActive ? (
          <Panel className="text-center">
            <h1 className="display text-2xl tracking-widest neon-text">
              {a?.premium.expiresAt ? "PREMIUM ACCESS EXPIRED" : "PREMIUM ACCESS REQUIRED"}
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {a?.premium.expiresAt
                ? "Your Premium access has ended. The calibration engine is locked until you renew."
                : "The DRAG X calibration engine is available to premium members only."}
            </p>
            <Link to="/premium" className="mt-6 inline-block">
              <NeonButton>{a?.premium.expiresAt ? "Renew Premium" : "Get Premium"}</NeonButton>
            </Link>
          </Panel>
        ) : (
          <>
            <Panel className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs tracking-widest text-muted-foreground uppercase">
                  {a?.isAdmin ? "Admin access" : "Premium access"}
                </p>
                <p className="display mt-1 text-xl">
                  {a?.isAdmin ? (
                    <span className="neon-text">UNLIMITED (ADMIN)</span>
                  ) : (
                    <>
                      <Countdown ms={(expiresAt ?? 0) - now} /> <span className="text-xs tracking-widest">REMAINING</span>
                    </>
                  )}
                </p>
              </div>
              {a?.premium.plan ? <Badge>{a.premium.plan} PLAN</Badge> : null}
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
                <h1 className="display text-xl tracking-widest neon-text">DEVICE CALIBRATION</h1>
                <div className="mt-5 space-y-4">
                  <Field label="Enter your phone model">
                    <input
                      className={inputClass}
                      placeholder="OPPO A6"
                      value={device}
                      maxLength={60}
                      onChange={(e) => setDevice(e.target.value)}
                    />
                  </Field>
                  <Field label="Play style">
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
                  <NeonButton className="w-full" onClick={() => run(0)}>
                    Calibrate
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
            <Badge tone="muted">{r.data_source === "ESTIMATED" ? "ESTIMATED CALIBRATION" : `${r.data_source} DATA`}</Badge>
          </div>
        </div>
        <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
          <Row label="Profile" value={r.profile} />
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
          <p className="mt-2 text-xs text-muted-foreground">{r.dpi_hint}</p>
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
