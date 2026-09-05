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

const AUTH_METHODS = [
  { id: "TOKEN_HEADER", label: "Token Header", detail: "Authorization: Token {API_KEY}" },
  { id: "BEARER_HEADER", label: "Bearer Header", detail: "Authorization: Bearer {API_KEY}" },
  { id: "QUERY_PARAM", label: "Query Parameter", detail: "?key={API_KEY} (no Authorization header)" },
] as const;

const DEFAULT_URL = "https://api.mobileapi.dev/devices/search/?name={device}";

function MobileApiPage() {
  const qc = useQueryClient();
  const get = useServerFn(adminGetMobileApi);
  const save = useServerFn(adminSaveMobileApi);
  const test = useServerFn(adminTestMobileApi);

  const [url, setUrl] = useState(DEFAULT_URL);
  const [method, setMethod] = useState<string>("TOKEN_HEADER");
  const [key, setKey] = useState("");
  const [query, setQuery] = useState("Samsung Galaxy S23");

  const q = useQuery({ queryKey: ["admin-mobile-api"], queryFn: () => get({}), retry: false });

  useEffect(() => {
    if (!q.data) return;
    setUrl(q.data.api_url || DEFAULT_URL);
    setMethod(q.data.auth_method || "TOKEN_HEADER");
  }, [q.data]);

  const saveM = useMutation({
    mutationFn: () =>
      save({
        data: {
          api_url: url.trim() || DEFAULT_URL,
          auth_header: "Authorization",
          auth_method: method,
          api_key: key.trim() || null,
        },
      }),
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
      if (r.ok) toast.success(`Connected (HTTP 200) in ${r.ms}ms.`);
      else toast.error(r.error ?? "All authentication methods failed.");
      qc.invalidateQueries({ queryKey: ["admin-mobile-api"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Test failed"),
  });

  const status = q.data?.status ?? "NOT_CONFIGURED";

  return (
    <AdminShell title="MOBILEAPI.DEV INTEGRATION">
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <div className="flex items-center justify-between">
            <h2 className="display text-sm tracking-widest">CONFIGURATION</h2>
            <Badge tone={status === "CONNECTED" ? "neon" : status === "ERROR" ? "warn" : "muted"}>{status}</Badge>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Requests run on the server only; the key is never sent to the browser. Use <code>{"{device}"}</code> as the search
            placeholder.
          </p>
          <div className="mt-4 space-y-4">
            <Field label="Device search endpoint" hint={DEFAULT_URL}>
              <input className={inputClass} value={url} onChange={(e) => setUrl(e.target.value)} />
            </Field>

            <Field label="Authentication method" hint="Default: Token Header">
              <div className="space-y-2">
                {AUTH_METHODS.map((m) => (
                  <label key={m.id} className="flex items-start gap-3 text-sm text-muted-foreground">
                    <input
                      type="radio"
                      name="auth-method"
                      className="mt-1 h-4 w-4 accent-[var(--primary)]"
                      checked={method === m.id}
                      onChange={() => setMethod(m.id)}
                    />
                    <span>
                      <span className="text-foreground">{m.label}</span>
                      <span className="block font-mono text-[11px]">{m.detail}</span>
                    </span>
                  </label>
                ))}
              </div>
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
          <h2 className="display text-sm tracking-widest">CONNECTION TEST — ALL METHODS</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            Tests Token header, Bearer header and query-parameter authentication and shows the exact provider response.
          </p>
          <div className="mt-4 space-y-4">
            <Field label="Test device query">
              <input className={inputClass} value={query} onChange={(e) => setQuery(e.target.value)} />
            </Field>
            <NeonButton variant="outline" onClick={() => testM.mutate()} disabled={testM.isPending}>
              {testM.isPending ? "Testing…" : "Run Connection Test"}
            </NeonButton>

            <div className="rounded border border-border p-3 text-xs">
              <p className="text-muted-foreground">
                Last success: {q.data?.last_success_at ? new Date(String(q.data.last_success_at)).toLocaleString() : "never"}
              </p>
              <p className="text-muted-foreground">Last HTTP status: {q.data?.last_http_status ?? "—"}</p>
              <p className="text-muted-foreground">Last method used: {q.data?.last_auth_method ?? "—"}</p>
              <p className="text-muted-foreground">Last response time: {q.data?.last_response_ms ?? "—"} ms</p>
              {q.data?.last_error ? <p className="mt-1 text-destructive">Last error: {String(q.data.last_error)}</p> : null}
              {q.data?.last_response_body ? (
                <pre className="mt-2 max-h-40 overflow-auto font-mono text-[11px] text-muted-foreground">
                  {String(q.data.last_response_body)}
                </pre>
              ) : null}
            </div>
          </div>
        </Panel>
      </div>

      {testM.data ? (
        <Panel className="mt-5">
          <div className="flex items-center justify-between">
            <h2 className="display text-sm tracking-widest">MOBILEAPI CONNECTION STATUS</h2>
            <Badge tone={testM.data.ok ? "neon" : "warn"}>{testM.data.ok ? "CONNECTED" : "NOT CONNECTED"}</Badge>
          </div>
          <p className="mt-2 font-mono text-[11px] text-muted-foreground">Endpoint: {testM.data.endpointTemplate}</p>
          <p className="font-mono text-[11px] text-muted-foreground">
            Device test: {testM.data.query} · API key stored: {testM.data.keySet ? "yes" : "no"}
          </p>

          <div className="mt-4 space-y-3">
            {testM.data.attempts.map((a) => (
              <div key={a.authMethod} className="rounded border border-border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={a.ok ? "neon" : "warn"}>{a.ok ? "HTTP 200" : `HTTP ${a.status ?? "—"}`}</Badge>
                  <span className="text-xs text-foreground">{a.authLabel}</span>
                  <span className="text-[11px] text-muted-foreground">{a.ms}ms</span>
                </div>
                <p className="mt-2 break-all font-mono text-[11px] text-muted-foreground">{a.endpoint}</p>
                {a.diagnostic ? <p className="mt-1 text-xs text-destructive">{a.diagnostic}</p> : null}
                {a.apiMessage ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Actual API message: <span className="text-foreground">{a.apiMessage}</span>
                  </p>
                ) : null}
                <pre className="mt-2 max-h-40 overflow-auto font-mono text-[11px] text-muted-foreground">{a.bodyPreview}</pre>
              </div>
            ))}
          </div>

          {testM.data.normalized ? (
            <div className="mt-4 rounded border border-border p-3">
              <p className="text-xs text-primary">Device found — normalized specs</p>
              <pre className="mt-2 max-h-56 overflow-auto font-mono text-[11px] text-primary">
                {JSON.stringify(testM.data.normalized, null, 2)}
              </pre>
            </div>
          ) : null}
        </Panel>
      ) : null}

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
