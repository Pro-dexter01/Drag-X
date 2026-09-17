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

  try {
    return await loading;
  } finally {
    loading = null;
  }
}

export type InterpolationTarget = 60 | 90 | 120;

export async function interpolateVideo(
  file: File,
  targetFps: InterpolationTarget,
  onProgress?: (progress: number) => void,
  onLog?: (message: string) => void,
) {
  const engine = await getEngine(onLog);
  const inputName = `dragx-input-${Date.now()}.${file.name.split(".").pop() || "mp4"}`;
  const outputName = `dragx-${targetFps}fps-${Date.now()}.mp4`;

  engine.on("progress", ({ progress }) => {
    onProgress?.(Math.max(0, Math.min(1, progress)));
  });

  await engine.writeFile(inputName, await fetchFile(file));

  const filter = `minterpolate=fps=${targetFps}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1`;
  const result = await engine.exec([
    "-i",
    inputName,
    "-vf",
    filter,
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "18",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    outputName,
  ]);

  if (result !== 0) {
    throw new Error("FFmpeg could not interpolate this video. Try a shorter clip or a supported MP4/MOV file.");
  }

  const data = await engine.readFile(outputName);
  if (!(data instanceof Uint8Array)) throw new Error("The processed video could not be read.");

  await engine.deleteFile(inputName).catch(() => undefined);
  await engine.deleteFile(outputName).catch(() => undefined);

  onProgress?.(1);
  return new Blob([data.buffer as ArrayBuffer], { type: "video/mp4" });
}
