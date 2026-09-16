import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/oauth/consent")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Authorize — DRAG X" },
      { name: "robots", content: "noindex,nofollow" },
      { name: "description", content: "Authorize an OAuth application through DRAG X." },
    ],
  }),
  component: OAuthConsentPage,
});

type AuthorizationDetails = {
  authorization_id: string;
  client_name?: string;
  redirect_uri?: string;
  scopes?: string[];
};

type AuthorizationRedirect = {
  redirect_url: string;
};

function OAuthConsentPage() {
  const authorizationId = new URLSearchParams(window.location.search).get("authorization_id");
  const [details, setDetails] = useState<AuthorizationDetails | null>(null);
  const [redirect, setRedirect] = useState<AuthorizationRedirect | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!isSupabaseConfigured()) {
        setLoading(false);
        return;
      }
      if (!authorizationId) {
        setLoading(false);
        return;
      }

      try {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!cancelled) setUser(authData.user ? { email: authData.user.email } : null);

        const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
        if (error) throw error;

        if (cancelled) return;
        if ("redirect_url" in data) {
          setRedirect(data);
        } else if ("authorization_id" in data) {
          setDetails(data);
        }
      } catch (error) {
        console.error("OAuth authorization lookup failed", error);
        if (!cancelled) toast.error("This authorization request is invalid or has expired.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [authorizationId]);

  useEffect(() => {
    if (redirect?.redirect_url) window.location.replace(redirect.redirect_url);
  }, [redirect]);

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      window.location.reload();
    } catch (error) {
      console.error("OAuth sign-in failed", error);
      toast.error(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function decide(approved: boolean) {
    if (!authorizationId) return;
    setBusy(true);
    try {
      const result = approved
        ? await supabase.auth.oauth.approveAuthorization(authorizationId)
        : await supabase.auth.oauth.denyAuthorization(authorizationId);
      if (result.error) throw result.error;
      if (!result.data?.redirect_url) throw new Error("Supabase did not return a redirect URL.");
      window.location.replace(result.data.redirect_url);
    } catch (error) {
      console.error("OAuth authorization decision failed", error);
      toast.error(error instanceof Error ? error.message : "Unable to complete authorization.");
      setBusy(false);
    }
  }

  if (!isSupabaseConfigured()) return <Status title="Supabase is not configured" message="Add the Supabase URL and publishable key to this deployment." />;
  if (loading) return <Status title="Checking authorization…" message="Verifying the OAuth request." />;
  if (!authorizationId) return <Status title="Invalid authorization request" message="The required authorization_id parameter is missing." />;
  if (redirect) return <Status title="Redirecting…" message="This authorization has already been granted." />;

  if (!user) {
    return (
      <Shell>
        <Panel className="w-full max-w-md rounded-3xl border-white/10 bg-white/[.025] p-6 sm:p-8">
          <p className="text-[10px] tracking-[.28em] text-muted-foreground">SECURE ACCESS</p>
          <h1 className="display mt-2 text-3xl tracking-tight">SIGN IN TO CONTINUE.</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Sign in to your DRAG X account before granting this application access.
          </p>
          <form onSubmit={signIn} className="mt-7 space-y-4">
            <input className={inputClass} type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
            <input className={inputClass} type="password" required autoComplete="current-password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} />
            <NeonButton className="w-full" disabled={busy}>{busy ? "SIGNING IN…" : "SIGN IN"}</NeonButton>
          </form>
        </Panel>
      </Shell>
    );
  }

  if (!details) return <Status title="Authorization unavailable" message="Supabase did not return valid authorization details." />;

  return (
    <Shell>
      <Panel className="w-full max-w-lg rounded-3xl border-white/10 bg-white/[.025] p-6 sm:p-8">
        <p className="text-[10px] tracking-[.28em] text-muted-foreground">OAUTH AUTHORIZATION</p>
        <h1 className="display mt-2 text-3xl tracking-tight">AUTHORIZE ACCESS.</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          <strong className="text-white">{details.client_name || "An application"}</strong> is requesting access to your DRAG X account.
        </p>

        <div className="mt-7 space-y-3 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm">
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Signed in as</span><span className="text-right">{user.email}</span></div>
          {details.scopes?.length ? <div className="flex justify-between gap-4"><span className="text-muted-foreground">Requested access</span><span className="text-right">{details.scopes.join(", ")}</span></div> : null}
          {details.redirect_uri ? <div className="break-all"><span className="text-muted-foreground">Redirect URI</span><p className="mt-1 text-xs">{details.redirect_uri}</p></div> : null}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" disabled={busy} onClick={() => decide(false)} className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold transition hover:bg-white/5 disabled:opacity-50">DENY</button>
          <NeonButton disabled={busy} onClick={() => decide(true)}>{busy ? "PROCESSING…" : "AUTHORIZE"}</NeonButton>
        </div>
      </Panel>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-black text-white">
      <header className="mx-auto flex max-w-6xl items-center px-5 py-6 sm:px-8"><Logo /></header>
      <main className="flex min-h-[78vh] items-center justify-center px-5 pb-16 sm:px-8">{children}</main>
    </div>
  );
}

function Status({ title, message }: { title: string; message: string }) {
  return (
    <Shell>
      <Panel className="w-full max-w-md rounded-3xl border-white/10 bg-white/[.025] p-6 sm:p-8 text-center">
        <h1 className="display text-2xl tracking-tight">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{message}</p>
      </Panel>
    </Shell>
  );
}
