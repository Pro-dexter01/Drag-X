import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { adminGetSettings, adminSaveSettings } from "@/lib/admin.functions";
import { appSettingsSchema } from "@/lib/schemas";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({ meta: [{ title: "App Settings — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const get = useServerFn(adminGetSettings);
  const save = useServerFn(adminSaveSettings);

  const [siteName, setSiteName] = useState("DRAG X");
  const [tagline, setTagline] = useState("");
  const [engine, setEngine] = useState("v1.0");
  const [currencies, setCurrencies] = useState("USD");
  const [maintenance, setMaintenance] = useState(false);

  const q = useQuery({ queryKey: ["admin-settings"], queryFn: () => get({}), retry: false });

  useEffect(() => {
    if (!q.data) return;
    const d = q.data as Record<string, unknown>;
    setSiteName(String(d["site_name"] ?? "DRAG X"));
    setTagline(String(d["tagline"] ?? ""));
    setEngine(String(d["engine_version"] ?? "v1.0"));
    setCurrencies(((d["supported_currencies"] as string[]) ?? ["USD"]).join(", "));
    setMaintenance(Boolean(d["maintenance_mode"]));
  }, [q.data]);

  const m = useMutation({
    mutationFn: (payload: unknown) => save({ data: payload }),
    onSuccess: () => {
      toast.success("Settings saved.");
      qc.invalidateQueries({ queryKey: ["admin-settings"] });
      qc.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = appSettingsSchema.safeParse({
      site_name: siteName,
      tagline,
      engine_version: engine,
      supported_currencies: currencies
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
      maintenance_mode: maintenance,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]!.message);
      return;
    }
    m.mutate(parsed.data);
  }

  return (
    <AdminShell title="APPLICATION SETTINGS">
      <form onSubmit={submit} className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <h2 className="display text-sm tracking-widest">IDENTITY</h2>
          <div className="mt-4 space-y-4">
            <Field label="Site name">
              <input className={inputClass} value={siteName} onChange={(e) => setSiteName(e.target.value)} />
            </Field>
            <Field label="Tagline">
              <input className={inputClass} value={tagline} onChange={(e) => setTagline(e.target.value)} />
            </Field>
          </div>
        </Panel>

        <Panel>
          <h2 className="display text-sm tracking-widest">ENGINE & REGION</h2>
          <div className="mt-4 space-y-4">
            <Field label="Engine version label" hint="Shown on every calibration result">
              <input className={inputClass} value={engine} onChange={(e) => setEngine(e.target.value)} />
            </Field>
            <Field label="Supported currencies" hint="Comma separated, e.g. USD, EUR, INR">
              <input className={inputClass} value={currencies} onChange={(e) => setCurrencies(e.target.value)} />
            </Field>
            <label className="flex items-center gap-3 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={maintenance}
                onChange={(e) => setMaintenance(e.target.checked)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              Maintenance mode (calibration disabled for users)
            </label>
          </div>
        </Panel>

        <div>
          <NeonButton disabled={m.isPending}>{m.isPending ? "Saving…" : "Save Settings"}</NeonButton>
        </div>
      </form>
    </AdminShell>
  );
}
