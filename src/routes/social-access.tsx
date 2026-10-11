import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CheckCircle2, Clock3, Copy, ExternalLink, ImagePlus, KeyRound, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Logo, NeonButton, Panel } from "@/components/dx";
import { PlatformLogo } from "@/components/PlatformLogo";
import { LanguageMenu } from "@/lib/i18n";
import { getSocialTaskStatus, submitSocialTaskEvidence } from "@/lib/social-task.functions";
import { publicConfigQuery, socialLinksQuery } from "@/lib/public-config";

export const Route = createFileRoute("/social-access")({
  ssr: false,
  head: () => ({ meta: [{ title: "Social Tasks — DRAG X" }, { name: "description", content: "Follow the official DRAG X social accounts and submit screenshots for access verification." }] }),
  component: SocialAccessPage,
});

type Platform = "WHATSAPP" | "TIKTOK";
type TaskStatus = "PROCESSING" | "VERIFIED" | "REJECTED" | "NEEDS_REVIEW";
function getOrCreateSessionToken() {
  try {
    const saved = window.localStorage.getItem("dragx.socialTaskSession");
    if (saved && /^[0-9a-f-]{36}$/i.test(saved)) return saved;
    const token = crypto.randomUUID();
    window.localStorage.setItem("dragx.socialTaskSession", token);
    return token;
  } catch { return crypto.randomUUID(); }
}
function readFileAsBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("Could not read this screenshot."));
    reader.readAsDataURL(file);
  });
}
const statusCopy: Record<string, { label: string; detail: string }> = {
  PROCESSING: { label: "Processing", detail: "Screenshot is being checked." },
  VERIFIED: { label: "Verified", detail: "This social task has been verified." },
  REJECTED: { label: "Not verified", detail: "The screenshot does not show a clear followed/joined state. Submit a clearer screenshot." },
  NEEDS_REVIEW: { label: "Needs review", detail: "Automated recognition was uncertain. An administrator must review this screenshot." },
};

function SocialAccessPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const submitEvidence = useServerFn(submitSocialTaskEvidence);
  const getStatus = useServerFn(getSocialTaskStatus);
  const [sessionToken] = useState(getOrCreateSessionToken);
  const [opened, setOpened] = useState<Platform[]>([]);
  const [previews, setPreviews] = useState<Partial<Record<Platform, string>>>({});
  const { data: config, isLoading: configLoading } = useQuery(publicConfigQuery);
  const { data: links, isLoading: linksLoading } = useQuery(socialLinksQuery);
  const statusQuery = useQuery({
    queryKey: ["social-task-status", sessionToken],
    queryFn: () => getStatus({ data: { sessionToken } }),
    enabled: Boolean(sessionToken),
    refetchInterval: 5000,
    retry: 1,
  });
  const uploadMutation = useMutation({
    mutationFn: async ({ platform, file }: { platform: Platform; file: File }) => {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPG, PNG, or WebP screenshot.");
      if (file.size > 5 * 1024 * 1024) throw new Error("Screenshots must be 5 MB or smaller.");
      const base64 = await readFileAsBase64(file);
      return submitEvidence({ data: { sessionToken, platform, filename: file.name, mimeType: file.type as "image/jpeg" | "image/png" | "image/webp", base64 } });
    },
    onSuccess: async (result, variables) => {
      toast.success(result.status === "VERIFIED" ? `${variables.platform} screenshot verified.` : result.status === "REJECTED" ? "Screenshot was not verified. Please submit clearer evidence." : "Screenshot submitted for verification.");
      await qc.invalidateQueries({ queryKey: ["social-task-status", sessionToken] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Screenshot submission failed."),
  });

  useEffect(() => {
    if (!configLoading && config && !config.app.bypass_premium_enabled) navigate({ to: "/premium", replace: true });
  }, [config, configLoading, navigate]);

  const taskLinks = useMemo(() => (["WHATSAPP", "TIKTOK"] as Platform[]).map((platform) => (links ?? []).find((link) => link.platform.toUpperCase() === platform)).filter((link): link is NonNullable<typeof link> => Boolean(link)), [links]);
  const statusRows = statusQuery.data?.tasks ?? [];
  const statusFor = (platform: Platform) => statusRows.find((row) => row.platform === platform);
  const verifiedCount = (["WHATSAPP", "TIKTOK"] as Platform[]).filter((platform) => statusFor(platform)?.status === "VERIFIED").length;
  const rewardCode = statusQuery.data?.rewardCode ?? null;
  const complete = Boolean(statusQuery.data?.complete && rewardCode);

  function openChannel(platform: Platform, url: string) {
    window.open(url, "_blank", "noopener,noreferrer");
    setOpened((current) => current.includes(platform) ? current : [...current, platform]);
  }
  async function copyReward() {
    if (!rewardCode) return;
    try { await navigator.clipboard.writeText(rewardCode); toast.success("Access key copied."); }
    catch { toast.error("Copy failed. Select and copy the access key manually."); }
  }

  if (configLoading || linksLoading) {
    return <div className="min-h-screen bg-background"><header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5"><Logo /><LanguageMenu /></header><main className="mx-auto max-w-3xl px-4 py-24 text-center"><p className="text-xs font-medium tracking-[.3em] text-muted-foreground">LOADING SOCIAL TASKS</p></main></div>;
  }
  if (!config?.app.bypass_premium_enabled) return null;

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5"><Logo /><LanguageMenu /></header>
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-5">
        <section className="mx-auto max-w-3xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/[.06] shadow-[0_0_55px_rgba(255,115,0,.13)]"><KeyRound className="h-7 w-7 text-primary" /></div>
          <p className="mt-7 text-[10px] font-bold tracking-[.38em] text-primary">DRAG X · PREMIUM ALTERNATIVE</p>
          <h1 className="display mt-3 text-3xl tracking-[.12em] text-white sm:text-5xl">COMPLETE SOCIAL TASKS</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">Follow both official DRAG X destinations below. Then upload a screenshot for each task. Clear evidence is checked automatically when OCR is configured; uncertain cases go to admin review.</p>
        </section>

        <section className="mx-auto mt-9 max-w-4xl rounded-2xl border border-white/10 bg-white/[.018] p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="text-[10px] font-bold tracking-[.28em] text-primary">STEP 01</p><h2 className="display mt-1 text-lg tracking-wider text-white">FOLLOW BOTH ACCOUNTS</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Opening a link alone does not count as a completed task. Follow/join first, then submit evidence below.</p></div>
            <p className="text-xs font-semibold text-primary">{verifiedCount}/2 TASKS VERIFIED</p>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {(["WHATSAPP", "TIKTOK"] as Platform[]).map((platform, index) => {
              const link = taskLinks.find((item) => item.platform.toUpperCase() === platform);
              const row = statusFor(platform);
              const status = row?.status as TaskStatus | undefined;
              const isVerified = status === "VERIFIED";
              return (
                <article key={platform} className={`rounded-2xl border p-5 transition ${isVerified ? "border-primary/40 bg-primary/[.045]" : "border-white/10 bg-black/20"}`}>
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[.035]"><PlatformLogo platform={platform} className="h-6 w-6 text-primary" /></div>
                    <div className="min-w-0 flex-1"><p className="text-[9px] font-semibold tracking-[.25em] text-muted-foreground">TASK 0{index + 1}</p><h3 className="display mt-1 truncate text-base tracking-wider text-white">{link?.label || (platform === "WHATSAPP" ? "WhatsApp Channel" : "TikTok Account")}</h3></div>
                    {isVerified ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <Clock3 className="h-5 w-5 text-white/30" />}
                  </div>
                  {link ? <button type="button" onClick={() => openChannel(platform, link.url)} className="mt-5 flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[.035] px-4 py-3 text-left transition hover:border-primary/30 hover:bg-primary/[.055]"><span className="text-xs font-bold tracking-wider text-white">{opened.includes(platform) ? "OPEN AGAIN" : link.action_text || (platform === "WHATSAPP" ? "OPEN WHATSAPP CHANNEL" : "OPEN TIKTOK PROFILE")}</span><ExternalLink className="h-4 w-4 text-primary" /></button> : <p className="mt-4 rounded-lg border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">This destination is not configured yet. Ask the DRAG X administrator to add an active {platform} social link.</p>}
                  {status && <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3"><p className={`text-xs font-bold ${isVerified ? "text-primary" : status === "REJECTED" ? "text-red-300" : "text-amber-200"}`}>{statusCopy[status]?.label ?? status}</p><p className="mt-1 text-[11px] leading-5 text-white/45">{row?.verification_reason || statusCopy[status]?.detail}</p></div>}
                  {previews[platform] && <img src={previews[platform]} alt={`${platform} screenshot preview`} className="mt-4 max-h-56 w-full rounded-xl border border-white/10 object-contain" />}
                  <label className={`mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold tracking-wider transition ${isVerified ? "border-primary/20 text-primary/70" : "border-primary/25 bg-primary/[.05] text-primary hover:bg-primary/10"}`}>
                    <ImagePlus className="h-4 w-4" /> {uploadMutation.isPending && uploadMutation.variables?.platform === platform ? "CHECKING SCREENSHOT…" : isVerified ? "SUBMITTED & VERIFIED" : "UPLOAD SCREENSHOT"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!link || uploadMutation.isPending || isVerified} onChange={(event) => { const file = event.target.files?.[0]; if (file) { setPreviews((current) => ({ ...current, [platform]: URL.createObjectURL(file) })); uploadMutation.mutate({ platform, file }); } event.currentTarget.value = ""; }} />
                  </label>
                  <p className="mt-2 text-[10px] leading-4 text-white/30">JPG, PNG, or WebP · up to 5 MB. Show the correct account/channel and visible Following/Joined state.</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mx-auto mt-5 max-w-4xl rounded-2xl border border-primary/20 bg-primary/[.035] p-5 sm:p-6">
          <div className="flex gap-4"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/[.07]"><ShieldCheck className="h-5 w-5 text-primary" /></div><div className="min-w-0"><p className="text-[10px] font-bold tracking-[.28em] text-primary">STEP 02</p><p className="mt-1 text-sm font-semibold text-white">SCREENSHOT VERIFICATION</p><p className="mt-1 text-xs leading-5 text-muted-foreground">The system checks the visible account identity and follow/join state where OCR is available. A screenshot is visual evidence, not live proof of a follow; unclear submissions are queued for manual review.</p></div></div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${verifiedCount * 50}%` }} /></div>
          <p className="mt-2 text-right text-[10px] tracking-wider text-muted-foreground">{verifiedCount * 50}% VERIFIED</p>
          {complete && rewardCode ? <div className="mt-5 rounded-xl border border-primary/30 bg-primary/[.06] p-5"><div className="flex items-center gap-2 text-primary"><CheckCircle2 className="h-5 w-5" /><p className="text-sm font-bold">BOTH TASKS VERIFIED</p></div><p className="mt-2 text-xs leading-5 text-white/55">Your one-day DRAG X access key is ready. Copy it, continue to the access-key page, and redeem it to unlock calibration.</p><div className="mt-4 flex flex-col gap-3 sm:flex-row"><code className="flex-1 rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-center font-mono text-lg tracking-[.15em] text-white">{rewardCode}</code><button type="button" onClick={() => void copyReward()} className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary/30 px-4 py-3 text-xs font-bold text-primary"><Copy className="h-4 w-4" /> COPY KEY</button></div><NeonButton className="mt-4 w-full" onClick={() => { if (rewardCode) window.location.assign("/access-key?code=" + encodeURIComponent(rewardCode)); }}>REDEEM ACCESS KEY <ArrowRight className="h-4 w-4" /></NeonButton></div> : <p className="mt-4 text-xs leading-5 text-muted-foreground">When both screenshots are verified, Drag X will issue a single-use 24-hour access key. If either task needs review, the status will update here automatically.</p>}
        </section>
        <div className="mt-6 flex justify-center"><button type="button" onClick={() => navigate({ to: "/bypass" })} className="text-xs text-muted-foreground transition hover:text-white">Back to bypass options</button></div>
      </main>
    </div>
  );
}
