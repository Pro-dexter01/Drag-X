import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Apple, Check, Cpu, Gauge, Smartphone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge, Countdown, Field, Logo, NeonButton, Panel, inputClass } from "@/components/dx";
import { clearStoredAccessKey, getStoredAccessKey } from "@/lib/access-client";
import { checkAccessKey, submitCalibrationFeedback } from "@/lib/access.functions";
import { runCalibrationV3 } from "@/lib/calibration-v3.functions";
import { downloadExternalSettings, publicRecommendedSettings } from "@/lib/external-settings.functions";
import type { CalibrationResult, DevicePlatform } from "@/lib/engine-v3";
import { LanguageMenu } from "@/lib/i18n";

export const Route = createFileRoute("/calibrate")({
  ssr: false,
  head: () => ({ meta: [{ title: "Device Calibration — DRAG X" }, { name: "description", content: "Hardware-aware Free Fire sensitivity calibration." }] }),
  component: CalibratePage,
});

function CalibratePage() {
  const check = useServerFn(checkAccessKey), calibrate = useServerFn(runCalibrationV3), feedback = useServerFn(submitCalibrationFeedback), recommended = useServerFn(publicRecommendedSettings), download = useServerFn(downloadExternalSettings);
  const [accessKey, setAccessKey] = useState<string | null>(null), [checking, setChecking] = useState(true), [expiresAt, setExpiresAt] = useState<number | null>(null), [plan, setPlan] = useState<string | null>(null), [lockMessage, setLockMessage] = useState<string | null>(null);
  const [username, setUsername] = useState(""), [device, setDevice] = useState(""), [platform, setPlatform] = useState<DevicePlatform>("ANDROID"), [ram, setRam] = useState(""), [refresh, setRefresh] = useState(""), [smallestWidth, setSmallestWidth] = useState(""), [dpi, setDpi] = useState(""), [resolution, setResolution] = useState(""), [fpsMode, setFpsMode] = useState<"NORMAL" | "ENHANCED" | "HIGH">("ENHANCED"), [aimPrecision, setAimPrecision] = useState<"DEFAULT" | "PRECISE ON SCOPE" | "FULL CONTROL">("DEFAULT");
  const [running, setRunning] = useState(false), [result, setResult] = useState<CalibrationResult | null>(null), [calibrationId, setCalibrationId] = useState<string | null>(null), [notice, setNotice] = useState<string | null>(null), [now, setNow] = useState(Date.now()), [files, setFiles] = useState<any[]>([]), [loadingFiles, setLoadingFiles] = useState(false);
  const [aim, setAim] = useState<"TOO LOW" | "GOOD" | "TOO HIGH" | null>(null), [headshot, setHeadshot] = useState<"WORSE" | "SAME" | "BETTER" | null>(null), [comment, setComment] = useState("");

  const verify = useCallback(async () => {
    const k = getStoredAccessKey();
    setAccessKey(k);
    if (!k) { setChecking(false); return; }
    try {
      const r = await check({ data: { key: k } });
      if (r.active) { setExpiresAt(r.expiresAt ? new Date(r.expiresAt).getTime() : null); setPlan(r.plan); setLockMessage(null); }
      else { clearStoredAccessKey(); setAccessKey(null); setExpiresAt(null); setLockMessage(r.message); }
    } catch { setLockMessage("We could not verify your access right now."); }
    finally { setChecking(false); }
  }, [check]);

  useEffect(() => { void verify(); }, [verify]);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const active = Boolean(accessKey && expiresAt && expiresAt > now);

  async function run() {
    if (username.trim().length < 3) return toast.error("Enter a username first.");
    if (!device.trim()) return toast.error("Enter your phone model first.");
    if (!accessKey) return;
    const r = ram.trim() ? Number(ram) : null, hz = refresh.trim() ? Number(refresh) : null, sw = smallestWidth.trim() ? Number(smallestWidth) : null, d = dpi.trim() ? Number(dpi) : null;
    let rw: number | null = null, rh: number | null = null;
    const rm = resolution.trim().match(/^(\d{3,5})\s*[x×]\s*(\d{3,5})$/);
    if (resolution.trim()) { if (!rm) return toast.error("Use resolution format like 720x1612."); rw = Number(rm[1]); rh = Number(rm[2]); }
    if (r !== null && (!Number.isFinite(r) || r < .5 || r > 64)) return toast.error("Enter a valid RAM value.");
    if (hz !== null && (!Number.isInteger(hz) || hz < 30 || hz > 240)) return toast.error("Enter a valid refresh rate between 30 and 240 Hz.");
    if (sw !== null && (!Number.isInteger(sw) || sw < 240 || sw > 3000)) return toast.error("Enter a valid smallest width between 240 and 3000.");
    if (d !== null && (!Number.isInteger(d) || d < 80 || d > 1200)) return toast.error("Enter a valid DPI between 80 and 1200.");
    setRunning(true);
    try {
      const out = await calibrate({ data: { key: accessKey, username: username.trim(), device: device.trim(), platform, ramGb: r, refreshHz: hz, smallestWidth: sw, dpi: d, resolutionWidth: rw, resolutionHeight: rh, fpsMode, aimPrecision } });
      setResult(out.result as CalibrationResult); setCalibrationId(out.calibrationId); setExpiresAt(new Date(out.expiresAt).getTime()); setNotice(out.result.reasons.find(x => /No verified|API|estimated/i.test(x)) ?? null); setLoadingFiles(true);
      try { const rec = await recommended({ data: { key: accessKey, device: device.trim(), platform } }); setFiles(rec.files ?? []); } catch (e) { console.error("recommended settings", e); } finally { setLoadingFiles(false); }
    } catch (e) { toast.error(e instanceof Error ? e.message : "Calibration failed"); }
    finally { setRunning(false); }
  }

  async function sendFeedback() { if (!calibrationId || !accessKey) return; try { await feedback({ data: { key: accessKey, calibrationId, aim, headshot, comment: comment.trim() || null } }); toast.success("Feedback saved."); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not save feedback"); } }
  async function getFile(id: string) { if (!accessKey) return; try { const r = await download({ data: { key: accessKey, fileId: id } }); window.location.assign(r.url); } catch (e) { toast.error(e instanceof Error ? e.message : "Download unavailable"); } }
  function copy() { if (!result) return; const s = result.sensitivity; navigator.clipboard.writeText([`DRAG X — ${result.device}`, `General: ${s.general}`, `Red Dot: ${s.red_dot}`, `2X Scope: ${s.scope_2x}`, `4X Scope: ${s.scope_4x}`, `Sniper Scope: ${s.sniper}`, `Free Look: ${s.free_look}`, `Aim Precision: ${result.aim_precision}`, `FPS baseline: ${result.fps_recommendation.recommended}`].join("\n")).then(() => toast.success("Settings copied.")); }

  return <div className="min-h-screen bg-background">
    <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5"><Logo /><LanguageMenu /></header>
    <main className="mx-auto max-w-4xl px-4 pb-20">
      {checking ? <Panel><p className="font-mono text-sm">VERIFYING ACCESS…</p></Panel> : !active ? <Panel className="text-center"><h1 className="display text-2xl neon-text">{lockMessage ? "ACCESS EXPIRED" : "PREMIUM CALIBRATION"}</h1><p className="mt-3 text-sm text-muted-foreground">{lockMessage ?? "Unlock premium or enter a valid access key to continue."}</p><div className="mt-6 flex justify-center gap-3"><Link to="/premium"><NeonButton>PREMIUM</NeonButton></Link><Link to="/access-key"><NeonButton variant="outline">ACCESS KEY</NeonButton></Link></div></Panel> : running ? <Panel className="mx-auto max-w-2xl text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/[.06]"><Cpu className="h-6 w-6 text-primary animate-pulse" /></div><p className="display mt-5 text-xl neon-text">ANALYZING DEVICE…</p><p className="mt-2 text-sm leading-6 text-muted-foreground">Resolving MobileAPI data, matching successful configurations and calculating your hardware-aware profile.</p><div className="mx-auto mt-6 h-1 max-w-xs overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 animate-pulse rounded-full bg-primary" /></div></Panel> : result ? <Result result={result} notice={notice} files={files} loadingFiles={loadingFiles} onDownload={getFile} onCopy={copy} onReset={() => { setResult(null); setFiles([]); }} aim={aim} setAim={setAim} headshot={headshot} setHeadshot={setHeadshot} comment={comment} setComment={setComment} onFeedback={sendFeedback} /> : <CalibrationForm {...{ plan, expiresAt, now, username, setUsername, device, setDevice, platform, setPlatform, ram, setRam, refresh, setRefresh, resolution, setResolution, smallestWidth, setSmallestWidth, dpi, setDpi, fpsMode, setFpsMode, aimPrecision, setAimPrecision, run }} />}
    </main>
  </div>;
}

type FormProps = { plan: string | null; expiresAt: number | null; now: number; username: string; setUsername: (v: string) => void; device: string; setDevice: (v: string) => void; platform: DevicePlatform; setPlatform: (v: DevicePlatform) => void; ram: string; setRam: (v: string) => void; refresh: string; setRefresh: (v: string) => void; resolution: string; setResolution: (v: string) => void; smallestWidth: string; setSmallestWidth: (v: string) => void; dpi: string; setDpi: (v: string) => void; fpsMode: "NORMAL" | "ENHANCED" | "HIGH"; setFpsMode: (v: "NORMAL" | "ENHANCED" | "HIGH") => void; aimPrecision: "DEFAULT" | "PRECISE ON SCOPE" | "FULL CONTROL"; setAimPrecision: (v: "DEFAULT" | "PRECISE ON SCOPE" | "FULL CONTROL") => void; run: () => void };

function CalibrationForm(p: FormProps) {
  return <Panel className="overflow-hidden p-0">
    <div className="border-b border-white/10 bg-white/[.018] p-5 sm:p-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/25 bg-primary/[.07]"><Gauge className="h-4 w-4 text-primary" /></span><p className="text-[10px] font-bold tracking-[.3em] text-primary">DRAG X CALIBRATION ENGINE</p></div><h1 className="display mt-3 text-2xl tracking-wider text-white sm:text-3xl">HARDWARE-AWARE CALIBRATION</h1><p className="mt-2 max-w-2xl text-xs leading-5 text-muted-foreground">Engine V4 combines device specifications, display context and successful calibration patterns to build your sensitivity profile.</p></div><Badge>V4 ENGINE</Badge></div>
      <div className="mt-5 flex items-center gap-3 text-[10px] font-semibold tracking-wider text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-primary" /> {p.plan ?? "PREMIUM"} ACCESS <span className="text-white/20">•</span> <Countdown ms={(p.expiresAt ?? 0) - p.now} /></div>
    </div>

    <div className="space-y-7 p-5 sm:p-7">
      <section><SectionHeading number="01" title="IDENTITY" subtitle="Tell the engine who this calibration belongs to." /><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="Username"><input className={inputClass} value={p.username} maxLength={24} placeholder="Your username" onChange={e => p.setUsername(e.target.value)} /></Field><Field label="Device model"><input className={inputClass} value={p.device} maxLength={80} placeholder="e.g. Samsung Galaxy A55" onChange={e => p.setDevice(e.target.value)} /></Field></div></section>

      <section><SectionHeading number="02" title="PLATFORM" subtitle="Select the operating system running Free Fire." /><div className="mt-4 grid gap-3 sm:grid-cols-2">
        <PlatformChoice active={p.platform === "ANDROID"} icon={<Smartphone className="h-6 w-6" />} title="Android" subtitle="Android phones & tablets" onClick={() => p.setPlatform("ANDROID")} />
        <PlatformChoice active={p.platform === "IPHONE"} icon={<Apple className="h-6 w-6" />} title="Apple / iPhone" subtitle="iPhone & iOS devices" onClick={() => p.setPlatform("IPHONE")} />
      </div></section>

      <section><SectionHeading number="03" title="HARDWARE PROFILE" subtitle="Optional details strengthen the match. MobileAPI remains the primary hardware source." /><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="RAM (GB)" hint="Optional"><input className={inputClass} type="number" min="0.5" max="64" step="0.5" placeholder="8" value={p.ram} onChange={e => p.setRam(e.target.value)} /></Field><Field label="Refresh rate" hint="Use the mode you actually play on"><input className={inputClass} type="number" min="30" max="240" step="1" placeholder="120 Hz" value={p.refresh} onChange={e => p.setRefresh(e.target.value)} /></Field></div></section>

      <section className="rounded-2xl border border-white/10 bg-black/20 p-4 sm:p-5"><SectionHeading number="04" title="CURRENT GAME ENVIRONMENT" subtitle="These settings describe your current setup and help refine the recommendation." /><div className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Resolution" hint="Optional, e.g. 720x1612"><input className={inputClass} value={p.resolution} placeholder="720x1612" onChange={e => p.setResolution(e.target.value)} /></Field><Field label="Smallest width" hint="Optional Android setting"><input className={inputClass} type="number" min="240" max="3000" step="1" placeholder="520" value={p.smallestWidth} onChange={e => p.setSmallestWidth(e.target.value)} /></Field><Field label="DPI" hint="Optional current density"><input className={inputClass} type="number" min="80" max="1200" step="1" placeholder="226" value={p.dpi} onChange={e => p.setDpi(e.target.value)} /></Field></div></section>

      <section><SectionHeading number="05" title="GAME PROFILE" subtitle="Fine-tune the environment the engine should calibrate against." /><div className="mt-4 grid gap-5 sm:grid-cols-2"><Selector label="FPS MODE" value={p.fpsMode} options={["NORMAL", "ENHANCED", "HIGH"]} onChange={p.setFpsMode} /><Selector label="AIM PRECISION" value={p.aimPrecision} options={["DEFAULT", "PRECISE ON SCOPE", "FULL CONTROL"]} onChange={p.setAimPrecision} /></div></section>

      <div className="rounded-xl border border-primary/15 bg-primary/[.035] p-4 text-xs leading-5 text-muted-foreground"><span className="font-semibold text-white">Ready to calibrate.</span> DRAG X will use the information available to resolve your device, compare relevant successful configurations and generate the six sensitivity values.</div>
      <NeonButton className="h-12 w-full text-sm font-bold tracking-[.16em]" onClick={p.run}>GENERATE SENSITIVITY</NeonButton>
    </div>
  </Panel>;
}

function SectionHeading({ number, title, subtitle }: { number: string; title: string; subtitle: string }) { return <div className="flex gap-3"><span className="pt-0.5 text-[10px] font-bold tracking-widest text-primary">{number}</span><div><p className="display text-sm tracking-widest text-white">{title}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{subtitle}</p></div></div>; }

function PlatformChoice({ active, icon, title, subtitle, onClick }: { active: boolean; icon: React.ReactNode; title: string; subtitle: string; onClick: () => void }) { return <button type="button" onClick={onClick} className={`group relative flex min-h-[92px] items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200 ${active ? "border-primary/45 bg-primary/[.07] shadow-[0_0_30px_rgba(255,115,0,.08)]" : "border-white/10 bg-white/[.018] hover:border-white/20 hover:bg-white/[.03]"}`}><span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${active ? "border-primary/30 bg-primary/[.1] text-primary" : "border-white/10 bg-black/20 text-muted-foreground"}`}>{icon}</span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-white">{title}</span><span className="mt-1 block text-xs text-muted-foreground">{subtitle}</span></span><span className={`flex h-5 w-5 items-center justify-center rounded-full border ${active ? "border-primary bg-primary text-black" : "border-white/15"}`}>{active ? <Check className="h-3 w-3" /> : null}</span></button>; }

function Selector<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: T[]; onChange: (v: T) => void }) { return <div><p className="mb-2 text-[9px] font-bold tracking-[.25em] text-muted-foreground">{label}</p><div className="rounded-xl border border-white/10 bg-black/20 p-1.5">{options.map(option => <button key={option} type="button" onClick={() => onChange(option)} className={`relative w-full rounded-lg px-3 py-3 text-left text-xs font-semibold transition sm:text-center ${value === option ? "bg-primary text-black shadow-[0_4px_18px_rgba(255,115,0,.18)]" : "text-muted-foreground hover:bg-white/[.04] hover:text-white"}`}>{option}</button>)}</div></div>; }

function Result(p: { result: CalibrationResult; notice: string | null; files: any[]; loadingFiles: boolean; onDownload: (id: string) => void; onCopy: () => void; onReset: () => void; aim: "TOO LOW" | "GOOD" | "TOO HIGH" | null; setAim: (v: "TOO LOW" | "GOOD" | "TOO HIGH") => void; headshot: "WORSE" | "SAME" | "BETTER" | null; setHeadshot: (v: "WORSE" | "SAME" | "BETTER") => void; comment: string; setComment: (v: string) => void; onFeedback: () => void }) {
  const s = p.result.sensitivity;
  return <div className="space-y-4"><Panel><div className="flex items-start justify-between"><div><p className="text-xs text-muted-foreground">CALIBRATED DEVICE</p><h1 className="display text-2xl neon-text">{p.result.device}</h1></div><Badge>{p.result.confidence} · {p.result.confidence_score}%</Badge></div><div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">{[["GENERAL", s.general], ["RED DOT", s.red_dot], ["2X SCOPE", s.scope_2x], ["4X SCOPE", s.scope_4x], ["SNIPER SCOPE", s.sniper], ["FREE LOOK", s.free_look]].map(([label, value]) => <div key={label as string} className="rounded-xl border border-white/10 bg-white/[.018] p-4"><p className="text-[10px] tracking-widest text-muted-foreground">{label}</p><p className="display mt-1 text-3xl neon-text">{value}</p></div>)}</div><div className="mt-5 space-y-2 text-xs text-muted-foreground"><p>Hardware response: <b className="text-foreground">{p.result.drs}/100</b> · {p.result.performance_class}</p><p>Aim Precision: <b className="text-foreground">{p.result.aim_precision}</b></p><p>FPS baseline: <b className="text-foreground">{p.result.fps_recommendation.recommended}</b></p>{p.result.environment.resolution ? <p>Current resolution: <b className="text-foreground">{p.result.environment.resolution}</b></p> : null}{p.result.environment.smallest_width ? <p>Smallest width: <b className="text-foreground">{p.result.environment.smallest_width}</b></p> : null}{p.result.environment.dpi ? <p>DPI: <b className="text-foreground">{p.result.environment.dpi}</b></p> : null}{p.result.similar_matches.length ? <p>Similar successful setups: <b className="text-foreground">{p.result.similar_matches.length}</b></p> : null}{p.notice ? <p className="text-primary">{p.notice}</p> : null}</div><div className="mt-5 flex flex-wrap gap-2"><NeonButton onClick={p.onCopy}>COPY SETTINGS</NeonButton><NeonButton variant="outline" onClick={p.onReset}>GENERATE AGAIN</NeonButton></div></Panel>{(p.loadingFiles || p.files.length > 0) ? <Panel><div className="flex items-center justify-between"><div><p className="display text-sm tracking-widest">RECOMMENDED EXTERNAL SETTINGS</p><p className="mt-1 text-xs text-muted-foreground">Optional files selected by DRAG X for this device. Download links expire automatically.</p></div><Badge>{p.files.length}</Badge></div>{p.loadingFiles ? <p className="mt-4 text-xs text-muted-foreground">Checking compatible settings…</p> : <div className="mt-4 space-y-3">{p.files.map(f => <div key={f.id} className="rounded border border-border p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="display text-sm">{f.name}</p><p className="text-xs text-muted-foreground">{f.original_filename} · {formatBytes(f.size_bytes)} · {f.version}</p><p className="mt-1 text-xs text-muted-foreground">{f.description}</p></div><NeonButton onClick={() => p.onDownload(f.id)}>DOWNLOAD</NeonButton></div></div>)}</div>}</Panel> : null}<Panel><p className="display text-sm tracking-widest">CALIBRATION FEEDBACK</p><div className="mt-3 grid grid-cols-3 gap-2">{(["TOO LOW", "GOOD", "TOO HIGH"] as const).map(x => <button key={x} onClick={() => p.setAim(x)} className={`rounded border p-2 text-xs ${p.aim === x ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>{x}</button>)}</div><div className="mt-3 grid grid-cols-3 gap-2">{(["WORSE", "SAME", "BETTER"] as const).map(x => <button key={x} onClick={() => p.setHeadshot(x)} className={`rounded border p-2 text-xs ${p.headshot === x ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>{x}</button>)}</div><textarea className={`${inputClass} mt-3 min-h-20`} maxLength={500} value={p.comment} placeholder="Optional feedback" onChange={e => p.setComment(e.target.value)} /><NeonButton className="mt-3 w-full" onClick={p.onFeedback}>SUBMIT FEEDBACK</NeonButton></Panel></div>;
}
function formatBytes(n: number) { if (n < 1024) return `${n} B`; if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`; return `${(n / 1024 / 1024).toFixed(1)} MB`; }
