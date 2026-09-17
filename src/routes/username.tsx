import { FormEvent, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { AppHeader } from "@/components/app-header";
import { saveUsername } from "@/lib/username.functions";

export const Route = createFileRoute("/username")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Your Username — DRAG X" },
      { name: "description", content: "Enter your DRAG X username to begin calibration." },
    ],
  }),
  component: UsernamePage,
});

function UsernamePage() {
  const navigate = useNavigate();
  const save = useServerFn(saveUsername);
  const [username, setUsername] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.sessionStorage.getItem("dragx.username") ?? "";
  });
  const [busy, setBusy] = useState(false);

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const value = username.trim();
    if (!/^[A-Za-z0-9_ .-]{3,24}$/.test(value)) {
      toast.error("Use 3–24 letters, numbers, spaces, dots, hyphens or underscores.");
      return;
    }

    setBusy(true);
    try {
      await save({ data: { username: value } });
      window.sessionStorage.setItem("dragx.username", value);
      await navigate({ to: "/premium" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your username.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <LanguageMenu />
      </header>

      <main className="flex min-h-[78vh] items-center justify-center px-5 pb-16 sm:px-8">
        <Panel className="w-full max-w-lg rounded-3xl border-white/10 bg-white/[.025] p-6 sm:p-8">
          <div className="mb-7 flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/30 bg-primary/[.08] text-primary">
            <UserRound className="h-5 w-5" />
          </div>
          <p className="text-[10px] tracking-[.28em] text-muted-foreground">STEP 01</p>
          <h1 className="display mt-2 text-3xl tracking-tight sm:text-4xl">IDENTIFY YOUR PROFILE.</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Choose the username you want attached to your DRAG X calibration.
          </p>

          <form onSubmit={submit} className="mt-7">
            <Field label="Username">
              <input
                className={inputClass}
                value={username}
                maxLength={24}
                autoFocus
                placeholder="Enter your username"
                onChange={(event) => setUsername(event.target.value)}
              />
            </Field>

            <NeonButton className="mt-5 w-full" disabled={busy}>
              {busy ? "SAVING…" : "CONTINUE TO PREMIUM"}
              <ArrowRight className="h-4 w-4" />
            </NeonButton>
          </form>

          <button
            type="button"
            onClick={() => navigate({ to: "/" })}
            className="mt-5 block w-full text-center text-xs text-muted-foreground transition hover:text-white"
          >
            Back to Drag X
          </button>
        </Panel>
      </main>
    </div>
  );
}
