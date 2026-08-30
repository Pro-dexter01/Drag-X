import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Badge, Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { adminGetMobileApi, adminSaveMobileApi, adminTestMobileApi } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/mobile-api")({
  head: () => ({ meta: [{ title: "Device API — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: MobileApiPage,
});

function MobileApiPage() {
  const qc = useQueryClient();
  const get = useServerFn(adminGetMobileApi);
  const save = useServerFn(adminSaveMobileApi);
  const test = useServerFn(adminTestMobileApi);

  const [url, setUrl] = useState("");
  const [header, setHeader] = useState("x-rapidapi-key");
  const [key, setKey] = useState("");
  const [query, setQuery] = useState("Samsung Galaxy S23");

  const q = useQuery({ queryKey: ["admin-mobile-api"], queryFn: () => get({}), retry: false });

  useEffect(() => {
    if (!q.data) return;
    setUrl(q.data.api_url);
    setHeader(q.data.auth_header);
  }, [q.data]);

  const saveM = useMutation({
    mutationFn: () => save({ data: { api_url: url.trim(), auth_header: header.trim(), api_key: key.trim() || null } }),
    onSuccess: () => {
      toast.success("Device API configuration saved.");
      setKey("");
      qc.invalidateQueries({ queryKey: ["admin-mobile-api"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  const testM = useMutation({
    mutationFn: () => test({ data: { query } }),
    onSuccess: (r) => {
      if (r.ok) toast.success(`API connected in ${r.ms}ms.`);
      else toast.error(r.error ?? "API request failed.");
      qc.invalidateQueries({ queryKey: ["admin-mobile-api"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Test failed"),
  });

  const status = q.data?.status ?? "NOT_CONFIGURED";

  return (
    <AdminShell title="MOBILE DEVICE API">
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <div className="flex items-center justify-between">
            <h2 className="display text-sm tracking-widest">CONFIGURATION</h2>
            <Badge tone={status === "CONNECTED" ? "neon" : status === "ERROR" ? "warn" : "muted"}>{status}</Badge>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Credentials are stored server-side and never exposed to the browser. Use <code>{"{device}"}</code> in the URL as the
            query placeholder.
          </p>
          <div className="mt-4 space-y-4">
            <Field label="API endpoint URL" hint="e.g. https://provider.example/devices?search={device}">
              <input className={inputClass} value={url} onChange={(e) => setUrl(e.target.value)} />
            </Field>
            <Field label="Auth header name">
              <input className={inputClass} value={header} onChange={(e) => setHeader(e.target.value)} />
            </Field>
            <Field
              label="API key"
              hint={q.data?.key_set ? `Stored key: ${q.data.key_preview}. Leave blank to keep it.` : "No key stored yet."}
            >
              <input className={inputClass} type="password" value={key} onChange={(e) => setKey(e.target.value)} />
            </Field>
            <NeonButton onClick={() => saveM.mutate()} disabled={saveM.isPending}>
              {saveM.isPending ? "Saving…" : "Save Configuration"}
            </NeonButton>
          </div>
        </Panel>

        <Panel>
          <h2 className="display text-sm tracking-widest">CONNECTION TEST</h2>
          <div className="mt-4 space-y-4">
            <Field label="Test device query">
              <input className={inputClass} value={query} onChange={(e) => setQuery(e.target.value)} />
            </Field>
            <NeonButton variant="outline" onClick={() => testM.mutate()} disabled={testM.isPending}>
              {testM.isPending ? "Testing…" : "Test Connection"}
            </NeonButton>

            <div className="rounded border border-border p-3 text-xs">
              <p className="text-muted-foreground">
                Last success: {q.data?.last_success_at ? new Date(String(q.data.last_success_at)).toLocaleString() : "never"}
              </p>
              <p className="text-muted-foreground">Last response time: {q.data?.last_response_ms ?? "—"} ms</p>
              {q.data?.last_error ? <p className="mt-1 text-destructive">Last error: {String(q.data.last_error)}</p> : null}
            </div>

            {testM.data ? (
              <div className="rounded border border-border p-3">
                <p className="text-xs text-muted-foreground">
                  HTTP {testM.data.httpStatus ?? "—"} · {testM.data.ms}ms
                </p>
                {testM.data.normalized ? (
                  <pre className="mt-2 max-h-56 overflow-auto font-mono text-[11px] text-primary">
                    {JSON.stringify(testM.data.normalized, null, 2)}
                  </pre>
                ) : (
                  <p className="mt-2 text-xs text-destructive">{testM.data.error}</p>
                )}
              </div>
            ) : null}
          </div>
        </Panel>
      </div>

      <Panel className="mt-5">
        <h2 className="display text-sm tracking-widest">FALLBACK BEHAVIOUR</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          When the API is unavailable the engine falls back to cached device records, then verified/uploaded specs, and finally to
          an estimated profile. Estimated results are labelled clearly for users and never silently presented as verified data.
        </p>
      </Panel>
    </AdminShell>
  );
}
