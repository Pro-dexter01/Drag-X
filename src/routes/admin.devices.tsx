import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { AdminShell } from "@/components/AdminShell";
import { Badge, Field, Panel, inputClass } from "@/components/dx";
import { adminDevices } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/devices")({
  head: () => ({ meta: [{ title: "Device Data — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: DevicesPage,
});

function DevicesPage() {
  const list = useServerFn(adminDevices);
  const [search, setSearch] = useState("");

  const q = useQuery({
    queryKey: ["admin-devices", search],
    queryFn: () => list({ data: { search } }),
    retry: false,
  });

  return (
    <AdminShell title="DEVICE DATABASE">
      <Panel>
        <Field label="Search devices">
          <input className={inputClass} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="infinix gt 20 pro" />
        </Field>
      </Panel>

      <Panel className="mt-5">
        <h2 className="display text-sm tracking-widest">STORED DEVICES</h2>
        <div className="mt-3 space-y-2">
          {(q.data?.devices ?? []).map((d) => {
            const specs = (d.specs ?? {}) as Record<string, unknown>;
            return (
              <div key={d.id as string} className="rounded border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-foreground uppercase">
                    {String(d.brand ?? "")} {String(d.model ?? d.normalized_key)}
                  </p>
                  <div className="flex gap-2">
                    <Badge tone="muted">{String(d.source)}</Badge>
                    <Badge>{String(d.calibration_count ?? 0)} CALIBRATIONS</Badge>
                  </div>
                </div>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                  {["chipset", "cpu", "gpu", "ram_gb", "refresh_hz", "touch_hz", "resolution", "android"]
                    .map((k) => (specs[k] == null ? null : `${k.toUpperCase()}: ${String(specs[k])}`))
                    .filter(Boolean)
                    .join("  ·  ") || "No specs stored"}
                </p>
              </div>
            );
          })}
          {q.data && q.data.devices.length === 0 ? <p className="text-xs text-muted-foreground">No devices found.</p> : null}
        </div>
      </Panel>

      <Panel className="mt-5">
        <h2 className="display text-sm tracking-widest">RECENT LOOKUPS</h2>
        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
          {(q.data?.lookups ?? []).map((l) => (
            <div key={l.id as string} className="flex items-center justify-between border-b border-border/50 pb-2 text-xs">
              <span className="text-foreground uppercase">{String(l.normalized_key)}</span>
              <span className={l.success ? "text-primary" : "text-destructive"}>
                {String(l.source)} · {l.success ? "OK" : String(l.error ?? "FAILED")} · {String(l.response_ms ?? "—")}ms
              </span>
            </div>
          ))}
          {q.data && q.data.lookups.length === 0 ? <p className="text-xs text-muted-foreground">No lookups recorded.</p> : null}
        </div>
      </Panel>
    </AdminShell>
  );
}
