import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminRegistrationStatus, claimAdminControlled } from "@/lib/admin-access.functions";

export const Route = createFileRoute("/x/register")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X Admin Registration" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: XRegister,
});

function XRegister() {
  const navigate = useNavigate();
  const status = useServerFn(adminRegistrationStatus);
  const claim = useServerFn(claimAdminControlled);
  const q = useQuery({ queryKey: ["x-admin-registration"], queryFn: () => status({}), retry: false });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session && q.data?.adminExists) navigate({ to: "/x/login", replace: true });
    });
  }, [q.data?.adminExists, navigate]);

  async function google() {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/x/register` } });
    if (error) { setBusy(false); toast.error(error.message); }
  }

  async function claimCurrent(displayName: string) {
    await claim({ data: { displayName } });
    toast.success("Admin account created.");
    navigate({ to: "/x", replace: true });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 10 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) return toast.error("Password needs 10+ characters, upper, lower and a number.");
    if (password !== confirm) return toast.error("Passwords do not match.");
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: name.trim() } } });
      if (error) throw error;
      if (!data.session) throw new Error("Supabase email confirmation is enabled. Disable it for this private bootstrap flow or use Google sign-in.");
      await claimCurrent(name.trim());
    } catch (error) {
      await supabase.auth.signOut();
      toast.error(error instanceof Error ? error.message : "Could not create the admin account.");
    } finally { setBusy(false); }
  }

  if (q.isLoading) return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">CHECKING REGISTRATION…</div>;
  if (q.data && (!q.data.allowAdminRegistration || q.data.adminExists)) return <div className="flex min-h-screen items-center justify-center bg-background px-4"><Panel className="w-full max-w-md text-center"><Logo className="mx-auto"/><h1 className="display mt-8 text-xl neon-text">REGISTRATION CLOSED</h1><p className="mt-3 text-sm text-muted-foreground">Admin account creation is disabled or has already been claimed.</p><NeonButton className="mt-6 w-full" onClick={()=>navigate({to:"/x/login"})}>GO TO SIGN IN</NeonButton></Panel></div>;

  return <div className="flex min-h-screen items-center justify-center bg-background px-4"><Panel className="w-full max-w-md"><div className="flex justify-center"><Logo/></div><h1 className="display mt-6 text-center text-2xl neon-text">CREATE ADMIN</h1><p className="mt-2 text-center text-sm text-muted-foreground">This page works only while admin account creation is enabled.</p><button type="button" onClick={google} disabled={busy} className="mt-6 flex w-full items-center justify-center gap-3 rounded-md border border-white/15 bg-white px-4 py-3 text-sm font-semibold text-black transition-all hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-50"><span>G</span> Create with Google</button><div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-muted-foreground"><span className="h-px flex-1 bg-border"/><span>or</span><span className="h-px flex-1 bg-border"/></div><form onSubmit={submit} className="space-y-4"><Field label="Admin name"><input className={inputClass} value={name} onChange={e=>setName(e.target.value)}/></Field><Field label="Email"><input className={inputClass} type="email" value={email} onChange={e=>setEmail(e.target.value)}/></Field><Field label="Password"><input className={inputClass} type="password" value={password} onChange={e=>setPassword(e.target.value)}/></Field><Field label="Confirm password"><input className={inputClass} type="password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></Field><NeonButton className="w-full" disabled={busy}>{busy?"CREATING…":"CREATE ADMIN ACCOUNT"}</NeonButton></form></Panel></div>;
}
