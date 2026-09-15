import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { DXBackground } from "@/components/DXBackground";
import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { setStoredAccessKey } from "@/lib/access-client";
import { redeemAccessKey } from "@/lib/access.functions";
import { LanguageMenu, useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/access-key")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Access Key — DRAG X Premium Calibration" },
      {
        name: "description",
        content: "Enter your DRAG X access key to unlock the premium device calibration engine.",
      },
      { property: "og:title", content: "DRAG X Access Key" },
      { property: "og:description", content: "Unlock the DRAG X calibration engine with your access key." },
    ],
  }),
  component: AccessKeyPage,
});

function AccessKeyPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const redeem = useServerFn(redeemAccessKey);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = code.trim().toUpperCase();
    if (value.length < 4) {
      toast.error("Enter your access key.");
      return;
    }
    setBusy(true);
    try {
      const res = await redeem({ data: { key: value } });
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      setStoredAccessKey(value);
      toast.success("Access unlocked.");
      navigate({ to: "/calibrate", replace: true });
    } catch {
      toast.error("We could not verify your key right now. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <DXBackground />
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-5">
        <Logo />
        <LanguageMenu />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <Panel className="w-full max-w-md">
          <h1 className="display text-xl tracking-widest neon-text">{t("key.title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("key.body")}</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label={t("key.title")}>
              <input
                className={`${inputClass} font-mono tracking-widest uppercase`}
                placeholder={t("key.placeholder")}
                value={code}
                maxLength={64}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </Field>
            <NeonButton className="w-full" disabled={busy}>
              {busy ? "VERIFYING…" : t("key.unlock")}
            </NeonButton>
          </form>
        </Panel>
      </main>
    </div>
  );
}
