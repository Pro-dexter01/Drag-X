import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminMe } from "@/lib/admin.functions";

export const Route = createFileRoute("/x/login")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X Control Access" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: XLogin,
});

function XLogin() {
  const navigate = useNavigate();
  const me = useServerFn(adminMe);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function finishAuth() {
    await me({});
    navigate({ to: "/x", replace: true });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      await finishAuth();
    } catch (error) {
      await supabase.auth.signOut();
      toast.error(error instanceof Error && /invalid login credentials/i.test(error.message) ? "Incorrect email or password." : "Admin authorization failed.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/x` },
    });
    if (error) {
      setBusy(false);
      toast.error(error.message);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Panel className="w-full max-w-md border-white/10 bg-black/80 shadow-[0_30px_100px_-40px_rgba(255,122,0,.55)]">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <p className="text-center text-[10px] tracking-[.35em] text-muted-foreground">PRIVATE CONTROL CENTER</p>
        <h1 className="display mt-2 text-center text-2xl neon-text">SIGN IN</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">Authorized administrators only.</p>
        <button type="button" onClick={google} disabled={busy} className="mt-6 flex w-full items-center justify-center gap-3 rounded-md border border-white/15 bg-white px-4 py-3 text-sm font-semibold text-black transition-all hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0.5 disabled:opacity-50">
          <span className="text-base">G</span> Continue with Google
        </button>
        <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-muted-foreground"><span className="h-px flex-1 bg-border"/><span>or</span><span className="h-px flex-1 bg-border"/></div>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email"><input className={inputClass} type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} /></Field>
          <Field label="Password"><input className={inputClass} type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} /></Field>
          <NeonButton className="w-full" disabled={busy}>{busy ? "VERIFYING…" : "SIGN IN"}</NeonButton>
        </form>
      </Panel>
    </div>
  );
}
