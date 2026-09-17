import { createFileRoute } from "@tanstack/react-router";
import { Film, FolderOpen, HardDrive, Loader2, Save, ShieldCheck, Sparkles, Upload, WandSparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { encodeVideo, type CompressionPreset } from "@/lib/video-encoding";
import { enhanceVideo, type EnhancementPreset, type EnhancementScale } from "@/lib/video-enhancement";
import { interpolateVideo } from "@/lib/video-interpolation";
import { deleteNexusProject, listNexusProjects, requestNexusPersistentStorage, saveNexusProject, type NexusProject } from "@/lib/nexus-storage";

export const Route = createFileRoute("/nexus-v-lab")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "NEXUS V LAB — Video Processing Lab" },
      { name: "description", content: "A local-first browser video editor, enhancer and motion processing lab." },
      { name: "theme-color", content: "#020606" },
    ],
  }),
  component: NexusVLab,
});

const MAX_FILE_BYTES = 650 * 1024 * 1024;
const aqua = "#72f5dc";

function NexusVLab() {
  const [file, setFile] = useState<File | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [sourceFps, setSourceFps] = useState<30 | 60 | 90>(30);
  const [targetFps, setTargetFps] = useState<60 | 90 | 120>(60);
  const [scale, setScale] = useState<EnhancementScale>(100);
  const [preset, setPreset] = useState<EnhancementPreset>("DETAIL");
  const [compression, setCompression] = useState<CompressionPreset>("BALANCED");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [projects, setProjects] = useState<Omit<NexusProject, "file">[]>([]);

  const targetOptions = [60, 90, 120].filter(f => f > sourceFps) as Array<60 | 90 | 120>;

  useEffect(() => {
    void requestNexusPersistentStorage();
    void listNexusProjects().then(setProjects).catch(() => undefined);
  }, []);

  function chooseFile(next: File | undefined) {
    if (!next) return;
    if (!next.type.startsWith("video/")) { setError("NEXUS V LAB accepts video files only."); return; }
    if (next.size > MAX_FILE_BYTES) { setError("This file is larger than the 650 MB NEXUS V LAB upload limit."); return; }
    if (src) URL.revokeObjectURL(src);
    setFile(next); setSrc(URL.createObjectURL(next)); setOutputUrl(null); setError(null); setSaved(false);
  }

  async function saveProject() {
    if (!file) return;
    try {
      const now = Date.now();
      await saveNexusProject({ id: crypto.randomUUID(), name: file.name.replace(/\.[^.]+$/, ""), fileName: file.name, fileType: file.type, fileSize: file.size, file, createdAt: now, updatedAt: now });
      setProjects(await listNexusProjects());
      setSaved(true);
    } catch (e) { setError(e instanceof Error ? e.message : "The project could not be saved on this device."); }
  }

  async function openProject(id: string) {
    const { getNexusProject } = await import("@/lib/nexus-storage");
    const project = await getNexusProject(id);
    if (!project) return;
    const restored = new File([project.file], project.fileName, { type: project.fileType });
    chooseFile(restored);
  }

  async function processVideo(mode: "enhance" | "fps" | "encode") {
    if (!file) return;
    setProcessing(true); setProgress(0); setError(null); setOutputUrl(null);
    try {
      const blob = mode === "enhance" ? await enhanceVideo(file, scale, preset, setProgress) : mode === "fps" ? await interpolateVideo(file, targetFps, setProgress) : await encodeVideo(file, compression, setProgress);
      setOutputUrl(URL.createObjectURL(blob));
    } catch (e) { setError(e instanceof Error ? e.message : "Video processing failed."); }
    finally { setProcessing(false); }
  }

  return <main className="min-h-screen overflow-hidden bg-[#010505] text-white" style={{ fontFamily: "Inter, ui-sans-serif, system-ui" }}>
    <div className="pointer-events-none fixed inset-0 opacity-40" style={{ background: "radial-gradient(circle at 50% -10%, rgba(114,245,220,.10), transparent 38%)" }} />
    <header className="relative mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
      <div><p className="text-lg font-black tracking-[.18em]" style={{ color: aqua }}>NEXUS V LAB</p><p className="mt-1 text-[9px] tracking-[.3em] text-white/30">V = VIDEO · LOCAL PROCESSING LAB</p></div>
      <div className="flex items-center gap-2 text-[9px] font-bold tracking-widest text-white/35"><a href="/terms" className="hover:text-white">TERMS</a><a href="/privacy" className="hover:text-white">PRIVACY</a><a href="/cookies" className="hover:text-white">COOKIES</a></div>
    </header>

    <section className="relative mx-auto grid max-w-7xl gap-6 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1.45fr_.75fr]">
      <div className="overflow-hidden rounded-3xl border border-white/[.08] bg-black/60 shadow-2xl shadow-black/50">
        <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><div className="flex items-center gap-2 text-[9px] font-bold tracking-[.25em] text-white/40"><Film className="h-4 w-4" style={{ color: aqua }} /> EDITOR</div><span className="text-[9px] text-white/25">MAX 650 MB</span></div>
        <div className="aspect-video bg-black">
          {src ? <video src={outputUrl ?? src} controls className="h-full w-full object-contain" /> : <label className="flex h-full cursor-pointer flex-col items-center justify-center px-6 text-center"><Upload className="h-9 w-9" style={{ color: aqua }} /><h1 className="mt-5 text-2xl font-semibold">Drop a video into the void.</h1><p className="mt-2 max-w-md text-xs leading-6 text-white/30">Files stay on this device for local projects. No cloud upload is required for normal editor processing.</p><input type="file" accept="video/*" className="hidden" onChange={e => chooseFile(e.target.files?.[0])} /></label>}
        </div>
        {processing && <div className="border-t border-white/[.07] p-4"><div className="mb-2 flex justify-between text-[9px] tracking-widest text-white/35"><span>PROCESSING</span><span>{Math.round(progress * 100)}%</span></div><div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full transition-all" style={{ width: `${progress * 100}%`, background: aqua }} /></div></div>}
      </div>

      <aside className="space-y-4">
        <Panel title="QUALITY"><Select label="Enhancement" value={preset} onChange={v => setPreset(v as EnhancementPreset)} options={[["CLEAN", "CLEAN — denoise"],["SHARP", "SHARP — sharpen"],["DETAIL", "DETAIL — denoise + sharpen"]]} /><Select label="Upscale" value={String(scale)} onChange={v => setScale(Number(v) as EnhancementScale)} options={[["100", "Original"],["125", "125%"],["150", "150%"],["200", "200%"]]} /></Panel>
        <Panel title="MOTION"><Select label="Source FPS" value={String(sourceFps)} onChange={v => { const fps = Number(v) as 30 | 60 | 90; setSourceFps(fps); const next = [60,90,120].find(f => f > fps) as 60 | 90 | 120 | undefined; if (next) setTargetFps(next); }} options={[["30","30 FPS"],["60","60 FPS"],["90","90 FPS"]]} /><Select label="Target FPS" value={String(targetFps)} onChange={v => setTargetFps(Number(v) as 60 | 90 | 120)} options={targetOptions.map(f => [String(f), `${sourceFps} → ${f} FPS`])} /></Panel>
        <Panel title="EXPORT"><Select label="Encoding" value={compression} onChange={v => setCompression(v as CompressionPreset)} options={[["SOCIAL","SOCIAL — smaller"],["BALANCED","BALANCED — quality / size"],["HIGH_QUALITY","HIGH QUALITY — larger"]]} /></Panel>
        <div className="grid grid-cols-3 gap-2"><Action onClick={() => void processVideo("enhance")} disabled={!file || processing} icon={<Sparkles className="h-3.5 w-3.5" />}>ENHANCE</Action><Action onClick={() => void processVideo("fps")} disabled={!file || processing}>FPS</Action><Action onClick={() => void processVideo("encode")} disabled={!file || processing} icon={<WandSparkles className="h-3.5 w-3.5" />}>EXPORT</Action></div>
        <div className="grid grid-cols-2 gap-2"><Action onClick={() => void saveProject()} disabled={!file || processing} icon={<Save className="h-3.5 w-3.5" />}>{saved ? "SAVED" : "SAVE PROJECT"}</Action><div className="flex items-center justify-center rounded-xl border border-white/[.07] bg-white/[.02] px-3 text-[9px] font-bold tracking-widest text-white/30"><HardDrive className="mr-2 h-3.5 w-3.5" /> DEVICE ONLY</div></div>
        {error && <p className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-300">{error}</p>}
        {outputUrl && <a href={outputUrl} download="nexus-v-lab-export.mp4" className="block rounded-xl border px-4 py-3 text-center text-[9px] font-black tracking-[.2em]" style={{ borderColor: `${aqua}55`, background: `${aqua}10`, color: aqua }}>DOWNLOAD EXPORT</a>}
      </aside>
    </section>

    <section className="relative mx-auto max-w-7xl px-5 pb-24 sm:px-8"><div className="mb-4 flex items-center justify-between"><div><p className="text-[9px] font-bold tracking-[.28em]" style={{ color: aqua }}>LOCAL PROJECTS</p><p className="mt-2 text-xs text-white/30">Saved on this device, not a cloud project library.</p></div><ShieldCheck className="h-5 w-5" style={{ color: aqua }} /></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{projects.map(project => <div key={project.id} className="rounded-2xl border border-white/[.07] bg-white/[.02] p-4"><button className="block w-full text-left" onClick={() => void openProject(project.id)}><div className="flex items-center gap-3"><FolderOpen className="h-4 w-4" style={{ color: aqua }} /><div className="min-w-0"><p className="truncate text-sm text-white/80">{project.name}</p><p className="mt-1 text-[10px] text-white/25">{formatBytes(project.fileSize)}</p></div></div></button><button className="mt-3 text-[9px] tracking-widest text-red-300/60 hover:text-red-300" onClick={async () => { await deleteNexusProject(project.id); setProjects(await listNexusProjects()); }}>DELETE LOCAL PROJECT</button></div>)}</div></section>
  </main>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) { return <div className="rounded-2xl border border-white/[.07] bg-white/[.02] p-4"><p className="mb-4 text-[9px] font-bold tracking-[.25em]" style={{ color: aqua }}>{title}</p><div className="space-y-3">{children}</div></div>; }
function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) { return <label className="block text-[10px] text-white/35">{label}<select value={value} onChange={e => onChange(e.target.value)} className="mt-2 w-full rounded-xl border border-white/[.08] bg-black px-3 py-3 text-xs text-white outline-none focus:border-cyan-300/40">{options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label>; }
function Action({ children, onClick, disabled, icon }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; icon?: React.ReactNode }) { return <button disabled={disabled} onClick={onClick} className="flex min-h-11 items-center justify-center gap-1 rounded-xl border border-cyan-200/20 bg-cyan-200/[.04] px-2 text-[8px] font-black tracking-widest text-cyan-100 transition hover:bg-cyan-200/[.10] disabled:cursor-not-allowed disabled:opacity-30">{disabled && false ? <Loader2 className="animate-spin" /> : icon}{children}</button>; }
function formatBytes(bytes: number) { if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`; return `${(bytes / (1024 * 1024)).toFixed(1)} MB`; }
