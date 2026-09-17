import { createFileRoute } from "@tanstack/react-router";
import { Film, FolderOpen, HardDrive, Save, ShieldCheck, Sparkles, Upload, WandSparkles, RotateCcw, RotateCw, Scissors, FlipHorizontal, FlipVertical, Volume2, VolumeX, EyeOff, Layers3, Palette, Type, Gauge, Crop, Play, Pause, Undo2, Redo2, Download, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { encodeVideo, type CompressionPreset } from "@/lib/video-encoding";
import { enhanceVideo, type EnhancementPreset, type EnhancementScale } from "@/lib/video-enhancement";
import { interpolateVideo } from "@/lib/video-interpolation";
import { deleteNexusProject, listNexusProjects, requestNexusPersistentStorage, saveNexusProject, type NexusProject } from "@/lib/nexus-storage";

export const Route = createFileRoute("/nexus-v-lab")({
  ssr: false,
  head: () => ({ meta: [{ title: "NEXUS V LAB — Video Editor" }, { name: "description", content: "Local-first browser video editor, effects, masks, enhancement and motion lab." }, { name: "theme-color", content: "#020606" }] }),
  component: NexusVLab,
});

const MAX_FILE_BYTES = 650 * 1024 * 1024;
const aqua = "#72f5dc";
type Tool = "EDIT" | "EFFECTS" | "MASK" | "COLOR" | "MOTION" | "AUDIO" | "TEXT" | "QUALITY" | "EXPORT";
type Effect = "NONE" | "GLOW" | "RGB" | "GLITCH" | "SHAKE" | "BLUR" | "CHROMA" | "VIGNETTE" | "GRAIN" | "TRAIL";

function NexusVLab() {
  const [file, setFile] = useState<File | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>("EDIT");
  const [effect, setEffect] = useState<Effect>("NONE");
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
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [reversed, setReversed] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [mirrorX, setMirrorX] = useState(false);
  const [mirrorY, setMirrorY] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(100);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(100);
  const [opacity, setOpacity] = useState(100);
  const [blur, setBlur] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [hue, setHue] = useState(0);
  const [text, setText] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const targetOptions = [60, 90, 120].filter(f => f > sourceFps) as Array<60 | 90 | 120>;

  useEffect(() => { void requestNexusPersistentStorage(); void listNexusProjects().then(setProjects).catch(() => undefined); }, []);

  function chooseFile(next: File | undefined) {
    if (!next) return;
    if (!next.type.startsWith("video/")) { setError("NEXUS V LAB accepts video files only."); return; }
    if (next.size > MAX_FILE_BYTES) { setError("This file is larger than the 650 MB NEXUS V LAB upload limit."); return; }
    if (src) URL.revokeObjectURL(src);
    setFile(next); setSrc(URL.createObjectURL(next)); setOutputUrl(null); setError(null); setSaved(false); setTrimStart(0); setTrimEnd(100);
  }
  async function saveProject() {
    if (!file) return;
    try { const now = Date.now(); await saveNexusProject({ id: crypto.randomUUID(), name: file.name.replace(/\.[^.]+$/, ""), fileName: file.name, fileType: file.type, fileSize: file.size, file, createdAt: now, updatedAt: now }); setProjects(await listNexusProjects()); setSaved(true); }
    catch (e) { setError(e instanceof Error ? e.message : "The project could not be saved on this device."); }
  }
  async function openProject(id: string) { const { getNexusProject } = await import("@/lib/nexus-storage"); const project = await getNexusProject(id); if (!project) return; chooseFile(new File([project.file], project.fileName, { type: project.fileType })); }
  function togglePlay() { const v = videoRef.current; if (!v) return; if (v.paused) { void v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); } }
  async function processVideo(mode: "enhance" | "fps" | "encode") {
    if (!file) return; setProcessing(true); setProgress(0); setError(null); setOutputUrl(null);
    try { const blob = mode === "enhance" ? await enhanceVideo(file, scale, preset, setProgress) : mode === "fps" ? await interpolateVideo(file, targetFps, setProgress) : await encodeVideo(file, compression, setProgress); setOutputUrl(URL.createObjectURL(blob)); }
    catch (e) { setError(e instanceof Error ? e.message : "Video processing failed."); } finally { setProcessing(false); }
  }

  const previewStyle = { opacity: opacity / 100, filter: `blur(${blur}px) brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hue}deg)`, transform: `${mirrorX ? "scaleX(-1)" : ""} ${mirrorY ? "scaleY(-1)" : ""}`.trim() };
  const effectClass = effect === "GLOW" ? "nexus-glow" : effect === "RGB" ? "nexus-rgb" : effect === "GLITCH" ? "nexus-glitch" : effect === "SHAKE" ? "nexus-shake" : effect === "CHROMA" ? "nexus-chroma" : effect === "VIGNETTE" ? "nexus-vignette" : effect === "GRAIN" ? "nexus-grain" : effect === "TRAIL" ? "nexus-trail" : "";

  return <main className="min-h-screen overflow-hidden bg-[#010505] text-white" style={{ fontFamily: "Inter, ui-sans-serif, system-ui" }}>
    <style>{`.nexus-glow{filter:brightness(1.12) contrast(1.05) saturate(1.15) drop-shadow(0 0 18px rgba(114,245,220,.48))}.nexus-rgb{filter:drop-shadow(3px 0 0 rgba(255,0,80,.42)) drop-shadow(-3px 0 0 rgba(0,210,255,.42))}.nexus-chroma{filter:saturate(1.6) contrast(1.08)}.nexus-vignette{box-shadow:inset 0 0 100px 40px #000}.nexus-grain{filter:contrast(1.08)}@keyframes nxshake{0%,100%{transform:translate(0)}25%{transform:translate(-3px,2px)}50%{transform:translate(3px,-2px)}75%{transform:translate(-2px,-1px)}}.nexus-shake{animation:nxshake .16s infinite}.nexus-glitch{animation:nxshake .25s steps(2) infinite;clip-path:inset(0)}.nexus-trail{filter:blur(.2px) saturate(1.2)}`}</style>
    <div className="pointer-events-none fixed inset-0 opacity-40" style={{ background: "radial-gradient(circle at 50% -10%, rgba(114,245,220,.10), transparent 38%)" }} />
    <header className="relative mx-auto flex max-w-[1500px] items-center justify-between border-b border-white/[.06] px-5 py-4 sm:px-8"><div><p className="text-lg font-black tracking-[.18em]" style={{ color: aqua }}>NEXUS V LAB</p><p className="mt-1 text-[8px] tracking-[.3em] text-white/25">V = VIDEO · LOCAL EDITING LAB</p></div><div className="flex gap-3 text-[8px] font-bold tracking-widest text-white/30"><a href="/terms">TERMS</a><a href="/privacy">PRIVACY</a><a href="/cookies">COOKIES</a></div></header>

    <div className="relative mx-auto grid max-w-[1500px] grid-cols-[190px_minmax(0,1fr)_300px] gap-3 px-3 py-3 lg:grid-cols-[210px_minmax(0,1fr)_330px]">
      <aside className="rounded-2xl border border-white/[.07] bg-black/50 p-2"><ToolButton icon={<Upload />} label="IMPORT" active={!file} onClick={() => document.getElementById("nx-file")?.click()} /><input id="nx-file" type="file" accept="video/*" className="hidden" onChange={e => chooseFile(e.target.files?.[0])} />{(["EDIT","EFFECTS","MASK","COLOR","MOTION","AUDIO","TEXT","QUALITY","EXPORT"] as Tool[]).map(t => <ToolButton key={t} label={t} active={tool === t} onClick={() => setTool(t)} />)}<div className="my-3 h-px bg-white/[.06]" /><ToolButton icon={<FolderOpen />} label="PROJECTS" onClick={() => document.getElementById("nx-projects")?.scrollIntoView({ behavior: "smooth" })} /><ToolButton icon={<Save />} label={saved ? "SAVED" : "SAVE"} disabled={!file || processing} onClick={() => void saveProject()} /></aside>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-white/[.07] bg-black/70">
        <div className="flex items-center justify-between border-b border-white/[.06] px-4 py-3"><div className="flex items-center gap-2 text-[9px] font-bold tracking-[.25em] text-white/40"><Film className="h-4 w-4" style={{ color: aqua }} />{tool}</div><span className="text-[8px] text-white/25">MAX SOURCE 650 MB · DEVICE LOCAL</span></div>
        <div className="relative flex aspect-video items-center justify-center bg-[#000]">
          {src ? <><video ref={videoRef} src={outputUrl ?? src} muted={muted} className={`max-h-full max-w-full object-contain ${effectClass}`} style={previewStyle} onEnded={() => setPlaying(false)} /><div className="pointer-events-none absolute inset-0" style={effect === "VIGNETTE" ? { boxShadow: "inset 0 0 140px 55px rgba(0,0,0,.92)" } : undefined} />{text && <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><span className="text-3xl font-black text-white drop-shadow-[0_0_15px_rgba(114,245,220,.8)]">{text}</span></div>}</> : <button className="flex h-full w-full flex-col items-center justify-center" onClick={() => document.getElementById("nx-file")?.click()}><Upload className="h-10 w-10" style={{ color: aqua }} /><p className="mt-4 text-xl font-semibold">Import video</p><p className="mt-2 text-xs text-white/25">MP4, MOV, WebM and browser-supported video · max 650 MB</p></button>}
          {processing && <div className="absolute inset-x-10 bottom-5"><div className="mb-2 flex justify-between text-[8px] text-white/40"><span>PROCESSING</span><span>{Math.round(progress * 100)}%</span></div><div className="h-1 bg-white/10"><div className="h-full" style={{ width: `${progress * 100}%`, background: aqua }} /></div></div>}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-y border-white/[.06] bg-white/[.015] p-2"><button onClick={togglePlay} disabled={!src} className="nxbtn">{playing ? <Pause /> : <Play />}</button><button onClick={() => setMuted(v => !v)} className="nxbtn">{muted ? <VolumeX /> : <Volume2 />}</button><button onClick={() => setReversed(v => !v)} className={`nxbtn ${reversed ? "active" : ""}`}><RotateCcw /> REVERSE</button><button onClick={() => setFrozen(v => !v)} className={`nxbtn ${frozen ? "active" : ""}`}><Pause /> FREEZE</button><button onClick={() => setMirrorX(v => !v)} className="nxbtn"><FlipHorizontal /> FLIP X</button><button onClick={() => setMirrorY(v => !v)} className="nxbtn"><FlipVertical /> FLIP Y</button><button onClick={() => { setTrimStart(0); setTrimEnd(100); }} className="nxbtn"><Undo2 /> RESET</button></div>
        <div className="relative h-28 border-t border-white/[.06] bg-[#030707] p-4"><div className="absolute left-5 right-5 top-7 h-12 rounded-lg border border-cyan-200/10 bg-cyan-200/[.025]" /><div className="relative z-10 flex h-full items-center justify-center text-[9px] tracking-[.25em] text-white/20"><Scissors className="mr-2 h-4 w-4" /> TIMELINE / CLIPS / KEYFRAMES</div></div>
      </section>

      <aside className="max-h-[calc(100vh-110px)] overflow-y-auto rounded-2xl border border-white/[.07] bg-black/50 p-3">
        {tool === "EDIT" && <><Panel title="CLIP"><Range label="TRIM START" value={trimStart} onChange={setTrimStart} /><Range label="TRIM END" value={trimEnd} onChange={setTrimEnd} /><Range label="SPEED" value={speed * 50} min={25} max={200} onChange={v => setSpeed(v / 50)} /><div className="grid grid-cols-2 gap-2"><SmallButton icon={<Scissors />} label="SPLIT" /><SmallButton icon={<Crop />} label="CROP" /><SmallButton icon={<RotateCcw />} label="ROTATE" /><SmallButton icon={<RotateCw />} label="ROTATE +" /></div></Panel><Panel title="TRANSFORM"><Range label="OPACITY" value={opacity} onChange={setOpacity} /><SmallButton icon={<FlipHorizontal />} label="FLIP X" onClick={() => setMirrorX(v => !v)} /><SmallButton icon={<FlipVertical />} label="FLIP Y" onClick={() => setMirrorY(v => !v)} /></Panel></>}
        {tool === "EFFECTS" && <Panel title="EFFECT LIBRARY"><div className="grid grid-cols-2 gap-2">{([["GLOW","Neon glow"],["RGB","RGB split"],["GLITCH","Glitch"],["SHAKE","Shake"],["BLUR","Motion blur"],["CHROMA","Chromatic"],["VIGNETTE","Vignette"],["GRAIN","Film grain"],["TRAIL","Echo / trails"]] as [Effect,string][]).map(([id,label]) => <button key={id} onClick={() => setEffect(id)} className={`rounded-xl border p-3 text-left text-[9px] ${effect === id ? "border-cyan-200/40 bg-cyan-200/10 text-cyan-100" : "border-white/[.07] text-white/45"}`}><Sparkles className="mb-2 h-3.5 w-3.5" style={{ color: aqua }} />{label}</button>)}</div><p className="mt-3 text-[9px] leading-5 text-white/25">Browser preview effects are non-destructive. Export processing can be expanded with FFmpeg filters.</p></Panel>}
        {tool === "MASK" && <Panel title="MASKING"><div className="grid grid-cols-2 gap-2"><SmallButton icon={<Layers3 />} label="RECTANGLE" /><SmallButton icon={<Crop />} label="ELLIPSE" /><SmallButton icon={<EyeOff />} label="FEATHER" /><SmallButton icon={<Plus />} label="ADD MASK" /></div><Range label="FEATHER" value={0} /><Range label="OPACITY" value={opacity} onChange={setOpacity} /><p className="mt-3 text-[9px] leading-5 text-white/25">Mask tools are staged here for non-destructive clip compositing.</p></Panel>}
        {tool === "COLOR" && <Panel title="COLOR GRADE"><Range label="BRIGHTNESS" value={brightness} min={50} max={150} onChange={setBrightness} /><Range label="CONTRAST" value={contrast} min={50} max={150} onChange={setContrast} /><Range label="SATURATION" value={saturation} min={0} max={200} onChange={setSaturation} /><Range label="HUE" value={hue + 180} min={0} max={360} onChange={v => setHue(v - 180)} /><div className="grid grid-cols-2 gap-2"><SmallButton icon={<Palette />} label="LUT" /><SmallButton icon={<Undo2 />} label="RESET GRADE" /></div></Panel>}
        {tool === "MOTION" && <Panel title="MOTION"><Select label="SOURCE FPS" value={String(sourceFps)} onChange={v => { const fps = Number(v) as 30 | 60 | 90; setSourceFps(fps); const next = [60,90,120].find(f => f > fps) as 60 | 90 | 120 | undefined; if (next) setTargetFps(next); }} options={[["30","30 FPS"],["60","60 FPS"],["90","90 FPS"]]} /><Select label="TARGET FPS" value={String(targetFps)} onChange={v => setTargetFps(Number(v) as 60 | 90 | 120)} options={targetOptions.map(f => [String(f), `${sourceFps} → ${f} FPS`])} /><SmallButton icon={<Gauge />} label="MOTION BLUR" /><SmallButton icon={<Play />} label="SPEED RAMP" /></Panel>}
        {tool === "AUDIO" && <Panel title="AUDIO"><Range label="VOLUME" value={volume} onChange={setVolume} /><div className="grid grid-cols-2 gap-2"><SmallButton icon={<VolumeX />} label="MUTE" onClick={() => setMuted(v => !v)} /><SmallButton icon={<Volume2 />} label="FADE" /></div></Panel>}
        {tool === "TEXT" && <Panel title="TEXT"><input value={text} onChange={e => setText(e.target.value)} placeholder="Type overlay text" className="w-full rounded-xl border border-white/[.08] bg-black px-3 py-3 text-xs text-white outline-none focus:border-cyan-200/30" /><div className="grid grid-cols-2 gap-2"><SmallButton icon={<Type />} label="TITLE" /><SmallButton icon={<Type />} label="CAPTION" /><SmallButton icon={<Sparkles />} label="GLOW TEXT" /><SmallButton icon={<Play />} label="ANIMATE" /></div></Panel>}
        {tool === "QUALITY" && <Panel title="QUALITY"><Select label="ENHANCEMENT" value={preset} onChange={v => setPreset(v as EnhancementPreset)} options={[["CLEAN","CLEAN — denoise"],["SHARP","SHARP — sharpen"],["DETAIL","DETAIL — denoise + sharpen"]]} /><Select label="UPSCALE" value={String(scale)} onChange={v => setScale(Number(v) as EnhancementScale)} options={[["100","Original"],["125","125%"],["150","150%"],["200","200%"]]} /><div className="grid grid-cols-2 gap-2"><SmallButton icon={<Sparkles />} label="ENHANCE" onClick={() => void processVideo("enhance")} /><SmallButton icon={<WandSparkles />} label="DENOISE" onClick={() => { setPreset("CLEAN"); void processVideo("enhance"); }} /></div></Panel>}
        {tool === "EXPORT" && <Panel title="EXPORT"><Select label="ENCODING" value={compression} onChange={v => setCompression(v as CompressionPreset)} options={[["SOCIAL","SOCIAL — smaller"],["BALANCED","BALANCED — quality / size"],["HIGH_QUALITY","HIGH QUALITY — larger"]]} /><div className="space-y-2"><SmallButton icon={<WandSparkles />} label="ENCODE / COMPRESS" onClick={() => void processVideo("encode")} /><SmallButton icon={<Gauge />} label={`INTERPOLATE ${targetFps} FPS`} onClick={() => void processVideo("fps")} /></div>{outputUrl && <a href={outputUrl} download="nexus-v-lab-export.mp4" className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-cyan-200/30 bg-cyan-200/10 px-3 py-3 text-[9px] font-black tracking-widest text-cyan-100"><Download className="h-3.5 w-3.5" /> DOWNLOAD</a>}</Panel>}
      </aside>
    </div>

    <section id="nx-projects" className="relative mx-auto max-w-[1500px] px-5 pb-24 pt-4 sm:px-8"><div className="mb-4 flex items-center justify-between"><div><p className="text-[9px] font-bold tracking-[.28em]" style={{ color: aqua }}>LOCAL PROJECTS</p><p className="mt-2 text-xs text-white/30">Saved on this device. Browser storage can be cleared, so keep backups of important media.</p></div><ShieldCheck className="h-5 w-5" style={{ color: aqua }} /></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{projects.map(project => <div key={project.id} className="rounded-2xl border border-white/[.07] bg-white/[.02] p-4"><button className="block w-full text-left" onClick={() => void openProject(project.id)}><div className="flex items-center gap-3"><FolderOpen className="h-4 w-4" style={{ color: aqua }} /><div className="min-w-0"><p className="truncate text-sm text-white/80">{project.name}</p><p className="mt-1 text-[10px] text-white/25">{formatBytes(project.fileSize)}</p></div></div></button><button className="mt-3 text-[9px] tracking-widest text-red-300/60 hover:text-red-300" onClick={async () => { await deleteNexusProject(project.id); setProjects(await listNexusProjects()); }}>DELETE LOCAL PROJECT</button></div>)}</div></section>
  </main>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) { return <div className="space-y-3"><p className="text-[9px] font-bold tracking-[.25em]" style={{ color: aqua }}>{title}</p>{children}</div>; }
function ToolButton({ icon, label, active, disabled, onClick }: { icon?: React.ReactNode; label: string; active?: boolean; disabled?: boolean; onClick: () => void }) { return <button disabled={disabled} onClick={onClick} className={`mb-1 flex w-full items-center gap-2 rounded-xl px-3 py-3 text-[9px] font-black tracking-[.14em] transition ${active ? "bg-cyan-200/10 text-cyan-100" : "text-white/35 hover:bg-white/[.04] hover:text-white/70"} disabled:opacity-30`}>{icon ?? <span className="w-4" />}{label}</button>; }
function SmallButton({ icon, label, onClick }: { icon?: React.ReactNode; label: string; onClick?: () => void }) { return <button onClick={onClick} className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/[.07] bg-white/[.02] px-2 text-[8px] font-bold tracking-widest text-white/50 transition hover:border-cyan-200/25 hover:bg-cyan-200/[.05] hover:text-cyan-100">{icon && <span className="h-3.5 w-3.5">{icon}</span>}{label}</button>; }
function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) { return <label className="block text-[9px] text-white/35">{label}<select value={value} onChange={e => onChange(e.target.value)} className="mt-2 w-full rounded-xl border border-white/[.08] bg-black px-3 py-3 text-xs text-white outline-none focus:border-cyan-200/30">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>; }
function Range({ label, value, onChange = () => undefined, min = 0, max = 100 }: { label: string; value: number; onChange?: (v: number) => void; min?: number; max?: number }) { return <label className="block text-[9px] text-white/35">{label}<div className="mt-2 flex items-center gap-2"><input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} className="w-full accent-cyan-200" /><span className="w-10 text-right text-[9px] text-white/30">{Math.round(value)}</span></div></label>; }
function formatBytes(bytes: number) { if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`; return `${(bytes / (1024 * 1024)).toFixed(1)} MB`; }
