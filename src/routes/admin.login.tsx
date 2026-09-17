import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminMe } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "DRAG X Admin" },
      { name: "robots", content: "noindex,nofollow,noarchive" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const me = useServerFn(adminMe);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

      // Authentication alone is not enough. adminMe performs the server-side
      // role check before this account is allowed into the control center.
      await me({});
      navigate({ to: "/admin", replace: true });
    } catch (error) {
      console.error("Admin sign-in failed", error);
      await supabase.auth.signOut();
      const message = error instanceof Error && /invalid login credentials/i.test(error.message)
        ? "Incorrect email or password."
        : "This account is not authorized for the DRAG X admin panel.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center px-4 py-5">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <Panel className="w-full max-w-md">
          <h1 className="display text-xl tracking-widest neon-text">ADMIN LOGIN</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Private control center. Authorized administrator account required.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label="Email">
              <input
                className={inputClass}
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Password">
              <input
                className={inputClass}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <NeonButton className="w-full" disabled={busy}>
              {busy ? "Verifying…" : "Login"}
            </NeonButton>
          </form>
        </Panel>
      </main>
    </div>
  );
}
