import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminBootstrapStatus } from "@/lib/admin.functions";
import { createFirstAdmin } from "@/lib/admin.bootstrap.functions";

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
  head: () => ({ meta: [{ title: "Admin Registration — DragX" }, { name: "robots", content: "noindex" }] }),
  component: AdminRegister,
});

function AdminRegister() {
  const navigate = useNavigate();
  const status = useServerFn(adminBootstrapStatus);
  const createAdmin = useServerFn(createFirstAdmin);
  const [form, setForm] = useState({ displayName: "", email: "", password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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
      await createAdmin({ data: {
        displayName: parsed.data.displayName,
        email: parsed.data.email,
        password: parsed.data.password,
      } });

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (signInError) throw signInError;

      toast.success("Admin account created and confirmed.");
      navigate({ to: "/admin", replace: true });
    } catch (err) {
      console.error("Admin registration failed", err);
      const message = err instanceof Error ? err.message : "Unable to create the admin account.";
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
              <p className="text-sm text-destructive">An admin account already exists. Registration is closed — sign in with your admin credentials.</p>
              <Link to="/admin/login">
                <NeonButton variant="outline" className="w-full">Go to Admin Login</NeonButton>
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">Create the first permanent DragX administrator. Email verification is handled automatically — no verification link is required.</p>
              <form onSubmit={submit} className="mt-6 space-y-4">
                <Field label="Admin name">
                  <input className={inputClass} autoComplete="name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
                </Field>
                <Field label="Email">
                  <input className={inputClass} autoComplete="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </Field>
                <Field label="Password" hint="Min 10 characters, upper + lower case and a number">
                  <div className="relative">
                    <input className={`${inputClass} pr-11`} autoComplete="new-password" type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                    <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-3 text-muted-foreground hover:text-foreground" onClick={() => setShowPassword((value) => !value)}>
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </Field>
                <Field label="Confirm password">
                  <div className="relative">
                    <input className={`${inputClass} pr-11`} autoComplete="new-password" type={showConfirm ? "text" : "password"} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
                    <button type="button" aria-label={showConfirm ? "Hide password" : "Show password"} className="absolute inset-y-0 right-3 text-muted-foreground hover:text-foreground" onClick={() => setShowConfirm((value) => !value)}>
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </Field>
                <NeonButton className="w-full" disabled={busy}>{busy ? "Creating…" : "Create Admin Account"}</NeonButton>
              </form>
            </>
          )}
        </Panel>
      </main>
    </div>
  );
}
