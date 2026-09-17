import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Film, Loader2, Search, Upload, WandSparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { NeonButton, Panel, inputClass } from "@/components/dx";
import { checkAccessKey } from "@/lib/access.functions";
import { getStoredAccessKey, getStoredAccessSession } from "@/lib/access-client";
import { interpolateVideo } from "@/lib/video-interpolation";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/gaming-videos")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X — Gaming Video Lab" }] }),
  component: Page,
});

const cats = ["ALL", "FREE FIRE", "TUTORIALS", "HIGHLIGHTS", "MONTAGES", "GUIDES"];

function Page() {
  const navigate = useNavigate();
  const check = useServerFn(checkAccessKey);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<"HUB" | "EDITOR">("HUB");
  const feature = useQuery({
    queryKey: ["gaming-video-feature"],
    queryFn: async () => {
      const { data } = await supabase
        .from("app_settings")
        .select(
          "gaming_video_lab_enabled,gaming_video_hub_enabled,gaming_video_editor_enabled,gaming_quality_enhancer_enabled,gaming_fps_interpolation_enabled,gaming_quality_shield_enabled",
        )
        .eq("id", true)
        .single();
      return data ?? null;
    },
    staleTime: 30000,
  });

  useEffect(() => {
    const key = getStoredAccessKey();
    const session = getStoredAccessSession();
    if (!key || !session) {
      void navigate({ to: "/premium", replace: true });
      return;
    }
    void check({ data: { key, sessionToken: session } })
      .then((result) => setAllowed(result.active))
      .catch(() => setAllowed(false));
  }, [check, navigate]);

  if (feature.data && !feature.data.gaming_video_lab_enabled) {
    return (
      <Shell>
        <Panel className="p-10 text-center">
          <Film className="mx-auto h-8 w-8 text-primary" />
          <h1 className="display mt-5 text-3xl">VIDEO LAB OFFLINE</h1>
          <p className="mt-3 text-sm text-white/40">This feature is currently disabled by DRAG X administration.</p>
        </Panel>
      </Shell>
    );
  }

  if (allowed === false) {
    return (
      <Shell>
        <Panel className="p-10 text-center">
          <h1 className="display text-3xl">PREMIUM REQUIRED</h1>
          <p className="mt-3 text-sm text-white/40">Activate Premium or a valid access key to use the Gaming Video Lab.</p>
        </Panel>
      </Shell>
    );
  }

  const hub = feature.data?.gaming_video_hub_enabled !== false;
  const editor = feature.data?.gaming_video_editor_enabled !== false;

  return (
    <Shell>
      <p className="text-[9px] tracking-[.3em] text-primary">DRAG X / GAMING VIDEO LAB</p>
      <h1 className="display mt-3 text-4xl sm:text-6xl">
        PLAY. <span className="neon-text">EDIT. ENHANCE.</span>
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-white/40">
        Gaming-only video tools with editing, quality processing and real motion-interpolated high-FPS export.
      </p>

      <div className="mt-7 flex w-fit rounded-xl border border-white/10 bg-white/[.025] p-1">
        {hub && (
          <button onClick={() => setTab("HUB")} className={`rounded-lg px-4 py-2 text-[9px] font-bold tracking-widest ${tab === "HUB" ? "bg-primary/10 text-primary" : "text-white/40"}`}>
            VIDEO HUB
          </button>
        )}
        {editor && (
          <button onClick={() => setTab("EDITOR")} className={`rounded-lg px-4 py-2 text-[9px] font-bold tracking-widest ${tab === "EDITOR" ? "bg-primary/10 text-primary" : "text-white/40"}`}>
            EDITOR
          </button>
        )}
      </div>

      {tab === "HUB" ? <Hub /> : <Editor settings={feature.data} />}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <AppHeader />
      <main className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8">{children}</main>
    </div>
  );
}

function Hub() {
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("ALL");
  const q = useQuery({
    queryKey: ["gaming-videos", search, cat],
    queryFn: async () => {
      let request = supabase
        .from("gaming_videos")
        .select("id,title,thumbnail_url,video_url,game,category,creator")
        .eq("published", true)
        .order("featured", { ascending: false })
        .order("sort_order", { ascending: true });
      if (cat !== "ALL") request = request.eq("category", cat);
      const { data } = await request;
      return (data ?? []).filter((video) => `${video.title} ${video.game} ${video.creator ?? ""}`.toLowerCase().includes(search.toLowerCase()));
    },
  });

  return (
    <section className="mt-8">
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/25" />
          <input className={`${inputClass} pl-11`} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search gaming videos…" />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {cats.map((category) => (
            <button key={category} onClick={() => setCat(category)} className={`whitespace-nowrap rounded-xl border px-4 py-3 text-[9px] font-bold tracking-widest ${cat === category ? "border-primary/40 bg-primary/10 text-primary" : "border-white/10 text-white/35"}`}>
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(q.data ?? []).map((video) => (
          <a key={video.id} href={video.video_url} target="_blank" rel="noreferrer">
            <Panel className="overflow-hidden p-0 hover:border-primary/30">
              <div className="aspect-video bg-white/[.03]">
                {video.thumbnail_url ? <img src={video.thumbnail_url} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center"><Film className="h-8 w-8 text-white/15" /></div>}
              </div>
              <div className="p-5">
                <p className="text-[8px] tracking-[.2em] text-primary">{video.game} · {video.category}</p>
                <h2 className="display mt-2 text-lg">{video.title}</h2>
                <p className="mt-1 text-xs text-white/35">{video.creator || "DRAG X"}</p>
              </div>
            </Panel>
          </a>
        ))}
      </div>
    </section>
  );
}

