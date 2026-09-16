import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { LanguageMenu } from "@/lib/i18n";

export const Route = createFileRoute("/username")({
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
  const [username, setUsername] = useState("");

  function continueToPremium() {
    const value = username.trim();
    if (value.length < 3) {
      toast.error("Enter at least 3 characters for your username.");
      return;
    }
    sessionStorage.setItem("dragx.username", value);
    void navigate({ to: "/premium" });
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

          <div className="mt-7">
            <Field label="Username">
              <input
                className={inputClass}
                value={username}
                maxLength={24}
                autoFocus
                placeholder="Enter your username"
                onChange={(event) => setUsername(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") continueToPremium();
                }}
              />
            </Field>
          </div>

          <NeonButton className="mt-5 w-full" onClick={continueToPremium}>
            CONTINUE TO PREMIUM
            <ArrowRight className="h-4 w-4" />
          </NeonButton>

          <Link to="/" className="mt-5 block text-center text-xs text-muted-foreground transition hover:text-white">
            Back to Drag X
          </Link>
        </Panel>
      </main>
    </div>
  );
}
