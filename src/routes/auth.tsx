import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { MatrixRain } from "@/components/MatrixRain";
import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in — DRAG X Premium Calibration" },
      { name: "description", content: "Sign in to DRAG X to purchase premium access and run device calibration." },
      { property: "og:title", content: "Sign in — DRAG X" },
      { property: "og:description", content: "Access your DRAG X premium calibration account." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/calibrate", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]!.message);
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) {
          toast.success("Account created. Check your email to confirm, then sign in.");
          setMode("signin");
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) throw error;
      }
      navigate({ to: "/calibrate", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <MatrixRain variant="green" />
      <header className="mx-auto flex w-full max-w-6xl items-center px-4 py-5">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <Panel className="w-full max-w-md">
          <h1 className="display text-xl tracking-widest neon-text">
            {mode === "signin" ? "ACCESS ACCOUNT" : "CREATE ACCESS"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Premium entitlement is tied to your DRAG X account and verified by the backend.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label="Email">
              <input
                className={inputClass}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Password" hint="Minimum 8 characters">
              <input
                className={inputClass}
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <NeonButton className="w-full" disabled={busy}>
              {busy ? "Working…" : mode === "signin" ? "Sign In" : "Create Account"}
            </NeonButton>
          </form>
          <button
            className="mt-4 w-full text-xs tracking-widest text-muted-foreground uppercase hover:text-primary"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          >
            {mode === "signin" ? "No account? Create one" : "Already have an account? Sign in"}
          </button>
        </Panel>
      </main>
    </div>
  );
}
