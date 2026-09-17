import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";

let ffmpeg: FFmpeg | null = null;
let loading: Promise<FFmpeg> | null = null;

async function getEngine() {
  if (ffmpeg) return ffmpeg;
  if (loading) return loading;
  loading = (async () => {
    const engine = new FFmpeg();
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

export type CompressionPreset = "SOCIAL" | "BALANCED" | "HIGH_QUALITY";

export async function encodeVideo(
  file: File,
  preset: CompressionPreset,
  onProgress?: (progress: number) => void,
) {
  const engine = await getEngine();
  const stamp = Date.now();
  const ext = file.name.split(".").pop() || "mp4";
  const inputName = `dragx-encode-${stamp}.${ext}`;
  const outputName = `dragx-export-${stamp}.mp4`;

  engine.on("progress", ({ progress }) => onProgress?.(Math.max(0, Math.min(1, progress))));
  await engine.writeFile(inputName, await fetchFile(file));

  const crf = preset === "SOCIAL" ? "26" : preset === "BALANCED" ? "22" : "18";
  const videoBitrate = preset === "SOCIAL" ? "5M" : preset === "BALANCED" ? "8M" : "14M";
  const audioBitrate = preset === "SOCIAL" ? "128k" : "192k";

  const result = await engine.exec([
    "-i", inputName,
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", crf,
    "-maxrate", videoBitrate,
    "-bufsize", preset === "SOCIAL" ? "10M" : preset === "BALANCED" ? "16M" : "28M",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", audioBitrate,
    "-movflags", "+faststart",
    outputName,
  ]);

  if (result !== 0) throw new Error("DRAG X could not encode this video. Try a shorter or supported video file.");
  const data = await engine.readFile(outputName);
  if (!(data instanceof Uint8Array)) throw new Error("The encoded video could not be read.");
  await engine.deleteFile(inputName).catch(() => undefined);
  await engine.deleteFile(outputName).catch(() => undefined);
  onProgress?.(1);
  return new Blob([data.buffer as ArrayBuffer], { type: "video/mp4" });
}
