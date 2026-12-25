import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/app-header";
import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { LockKeyhole, UserRound, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { registerUsernameAccount, signInUsernameAccount } from "@/lib/account.functions";

export const Route = createFileRoute("/account")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    next: search.next === "/premium" ? "/premium" as const : undefined,
  }),
  head: () => ({ meta: [{ title: "DRAG X — Sign in or create an account" }] }),
  component: AccountPage,
});

function AccountPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanUsername = username.trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(cleanUsername)) {
      toast.error("Username must be 3–20 letters, numbers or underscores.");
      return;
    }
    if (password.length < 8) {
      toast.error("Use a password with at least 8 characters.");
      return;
    }
    if (mode === "signup" && password !== confirmPassword) {
      toast.error("Your passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const session = mode === "signup"
        ? await registerUsernameAccount({ data: { username: cleanUsername, password } })
        : await signInUsernameAccount({ data: { username: cleanUsername, password } });
      const { error } = await supabase.auth.setSession(session);
      if (error) throw error;

      localStorage.setItem("dragx.username", cleanUsername);
      localStorage.setItem("dragx.last-active", String(Date.now()));
      try { sessionStorage.removeItem("dragx.freeTrialNoticeSeen"); } catch {}
      toast.success(mode === "signup" ? "Your DRAG X account is ready." : "Welcome back.");
      if (next === "/premium") await navigate({ to: "/premium" });
      else await navigate({ to: "/calibrate" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not complete your account request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <AppHeader />
      <main className="mx-auto flex min-h-[80dvh] max-w-lg items-center px-4 py-10">
        <Panel className="w-full rounded-3xl border-white/10 bg-white/[.025] p-6 shadow-2xl sm:p-8">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/[.08] text-primary">
            <UserRound className="h-6 w-6" />
          </div>
          <p className="text-[9px] font-black tracking-[.3em] text-primary">DRAG X IDENTITY</p>
          <h1 className="display mt-2 text-3xl">
            {mode === "signup" ? "CREATE ACCOUNT." : "WELCOME BACK."}
          </h1>
          <p className="mt-2 text-xs leading-5 text-white/40">
            Sign up or sign in with a username and password. No email address or email verification required. Every account receives a permanent DRAG X ID automatically.
          </p>

          <div className="mt-6 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
            <button type="button" onClick={() => setMode("signup")} className={`rounded-lg py-2 text-[10px] font-black tracking-wider ${mode === "signup" ? "bg-primary text-black" : "text-white/45"}`}>SIGN UP</button>
            <button type="button" onClick={() => setMode("signin")} className={`rounded-lg py-2 text-[10px] font-black tracking-wider ${mode === "signin" ? "bg-primary text-black" : "text-white/45"}`}>SIGN IN</button>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            <Field label="Username">
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-white/30" />
                <input type="text" className={inputClass + " pl-10"} value={username} onChange={event => setUsername(event.target.value)} required minLength={3} maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="Choose a username" />
              </div>
            </Field>
            <Field label="Password">
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-white/30" />
                <input type={showPassword ? "text" : "password"} className={inputClass + " pl-10 pr-11"} value={password} onChange={event => setPassword(event.target.value)} required minLength={8} maxLength={128} autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder="At least 8 characters" />
                <button
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-white/40 transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            {mode === "signup" && (
              <Field label="Confirm password">
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-white/30" />
                  <input type={showConfirmPassword ? "text" : "password"} className={inputClass + " pl-10 pr-11"} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required minLength={8} maxLength={128} autoComplete="new-password" placeholder="Enter your password again" />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(value => !value)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-white/40 transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    aria-pressed={showConfirmPassword}
                    title={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
            )}
            <NeonButton type="submit" className="w-full" disabled={busy}>
              {busy ? "PLEASE WAIT…" : mode === "signup" ? "CREATE DRAG X ACCOUNT" : "SIGN IN"}
            </NeonButton>
          </form>

          <p className="mt-5 text-center text-[10px] leading-5 text-white/30">
            Your unique DRAG X ID is generated securely by the database and stays with your account.
          </p>
        </Panel>
      </main>
    </div>
  );
}
