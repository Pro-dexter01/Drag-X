import { FormEvent, useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, LogOut, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { getOwnerAccessStatus } from "@/lib/owner-access.functions";
import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { AppHeader } from "@/components/app-header";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { publicText } from "@/lib/public-copy";

export const Route = createFileRoute("/username")({
  ssr: false,
  head: () => ({ meta: [{ title: "Your Username — DRAG X" }, { name: "description", content: "Enter your DRAG X username to begin calibration." }] }),
  component: UsernamePage,
});

const USERNAME_KEY = "dragx.username";
const USERNAME_PATTERN = /^[A-Za-z0-9_ .-]{3,24}$/;

function UsernamePage() {
  const { lang } = useI18n();
  const tx = (key: string) => publicText(lang, key);
  const navigate = useNavigate();
  const getOwnerStatus = useServerFn(getOwnerAccessStatus);
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(USERNAME_KEY) ?? window.sessionStorage.getItem(USERNAME_KEY) ?? "";
      if (saved) {
        setUsername(saved);
        // Keep the existing profile active across visits; the user can switch only by choosing EXIT.
        if (saved.toLowerCase() === "emrys10") {
          void (async () => {
            try {
              const { data } = await supabase.auth.getUser();
              if (data.user) {
                const status = await getOwnerStatus({});
                await navigate({ to: status.isOwner ? "/calibrate" : "/owner-access", replace: true });
              } else {
                await navigate({ to: "/owner-access", replace: true });
              }
            } catch {
              await navigate({ to: "/owner-access", replace: true });
            }
          })();
        } else {
          void navigate({ to: "/premium", replace: true });
        }
      }
    } catch {
      setUsername("");
    }
  }, [navigate]);

  function exit() {
    try {
      window.sessionStorage.removeItem(USERNAME_KEY);
    window.localStorage.removeItem(USERNAME_KEY);
    } catch {}
    void navigate({ to: "/" });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = username.trim();
    if (!USERNAME_PATTERN.test(value)) {
      toast.error("Use 3–24 letters, numbers, spaces, dots, hyphens or underscores.");
      return;
    }

    setBusy(true);
    try {
      window.sessionStorage.setItem(USERNAME_KEY, value);
      window.localStorage.setItem(USERNAME_KEY, value);
      if (value.toLowerCase() === "emrys10") {
        // The username is only a route selector. Premium is granted only after passkey sign-in
        // and the server-side owner entitlement check on the owner page.
        const { data: sessionData } = await supabase.auth.getUser();
        if (sessionData.user) {
          try {
            const status = await getOwnerStatus({});
            await navigate({ to: status.isOwner ? "/calibrate" : "/owner-access" });
          } catch {
            await navigate({ to: "/owner-access" });
          }
          return;
        }
        const { error } = await supabase.auth.signInWithPasskey();
        if (!error) {
          try {
            const status = await getOwnerStatus({});
            await navigate({ to: status.isOwner ? "/calibrate" : "/owner-access" });
          } catch {
            await navigate({ to: "/owner-access" });
          }
          return;
        }
        // No usable passkey yet (or the user cancelled): show the one-time email/password setup.
        toast.info("Use the existing owner account email and password to create your passkey.");
        await navigate({ to: "/owner-access" });
        return;
      }
      await navigate({ to: "/premium" });
    } catch {
      setBusy(false);
      toast.error("Could not continue. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <AppHeader />
      <main className="flex min-h-[calc(100vh-76px)] items-center justify-center px-5 pb-16 pt-8 sm:px-8">
        <Panel className="w-full max-w-lg rounded-3xl border-white/10 bg-white/[.025] p-6 shadow-2xl shadow-black/40 sm:p-8">
          <div className="mb-7 flex items-start justify-between gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/30 bg-primary/[.08] text-primary">
              <UserRound className="h-5 w-5" />
            </div>
            <button type="button" onClick={exit} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.025] px-3 py-2 text-[9px] font-bold tracking-[.16em] text-white/45 transition hover:border-primary/25 hover:bg-primary/[.05] hover:text-primary">
              <LogOut className="h-3.5 w-3.5" />EXIT
            </button>
          </div>
          <p className="text-[10px] tracking-[.28em] text-primary">{tx("username.eyebrow")}</p>
          <h1 className="display mt-2 text-3xl tracking-tight sm:text-4xl">{tx("username.title")}</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{tx("username.body")}</p>
          <form onSubmit={submit} className="mt-7">
            <Field label={tx("username.label")}><input className={inputClass} value={username} maxLength={24} minLength={3} autoFocus autoComplete="nickname" spellCheck={false} placeholder={tx("username.placeholder")} onChange={event => setUsername(event.target.value)} /></Field>
            <p className="mt-2 text-[10px] text-muted-foreground">{tx("username.hint")}</p>
            <NeonButton type="submit" className="mt-5 w-full" disabled={busy}>{busy ? tx("username.busy") : tx("username.submit")}{!busy && <ArrowRight className="h-4 w-4" />}</NeonButton>
          </form>
          <Link to="/" className="mt-5 block w-full text-center text-xs text-muted-foreground transition hover:text-white">{tx("username.back")}</Link>
        </Panel>
      </main>
    </div>
  );
}
