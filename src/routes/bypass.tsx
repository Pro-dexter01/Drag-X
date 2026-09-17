import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CheckCircle2, ExternalLink, KeyRound, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { PlatformLogo } from "@/components/PlatformLogo";
import { PLATFORM_ACTION } from "@/lib/access-client";
import { LanguageMenu, useI18n } from "@/lib/i18n";
import { publicConfigQuery, socialLinksQuery } from "@/lib/public-config";
import { saveUsername } from "@/lib/username.functions";

export const Route = createFileRoute("/bypass")({
  ssr: false,
  head: () => ({ meta: [{ title: "Social Access — DRAG X" }, { name: "description", content: "Complete the DRAG X social access step to receive your access key." }] }),
  component: BypassPage,
});

function BypassPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const save = useServerFn(saveUsername);
  const { data: config, isLoading: configLoading } = useQuery(publicConfigQuery);
  const { data: links, isLoading: linksLoading } = useQuery(socialLinksQuery);
  const [opened, setOpened] = useState<string[]>([]);
  const [username, setUsername] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [seconds, setSeconds] = useState(8);

  const activeLinks = links ?? [];
  const needsSocialUsername = activeLinks.some((link) => /^(tiktok|youtube)$/i.test(link.platform));

  useEffect(() => {
    if (!verifying) return;
    if (seconds <= 0) {
      navigate({ to: "/access-key", replace: true });
      return;
    }
    const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [verifying, seconds, navigate]);

  useEffect(() => {
    if (!configLoading && config && !config.app.bypass_premium_enabled) {
      navigate({ to: "/premium", replace: true });
    }
  }, [config, configLoading, navigate]);

  function openChannel(id: string, url: string) {
    window.open(url, "_blank", "noopener,noreferrer");
    setOpened((current) => (current.includes(id) ? current : [...current, id]));
  }

  async function continueToKey() {
    if (needsSocialUsername) {
      const value = username.trim().replace(/^@+/, "");
      if (!/^[A-Za-z0-9._-]{2,40}$/.test(value)) {
        toast.error("Enter your TikTok or YouTube username before continuing.");
        return;
      }
      try {
        await save({ data: { username: value } });
        window.sessionStorage.setItem("dragx.social-username", value);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save your social username.");
        return;
      }
    }

    if (activeLinks.length && opened.length < activeLinks.length) {
      toast.error("Open every available channel before continuing.");
      return;
    }
    setVerifying(true);
  }

  if (configLoading || linksLoading) {
    return <div className="min-h-screen bg-background"><header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5"><Logo /><LanguageMenu /></header><main className="mx-auto max-w-3xl px-4 py-24 text-center"><p className="text-xs font-medium tracking-[.3em] text-muted-foreground">LOADING ACCESS</p></main></div>;
  }

  if (!config?.app.bypass_premium_enabled) return null;

  const progress = activeLinks.length ? Math.round((opened.length / activeLinks.length) * 100) : 100;

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5"><Logo /><LanguageMenu /></header>
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-5">
        <section className="mx-auto max-w-3xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/[.06] shadow-[0_0_55px_rgba(255,115,0,.13)]"><KeyRound className="h-7 w-7 text-primary" /></div>
          <p className="mt-7 text-[10px] font-bold tracking-[.38em] text-primary">DRAG X · BYPASS ACCESS</p>
          <h1 className="display mt-3 text-3xl tracking-[.12em] text-white sm:text-5xl">SOCIAL ACCESS</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">Open the configured DRAG X social channels, provide your social username when required, then continue to the access-key verification.</p>
        </section>

        {needsSocialUsername && (
          <section className="mx-auto mt-8 max-w-4xl rounded-2xl border border-primary/20 bg-primary/[.035] p-5 sm:p-6">
            <p className="text-[10px] font-bold tracking-[.28em] text-primary">SOCIAL IDENTITY</p>
            <h2 className="mt-1 text-lg font-bold text-white">Enter your TikTok / YouTube username</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">This is required when TikTok or YouTube is one of the configured access channels.</p>
            <div className="mt-5"><Field label="SOCIAL USERNAME"><input className={inputClass} value={username} maxLength={40} placeholder="@yourusername" onChange={(event) => setUsername(event.target.value)} /></Field></div>
          </section>
        )}

        <section className="mx-auto mt-8 max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-white/[.018] p-5 shadow-2xl sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] font-bold tracking-[.28em] text-primary">STEP 01</p><h2 className="display mt-1 text-lg tracking-wider text-white">CONNECT TO DRAG X</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Open every configured channel. The available channels and links are controlled by the administrator.</p></div><div className="min-w-[170px]"><div className="mb-2 flex justify-between text-[10px] font-semibold tracking-wider text-muted-foreground"><span>ACCESS PROGRESS</span><span className="text-primary">{progress}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} /></div></div></div>
          {activeLinks.length ? <div className="mt-6 grid gap-4 sm:grid-cols-2">{activeLinks.map((link, index) => { const done = opened.includes(link.id); return <article key={link.id} className={`group relative overflow-hidden rounded-2xl border p-5 transition-all duration-200 ${done ? "border-primary/35 bg-primary/[.045]" : "border-white/10 bg-black/20 hover:-translate-y-0.5 hover:border-primary/25 hover:bg-white/[.025]"}`}><div className="relative flex items-center gap-4"><div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${done ? "border-primary/30 bg-primary/[.08]" : "border-white/10 bg-white/[.035]"}`}><PlatformLogo platform={link.platform} className="h-7 w-7 text-primary" /></div><div className="min-w-0 flex-1"><p className="text-[9px] font-semibold tracking-[.25em] text-muted-foreground">CHANNEL {String(index + 1).padStart(2, "0")}</p><p className="display mt-1 truncate text-base tracking-wider text-white">{link.label ?? link.platform}</p><p className="mt-1 text-[11px] text-muted-foreground">Official DRAG X channel</p></div>{done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" /> : <span className="h-2 w-2 shrink-0 rounded-full bg-white/20" />}</div><button type="button" onClick={() => openChannel(link.id, link.url)} className="relative mt-5 flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[.035] px-4 py-3 text-left transition hover:border-primary/30 hover:bg-primary/[.055]"><span className="text-xs font-bold tracking-wider text-white">{link.action_text || PLATFORM_ACTION[link.platform] || "OPEN CHANNEL"}</span><ExternalLink className="h-4 w-4 text-primary" /></button></article>; })}</div> : <Panel className="mt-6 text-center"><p className="text-sm text-muted-foreground">{t("social.none")}</p></Panel>}
        </section>

        <section className="mx-auto mt-5 max-w-4xl rounded-2xl border border-primary/20 bg-primary/[.035] p-5 sm:p-6"><div className="flex gap-4"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/[.07]"><ShieldCheck className="h-5 w-5 text-primary" /></div><div className="min-w-0"><p className="text-[10px] font-bold tracking-[.28em] text-primary">STEP 02</p><p className="mt-1 text-sm font-semibold text-white">ACCESS KEY VERIFICATION</p><p className="mt-1 text-xs leading-5 text-muted-foreground">After the social step, you will enter the access key supplied by DRAG X.</p></div></div><NeonButton className="mt-5 w-full" disabled={verifying || (activeLinks.length > 0 && opened.length < activeLinks.length)} onClick={continueToKey}>{verifying ? `VERIFYING · ${seconds}s` : "CONTINUE TO ACCESS KEY"}<ArrowRight className="h-4 w-4" /></NeonButton></section>
      </main>
    </div>
  );
}