function Editor({ settings }: { settings: any }) {
  const [file, setFile] = useState<File | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const [scale, setScale] = useState(100);
  const [targetFps, setTargetFps] = useState<60 | 90 | 120>(60);
  const [sourceFps, setSourceFps] = useState<30 | 60 | 90>(30);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const targetOptions = [60, 90, 120].filter((fps) => fps > sourceFps) as Array<60 | 90 | 120>;

  function chooseFile(next: File | undefined) {
    if (!next) return;
    if (!next.type.startsWith("video/")) {
      setError("Please select a video file.");
      return;
    }
    setFile(next);
    setSrc(URL.createObjectURL(next));
    setOutputUrl(null);
    setError(null);
  }

  async function processFps() {
    if (!file) return;
    setProcessing(true);
    setProgress(0);
    setError(null);
    setOutputUrl(null);
    try {
      const blob = await interpolateVideo(file, targetFps, setProgress);
      setOutputUrl(URL.createObjectURL(blob));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Video processing failed.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <section className="mt-8 grid gap-5 lg:grid-cols-[1.5fr_.8fr]">
      <Panel className="overflow-hidden p-0">
        <div className="aspect-video bg-black">
          {src ? (
            <video src={outputUrl ?? src} controls className="h-full w-full object-contain" style={{ filter: `contrast(${contrast}%) saturate(${saturation}%)` }} />
          ) : (
            <label className="flex h-full cursor-pointer flex-col items-center justify-center">
              <Upload className="h-8 w-8 text-primary" />
              <span className="mt-4 text-sm">Import gaming video</span>
              <span className="mt-2 text-xs text-white/30">30 → 60 → 120 FPS processing runs locally in your browser.</span>
              <input type="file" accept="video/*" className="hidden" onChange={(event) => chooseFile(event.target.files?.[0])} />
            </label>
          )}
        </div>
        {processing && (
          <div className="border-t border-white/10 p-4">
            <div className="mb-2 flex justify-between text-[9px] tracking-widest text-white/40"><span>INTERPOLATING FRAMES</span><span>{Math.round(progress * 100)}%</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-primary transition-all" style={{ width: `${progress * 100}%` }} /></div>
          </div>
        )}
      </Panel>

      <Panel>
        <p className="text-[9px] tracking-[.3em] text-primary">VIDEO PROCESSOR</p>
        <div className="mt-5 space-y-4">
          <label className="block text-xs text-white/45">Source FPS<select className={`${inputClass} mt-2`} value={sourceFps} onChange={(event) => { const value = Number(event.target.value) as 30 | 60 | 90; setSourceFps(value); const next = [60, 90, 120].find((fps) => fps > value) as 60 | 90 | 120 | undefined; if (next) setTargetFps(next); }}><option value="30">30 FPS</option><option value="60">60 FPS</option><option value="90">90 FPS</option></select></label>
          <label className="block text-xs text-white/45">Target FPS<select className={`${inputClass} mt-2`} value={targetFps} onChange={(event) => setTargetFps(Number(event.target.value) as 60 | 90 | 120)} disabled={processing}>{targetOptions.map((fps) => <option key={fps} value={fps}>{sourceFps} → {fps} FPS</option>)}</select></label>

          {settings?.gaming_fps_interpolation_enabled !== false && (
            <div className="rounded-xl border border-primary/15 bg-primary/[.04] p-3 text-[10px] leading-5 text-white/45">
              <strong className="text-primary">REAL FRAME INTERPOLATION</strong><br />DRAG X generates intermediate frames with FFmpeg motion-compensated interpolation. It does not simply duplicate frames.
            </div>
          )}

          <label className="block text-xs text-white/45">Speed<select className={`${inputClass} mt-2`} value={speed} onChange={(event) => setSpeed(Number(event.target.value))}><option value=".5">0.5×</option><option value="1">1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>
          <label className="block text-xs text-white/45">Contrast<input type="range" min="80" max="140" value={contrast} onChange={(event) => setContrast(Number(event.target.value))} className="mt-2 w-full" /></label>
          <label className="block text-xs text-white/45">Saturation<input type="range" min="50" max="150" value={saturation} onChange={(event) => setSaturation(Number(event.target.value))} className="mt-2 w-full" /></label>

          {settings?.gaming_quality_enhancer_enabled !== false && (
            <label className="block text-xs text-white/45">Upscale<select className={`${inputClass} mt-2`} value={scale} onChange={(event) => setScale(Number(event.target.value))}><option value="100">Original</option><option value="125">125%</option><option value="150">150%</option><option value="200">200%</option></select></label>
          )}

          {settings?.gaming_quality_shield_enabled !== false && (
            <div className="rounded-xl border border-white/10 bg-white/[.02] p-3 text-[10px] leading-5 text-white/40"><WandSparkles className="mr-2 inline h-3.5 w-3.5 text-primary" />Quality Shield keeps export settings controlled to reduce avoidable re-encoding.</div>
          )}

          {error && <p className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-300">{error}</p>}

          <NeonButton className="w-full" disabled={!file || processing || settings?.gaming_fps_interpolation_enabled === false} onClick={() => void processFps()}>
            {processing ? <><Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> PROCESSING {Math.round(progress * 100)}%</> : `INTERPOLATE ${sourceFps} → ${targetFps} FPS`}
          </NeonButton>

          {outputUrl && (
            <a href={outputUrl} download={`dragx-${targetFps}fps.mp4`} className="block rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-center text-[10px] font-bold tracking-widest text-primary hover:bg-primary/15">DOWNLOAD {targetFps} FPS VIDEO</a>
          )}
        </div>
      </Panel>
    </section>
  );
}
