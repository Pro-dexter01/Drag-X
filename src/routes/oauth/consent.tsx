import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, ShieldCheck, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/oauth/consent")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Authorize — DRAG X" },
      { name: "description", content: "Review and authorize an OAuth application requesting access through DRAG X." },
    ],
  }),
  component: OAuthConsentPage,
});

type AuthorizationDetails = {
  client?: { name?: string; uri?: string };
  scope?: string;
  authorization_id?: string;
  redirect_url?: string;
};

function OAuthConsentPage() {
  const [details, setDetails] = useState<AuthorizationDetails | null>(null);
  const [authorizationId, setAuthorizationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const id = new URLSearchParams(window.location.search).get("authorization_id") ?? "";
      setAuthorizationId(id);

      if (!id) {
        setError("Missing authorization request.");
        setLoading(false);
        return;
      }

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
          setError("You must be signed in to authorize a third-party application.");
          setLoading(false);
          return;
        }

        const { data, error: detailsError } = await supabase.auth.oauth.getAuthorizationDetails(id);
        if (detailsError) throw detailsError;
        if (!data) throw new Error("Invalid authorization request.");

        if (!cancelled) {
          setDetails(data as AuthorizationDetails);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load the authorization request.");
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function decide(approve: boolean) {
    if (!authorizationId) return;
    setBusy(true);
    setError("");

    try {
      const result = approve
        ? await supabase.auth.oauth.approveAuthorization(authorizationId)
        : await supabase.auth.oauth.denyAuthorization(authorizationId);

      if (result.error) throw result.error;
      if (!result.data?.redirect_url) throw new Error("OAuth redirect URL was not returned.");
      window.location.assign(result.data.redirect_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to complete the authorization request.");
      setBusy(false);
    }
  }

  if (loading) {
    return <ConsentShell><p className="text-sm text-white/60">Loading authorization request…</p></ConsentShell>;
  }

  if (error) {
    return (
      <ConsentShell>
        <div className="rounded-2xl border border-red-400/20 bg-red-400/[.06] p-5 text-sm text-red-200">
          {error}
        </div>
        <button className="mt-5 w-full rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black" onClick={() => window.location.assign("/")}>
          Return to DRAG X
        </button>
      </ConsentShell>
    );
  }

  const clientName = details?.client?.name || "Unknown application";
  const scopes = (details?.scope || "").split(" ").filter(Boolean);

  return (
    <ConsentShell>
      <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/30 bg-primary/[.08] text-primary">
        <ShieldCheck className="h-6 w-6" />
      </div>
      <p className="text-[10px] tracking-[.28em] text-white/40">OAUTH AUTHORIZATION</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Authorize {clientName}</h1>
      <p className="mt-3 text-sm leading-6 text-white/60">
        This application is requesting access through your DRAG X account. Review the requested permissions before continuing.
      </p>

      <div className="mt-7 rounded-2xl border border-white/10 bg-white/[.03] p-4">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-white/40">Requested access</p>
        {scopes.length ? (
          <ul className="mt-3 space-y-2">
            {scopes.map((scope) => (
              <li key={scope} className="flex items-center gap-2 text-sm text-white/80">
                <Check className="h-4 w-4 text-primary" />
                {scope}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-white/60">No additional scopes were requested.</p>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-red-300">{error}</p>}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          disabled={busy}
          onClick={() => void decide(false)}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[.08] disabled:opacity-50"
        >
          <X className="h-4 w-4" />
          Deny
        </button>
        <button
          disabled={busy}
          onClick={() => void decide(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          {busy ? "Processing…" : "Approve"}
        </button>
      </div>
    </ConsentShell>
  );
}

function ConsentShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-black px-5 py-10 text-white sm:px-8">
      <div className="mx-auto flex min-h-[85vh] w-full max-w-lg items-center justify-center">
        <section className="w-full rounded-3xl border border-white/10 bg-white/[.025] p-6 shadow-2xl sm:p-8">
          <div className="mb-8 text-lg font-black tracking-[.18em]">DRAG X</div>
          {children}
        </section>
      </div>
    </main>
  );
}
