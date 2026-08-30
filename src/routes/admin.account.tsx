import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Field, NeonButton, Panel, Stat, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminMe } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/account")({
  head: () => ({ meta: [{ title: "Admin Account — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: AdminAccountPage,
});

function AdminAccountPage() {
  const me = useServerFn(adminMe);
  const q = useQuery({ queryKey: ["admin-me"], queryFn: () => me({}), retry: false });

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (next.length < 10) {
      toast.error("New password must be at least 10 characters.");
      return;
    }
    if (next !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: next, current_password: current } as {
        password: string;
        current_password: string;
      });
      if (error) throw error;
      toast.success("Password updated.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update password.");
    } finally {
      setBusy(false);
    }
  }

  const p = q.data?.profile as Record<string, unknown> | null | undefined;

  return (
    <AdminShell title="ADMIN ACCOUNT">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Role" value="ADMIN" hint="Full system access, payment bypass" />
        <Stat label="Email" value={<span className="text-base">{String(p?.["email"] ?? "—")}</span>} />
        <Stat
          label="Last login"
          value={<span className="text-base">{p?.["last_login"] ? new Date(String(p["last_login"])).toLocaleString() : "—"}</span>}
        />
      </div>

      <Panel className="mt-5 max-w-lg">
        <h2 className="display text-sm tracking-widest">CHANGE PASSWORD</h2>
        <form onSubmit={changePassword} className="mt-4 space-y-4">
          <Field label="Current password">
            <input className={inputClass} type="password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </Field>
          <Field label="New password" hint="Minimum 10 characters">
            <input className={inputClass} type="password" value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
          <Field label="Confirm new password">
            <input className={inputClass} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          <NeonButton disabled={busy}>{busy ? "Updating…" : "Update Password"}</NeonButton>
        </form>
      </Panel>

      <Panel className="mt-5">
        <h2 className="display text-sm tracking-widest">SECURITY NOTES</h2>
        <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
          <li>· Admin registration closes permanently once the first admin account exists.</li>
          <li>· Every privileged action is written to the audit log.</li>
          <li>· API credentials are stored server-side and never sent to the browser.</li>
        </ul>
      </Panel>
    </AdminShell>
  );
}
