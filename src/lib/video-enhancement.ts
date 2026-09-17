import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";

let ffmpeg: FFmpeg | null = null;
let loading: Promise<FFmpeg> | null = null;

async function getEngine(onLog?: (message: string) => void) {
  if (ffmpeg) return ffmpeg;
  if (loading) return loading;
  loading = (async () => {
    const engine = new FFmpeg();
    engine.on("log", ({ message }) => onLog?.(message));
    const base = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd";
    await engine.load({
      coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm"),
      workerURL: await toBlobURL(`${base}/ffmpeg-core.worker.js`, "text/javascript"),
    });
    ffmpeg = engine;
    return engine;
  })();
  try { return await loading; } finally { loading = null; }
}

export type EnhancementScale = 100 | 125 | 150 | 200;
export type EnhancementPreset = "CLEAN" | "SHARP" | "DETAIL";

export async function enhanceVideo(
  file: File,
  scale: EnhancementScale,
  preset: EnhancementPreset,
  onProgress?: (progress: number) => void,
) {
  const engine = await getEngine();
  const stamp = Date.now();
  const ext = file.name.split(".").pop() || "mp4";
  const inputName = `dragx-enhance-${stamp}.${ext}`;
  const outputName = `dragx-enhanced-${stamp}.mp4`;

  engine.on("progress", ({ progress }) => onProgress?.(Math.max(0, Math.min(1, progress))));
  await engine.writeFile(inputName, await fetchFile(file));

  const filters: string[] = [];
  if (scale !== 100) {
    filters.push(`scale=iw*${scale / 100}:ih*${scale / 100}:flags=lanczos`);
  }
  if (preset === "CLEAN") filters.push("hqdn3d=1.2:1.2:6:6");
  if (preset === "SHARP") filters.push("unsharp=5:5:0.55:5:5:0");
  if (preset === "DETAIL") filters.push("hqdn3d=0.8:0.8:4:4,unsharp=5:5:0.75:5:5:0");

  const args = ["-i", inputName];
  if (filters.length) args.push("-vf", filters.join(","));
  args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", outputName);

  const result = await engine.exec(args);
  if (result !== 0) throw new Error("DRAG X could not enhance this video. Try a shorter or supported video file.");
  const data = await engine.readFile(outputName);
  if (!(data instanceof Uint8Array)) throw new Error("The enhanced video could not be read.");
  await engine.deleteFile(inputName).catch(() => undefined);
  await engine.deleteFile(outputName).catch(() => undefined);
  onProgress?.(1);
  return new Blob([data.buffer as ArrayBuffer], { type: "video/mp4" });
}
