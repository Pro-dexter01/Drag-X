import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Fingerprint, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { getOwnerAccessStatus } from "@/lib/owner-access.functions";

export const Route = createFileRoute("/owner-access")({
  head: () => ({
    meta: [
      { title: "DRAG X Owner Access" },
      { name: "robots", content: "noindex,nofollow,noarchive" },
    ],
  }),
  component: OwnerAccess,
});

function OwnerAccess() {
  const navigate = useNavigate();
  const getStatus = useServerFn(getOwnerAccessStatus);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [ownerLabel, setOwnerLabel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [showSetup, setShowSetup] = useState(false);

  async function refreshOwnerStatus() {
    const { data } = await supabase.auth.getUser();
    setSignedIn(Boolean(data.user));
    if (!data.user) {
      setOwnerLabel(null);
      return;
    }
    try {
      const status = await getStatus({});
      setOwnerLabel(status.isOwner ? status.label : null);
    } catch {
      setOwnerLabel(null);
      toast.error("Owner status could not be verified. Please try again.");
    }
  }

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      setSignedIn(Boolean(data.user));
      if (data.user) {
        try {
          const status = await getStatus({});
          if (active) setOwnerLabel(status.isOwner ? status.label : null);
          if (active && status.isOwner) {
            await navigate({ to: "/calibrate", replace: true });
            return;
          }
        } catch {
          if (active) setOwnerLabel(null);
        }
      }
      if (active) setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      void refreshOwnerStatus();
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function passwordSignIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) throw signInError;

      const status = await getStatus({});
      if (!status.isOwner) {
        await supabase.auth.signOut();
        throw new Error("This account is not linked to Emrys10 Owner Premium.");
      }

      // Never delete a working passkey during setup. If one already exists, require passkey sign-in.
      const { data: existingPasskeys, error: listError } = await supabase.auth.passkey.list();
      if (listError) throw listError;
      if ((existingPasskeys ?? []).length > 0) {
        await supabase.auth.signOut();
        setSignedIn(false);
        throw new Error("A passkey is already registered. Please use “Sign in with passkey” instead of creating another.");
      }

      const { error: registerError } = await supabase.auth.registerPasskey();
      if (registerError) throw registerError;

      setSignedIn(true);
      setOwnerLabel(status.label ?? "Emrys10");
      toast.success("Passkey created. Opening your owner calibration…");
      await navigate({ to: "/calibrate", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Setup failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function passkeySignIn() {
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPasskey();
      if (error) throw error;
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new Error("Passkey sign-in did not create a session. Please try again.");
      const status = await getStatus({});
      if (!status.isOwner) {
        await supabase.auth.signOut();
        throw new Error("This account does not have DRAG X owner entitlement.");
      }
      toast.success("Emrys10 owner access verified. Opening Calibration…");
      await navigate({ to: "/calibrate", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Passkey sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function registerPasskey() {
    setBusy(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Please sign in to the verified owner account first.");
      const status = await getStatus({});
      if (!status.isOwner) throw new Error("This account does not have DRAG X owner entitlement.");
      const { data: existingPasskeys, error: listError } = await supabase.auth.passkey.list();
      if (listError) throw listError;
      if ((existingPasskeys ?? []).length > 0) {
        throw new Error("A passkey is already registered. Sign out and use “Sign in with passkey” instead.");
      }
      const { error } = await supabase.auth.registerPasskey();
      if (error) throw error;
      await supabase.auth.signOut();
      setSignedIn(false);
      setOwnerLabel(null);
      toast.success("Passkey created successfully. Taking you to Premium…");
      await navigate({ to: "/premium" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Passkey registration failed.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSignedIn(false);
    setOwnerLabel(null);
    toast.success("Signed out.");
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <Link to="/" className="text-xs text-white/50 transition hover:text-primary">Back to DRAG X</Link>
      </header>
      <main className="flex min-h-[75vh] items-center justify-center px-4 pb-16">
        <Panel className="w-full max-w-lg border-primary/15 bg-card/90 shadow-[0_24px_80px_-35px_var(--color-neon)]">
          <div className="mb-7 flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10">
              <Fingerprint className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-semibold tracking-[0.25em] text-primary uppercase">DRAG X / OWNER</p>
              <h1 className="display mt-1 text-2xl font-bold tracking-[0.08em]">PASSKEY ACCESS</h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Sign in securely with your existing device passkey or fingerprint. Premium access is verified by the server.
              </p>
            </div>
          </div>

          {checking ? (
            <p className="text-sm text-muted-foreground">Checking your secure session…</p>
          ) : (
            <>
              {ownerLabel ? (
                <div className="rounded-xl border border-primary/25 bg-primary/10 p-4">
                  <div className="flex items-center gap-2 text-primary"><ShieldCheck className="h-4 w-4" /><span className="text-sm font-semibold">{ownerLabel} · OWNER PREMIUM</span></div>
                  <p className="mt-2 text-sm text-white/65">Permanent owner entitlement verified for this signed-in account.</p>
                </div>
              ) : null}

              {signedIn ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {ownerLabel ? "Your owner account is signed in." : "You are signed in, but owner Premium has not been verified for this account."}
                  </p>
                  <NeonButton className="w-full" disabled={busy} onClick={registerPasskey}>
                    {busy ? "Please wait…" : "Register a passkey on this device"}
                  </NeonButton>
                  <NeonButton className="w-full" disabled={busy} onClick={() => void navigate({ to: "/" })}>Return to DRAG X</NeonButton>
                  <button type="button" onClick={signOut} className="w-full py-2 text-xs text-white/45 hover:text-primary">Sign out</button>
                </div>
              ) : (
                <>
                  <NeonButton className="w-full" disabled={busy} onClick={passkeySignIn}>
                    {busy ? "Waiting for passkey…" : "Sign in with passkey / fingerprint"}
                  </NeonButton>
                  <button type="button" onClick={() => setShowSetup(value => !value)} className="mt-5 w-full py-2 text-xs text-white/50 hover:text-primary">
                    {showSetup ? "Hide first-time setup" : "First time here? Create a passkey"}
                  </button>
                  {showSetup ? (
                    <div className="mt-4 border-t border-white/10 pt-5">
                      <p className="mb-4 text-sm leading-6 text-muted-foreground">
                        Only use this if you have never registered a passkey for Emrys10. Existing passkeys will not be deleted.
                      </p>
                      <form onSubmit={passwordSignIn} className="space-y-4">
                        <Field label="Account email">
                          <input className={inputClass} type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
                        </Field>
                        <Field label="Password">
                          <input className={inputClass} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
                        </Field>
                        <NeonButton className="w-full" disabled={busy}>
                          {busy ? "Checking account…" : "Create my first passkey"}
                        </NeonButton>
                      </form>
                    </div>
                  ) : null}
                </>
              )}
            </>
          )}
          <p className="mt-6 border-t border-white/10 pt-4 text-[11px] leading-5 text-muted-foreground">
            DRAG X will not automatically remove your registered passkeys. Keep your recovery method available.
          </p>
        </Panel>
      </main>
    </div>
  );
}
