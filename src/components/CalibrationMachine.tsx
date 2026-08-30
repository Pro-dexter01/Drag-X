import { useEffect, useState } from "react";

const STAGES = [
  "SCANNING DEVICE",
  "IDENTIFYING HARDWARE",
  "ANALYZING PERFORMANCE",
  "CALIBRATING AIM RESPONSE",
  "OPTIMIZING SENSITIVITY",
  "GENERATING RESULT",
];

/** Replaces the input area while a calibration request is in flight. */
export function CalibrationMachine({ device, done }: { device: string; done: boolean }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setStage((s) => (s < STAGES.length - 1 ? s + 1 : s)), 620);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (done) setStage(STAGES.length - 1);
  }, [done]);

  return (
    <div className="panel relative overflow-hidden p-6">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 scan-line opacity-25 dx-sweep" />
      <p className="display text-xs tracking-[0.35em] text-muted-foreground uppercase">Calibration machine</p>
      <p className="display mt-1 text-lg neon-text">{device.toUpperCase()}</p>

      <ul className="mt-5 space-y-2">
        {STAGES.map((s, i) => (
          <li key={s} className="flex items-center gap-3 text-sm">
            <span
              className={
                i < stage
                  ? "h-2 w-2 rounded-full bg-primary"
                  : i === stage
                    ? "h-2 w-2 rounded-full bg-primary dx-pulse"
                    : "h-2 w-2 rounded-full bg-muted"
              }
            />
            <span className={i <= stage ? "text-foreground" : "text-muted-foreground/60"}>{s}</span>
            {i < stage ? <span className="ml-auto font-mono text-xs text-primary">OK</span> : null}
          </li>
        ))}
      </ul>

      <div className="mt-6 h-1.5 w-full overflow-hidden rounded bg-muted">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }}
        />
      </div>
      <p className="mt-2 font-mono text-[11px] text-muted-foreground">
        ENGINE // ANALYSING HARDWARE PROFILE — {Math.round(((stage + 1) / STAGES.length) * 100)}%
      </p>
    </div>
  );
}
