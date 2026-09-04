import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminBootstrapStatus, claimAdmin } from "@/lib/admin.functions";

const schema = z
  .object({
    displayName: z.string().trim().min(2, "Name must be at least 2 characters").max(40),
    email: z.string().trim().email("Enter a valid email").max(255),
    password: z
      .string()
      .min(10, "Password must be at least 10 characters")
      .max(72)
      .regex(/[A-Z]/, "Include an uppercase letter")
      .regex(/[a-z]/, "Include a lowercase letter")
      .regex(/[0-9]/, "Include a number"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const Route = createFileRoute("/admin/register")({
  head: () => ({ meta: [{ title: "Admin Registration — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: AdminRegister,
});

function AdminRegister() {
  const navigate = useNavigate();
  const status = useServerFn(adminBootstrapStatus);
  const claim = useServerFn(claimAdmin);
  const [form, setForm] = useState({ displayName: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);

  const bootstrap = useQuery({ queryKey: ["admin-bootstrap"], queryFn: () => status({}) });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]!.message);
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { emailRedirectTo: window.location.origin, data: { display_name: parsed.data.displayName } },
      });
      if (error && !/already registered/i.test(error.message)) throw error;
      if (!data.session) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (signInError) throw new Error("Could not establish a session for this account.");
      }
      await claim({ data: { displayName: parsed.data.displayName } });
      toast.success("Admin account created.");
      navigate({ to: "/admin", replace: true });
    } catch (err) {
      console.error("Admin registration failed", err);
      const message = err instanceof Error && /already registered|already been registered|user already/i.test(err.message)
        ? "An account with this email already exists."
        : "Unable to create the admin account. Please try again.";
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
          <h1 className="display text-xl tracking-widest neon-text">ADMIN REGISTRATION</h1>
          {bootstrap.data?.adminExists ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-destructive">
                An admin account already exists. Registration is closed — sign in with your admin credentials.
              </p>
              <Link to="/admin/login">
                <NeonButton variant="outline" className="w-full">
                  Go to Admin Login
                </NeonButton>
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                This creates the first, permanent admin account. It is stored in the production database.
              </p>
              <form onSubmit={submit} className="mt-6 space-y-4">
                <Field label="Admin name">
                  <input
                    className={inputClass}
                    value={form.displayName}
                    onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  />
                </Field>
                <Field label="Email">
                  <input
                    className={inputClass}
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </Field>
                <Field label="Password" hint="Min 10 characters, upper + lower case and a number">
                  <input
                    className={inputClass}
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </Field>
                <Field label="Confirm password">
                  <input
                    className={inputClass}
                    type="password"
                    value={form.confirm}
                    onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                  />
                </Field>
                <NeonButton className="w-full" disabled={busy}>
                  {busy ? "Creating…" : "Create Admin Account"}
                </NeonButton>
              </form>
            </>
          )}
        </Panel>
      </main>
    </div>
  );
}
