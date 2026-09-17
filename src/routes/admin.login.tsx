import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminMe } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/login")({
  head: () => ({ meta: [{ title: "DragX Admin" }, { name: "robots", content: "noindex,nofollow,noarchive" }] }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const me = useServerFn(adminMe);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      await me({});
      navigate({ to: "/admin", replace: true });
    } catch (error) {
      console.error("Admin sign-in failed", error);
      await supabase.auth.signOut();
      const message = error instanceof Error ? error.message : "Unable to sign in.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <div className="hidden items-center gap-2 text-[10px] font-medium tracking-[0.22em] text-muted-foreground uppercase sm:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          Secure Control Center
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-4 sm:pt-0">
        <Panel className="w-full max-w-md overflow-hidden border-primary/15 bg-card/90 shadow-[0_24px_80px_-35px_var(--color-neon)]">
          <div className="mb-7 flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 shadow-[0_0_24px_-8px_var(--color-neon)]">
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-semibold tracking-[0.25em] text-primary uppercase">DragX / Admin</p>
              <h1 className="display mt-1 text-2xl font-bold tracking-[0.08em] text-foreground">CONTROL CENTER</h1>
              <p className="mt-1 text-sm text-muted-foreground">Sign in with the authorized administrator account.</p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Field label="Email">
              <input
                className={inputClass}
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>

            <Field label="Password">
              <div className="relative">
                <input
                  className={`${inputClass} pr-11`}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground transition-colors hover:text-primary"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            <NeonButton className="mt-2 w-full" disabled={busy}>
              {busy ? "Authenticating…" : "Sign in to DragX"}
            </NeonButton>
          </form>

          <div className="mt-6 border-t border-border/70 pt-4 text-center">
            <p className="text-[11px] leading-5 text-muted-foreground">
              Administrator access is private. Email verification is not required once the account is confirmed.
            </p>
            <Link
              to="/admin/register"
              className="mt-3 inline-block text-[10px] font-semibold tracking-[0.2em] text-muted-foreground uppercase transition-colors hover:text-primary"
            >
              Bootstrap admin account
            </Link>
          </div>
        </Panel>
      </main>
    </div>
  );
}
