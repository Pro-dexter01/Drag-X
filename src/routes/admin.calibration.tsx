import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Badge, Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { adminTestCalibration } from "@/lib/admin.functions";
import { PLAY_STYLES, type CalibrationResult, type PlayStyle } from "@/lib/engine";

export const Route = createFileRoute("/admin/calibration")({
  head: () => ({ meta: [{ title: "Calibration Testing — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: CalibrationTestPage,
});

function CalibrationTestPage() {
  const run = useServerFn(adminTestCalibration);
  const [device, setDevice] = useState("");
  const [style, setStyle] = useState<PlayStyle>("BALANCED");
  const [refinement, setRefinement] = useState(0);

  const m = useMutation({
    mutationFn: () => run({ data: { device: device.trim(), playStyle: style, refinement } }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Calibration failed"),
  });

  const r = m.data?.result as CalibrationResult | undefined;

  return (
    <AdminShell title="CALIBRATION TESTING">
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <h2 className="display text-sm tracking-widest">RUN TEST</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            Admin access bypasses premium checks. Tests use the exact same engine path as user calibrations.
          </p>
          <div className="mt-4 space-y-4">
            <Field label="Device model">
              <input className={inputClass} value={device} maxLength={60} onChange={(e) => setDevice(e.target.value)} />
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
                        ? "neon-border rounded px-3 py-1.5 text-xs tracking-widest text-primary"
                        : "rounded border border-border px-3 py-1.5 text-xs tracking-widest text-muted-foreground hover:text-primary"
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Field>
            <Field label={`Refinement step (${refinement})`} hint="Simulates user feedback adjustments, range -3 to +3">
              <input
                type="range"
                min={-3}
                max={3}
                step={1}
                value={refinement}
                onChange={(e) => setRefinement(Number(e.target.value))}
                className="w-full accent-[var(--primary)]"
              />
            </Field>
            <NeonButton
              onClick={() => {
                if (device.trim().length < 2) {
                  toast.error("Enter a device model.");
                  return;
                }
                m.mutate();
              }}
              disabled={m.isPending}
            >
              {m.isPending ? "Running…" : "Run Calibration"}
            </NeonButton>
          </div>
        </Panel>

        <Panel>
          <h2 className="display text-sm tracking-widest">RESULT</h2>
          {!r ? (
            <p className="mt-3 text-xs text-muted-foreground">No result yet.</p>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge>{r.performance_class}</Badge>
                <Badge tone="muted">{r.data_source}</Badge>
                <Badge tone={r.confidence === "HIGH" ? "neon" : "warn"}>
                  {r.confidence} {r.confidence_score}%
                </Badge>
              </div>
              <pre className="max-h-[28rem] overflow-auto rounded border border-border p-3 font-mono text-[11px] text-primary">
                {JSON.stringify(r, null, 2)}
              </pre>
              {m.data?.apiNotice ? <p className="text-xs text-destructive">{m.data.apiNotice}</p> : null}
            </div>
          )}
        </Panel>
      </div>
    </AdminShell>
  );
}
