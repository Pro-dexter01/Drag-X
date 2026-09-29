export type DetectedDevice = {
  model: string;
  modelCode?: string | null;
  marketingName?: string | null;
  brand?: string;
  platform: "ANDROID" | "IPHONE";
  source: "client-hints" | "user-agent";
  ramGb?: number | null;
  resolution?: string | null;
  refreshHz?: number | null;
  dpi?: number | null;
  pixelRatio?: number | null;
  smallestWidth?: number | null;
};

type UAData = { model?: string; platform?: string; mobile?: boolean };
type NavigatorWithUAData = Navigator & {
  deviceMemory?: number;
  userAgentData?: UAData & { getHighEntropyValues?: (hints: string[]) => Promise<UAData> };
};

function cleanModel(value: string | undefined) {
  const model = value?.replace(/[\\/]+/g, " ").replace(/\\s+/g, " ").trim();
  if (!model || /^(generic|unknown|android|linux|mobile)$/i.test(model)) return "";
  return model;
}

function extractModelCode(value: string | undefined) {
  const v = cleanModel(value);
  if (!v) return null;
  const m = v.match(/\\b(?:CPH\\d{4}|P(?:A|D)\\d{3,5}|SM-[A-Z0-9-]+|V[0-9A-Z-]{3,}|RMX\\d{3,5}|TECNO [A-Z0-9-]+|Infinix [A-Z0-9-]+)\\b/i);
  return m?.[0]?.toUpperCase() ?? (/^(?:CPH\\d{4}|SM-[A-Z0-9-]+|RMX\\d{3,5})$/i.test(v) ? v.toUpperCase() : null);
}

function marketingNameFromModel(value: string | undefined) {
  const v = cleanModel(value);
  if (!v || extractModelCode(v)) return null;
  return v;
}
  const model = value?.replace(/[\\/]+/g, " ").replace(/\s+/g, " ").trim();
  if (!model || /^(generic|unknown|android|linux|mobile)$/i.test(model)) return "";
  return model;
}

function modelFromUserAgent(ua: string) {
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";
  const android = ua.match(/Android[^;)]*;\s*(?:[a-z]{2}[-_][A-Z]{2};\s*)?(?:wv;\s*)?(?:[^;]+;\s*)?([^;)]+?)(?:\s+Build[ /][^;)]+)?[;)]/i);
  const candidate = cleanModel(android?.[1]);
  if (candidate && !/^(Build|wv|Mobile|Tablet)$/i.test(candidate)) return candidate;
  return "";
}

function brandFromModel(model: string) {
  const first = model.trim().split(/\s+/)[0]?.toUpperCase();
  if (!first) return undefined;
  const known: Record<string, string> = { SAMSUNG: "Samsung", SM: "Samsung", OPPO: "OPPO", ONEPLUS: "OnePlus", REALME: "realme", VIVO: "vivo", XIAOMI: "Xiaomi", REDMI: "Redmi", POCO: "POCO", TECNO: "TECNO", INFINIX: "Infinix", HUAWEI: "Huawei", HONOR: "HONOR", GOOGLE: "Google", ASUS: "ASUS", MOTOROLA: "Motorola", SONY: "Sony", NOKIA: "Nokia", LENOVO: "Lenovo", ZTE: "ZTE" };
  return known[first] ?? undefined;
}

function currentDisplay() {
  const width = Math.round(window.screen.width * (window.devicePixelRatio || 1));
  const height = Math.round(window.screen.height * (window.devicePixelRatio || 1));
  return width > 0 && height > 0 ? `${width}x${height}` : null;
}

export async function detectDevice(): Promise<DetectedDevice | null> {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as NavigatorWithUAData;
  const ua = navigator.userAgent || "";
  const isApple = /iPhone|iPad|iPod/i.test(ua) || /iOS/i.test(nav.userAgentData?.platform || "");
  const ramGb = typeof nav.deviceMemory === "number" ? nav.deviceMemory : null;
  const resolution = typeof window !== "undefined" ? currentDisplay() : null;
  const pixelRatio = typeof window !== "undefined" ? window.devicePixelRatio || 1 : null;
  // Browser estimate only: Android does not expose the Developer Options "Smallest width" value directly.
  const smallestWidth = typeof window !== "undefined" ? Math.min(window.innerWidth, window.innerHeight) : null;

  if (isApple) {
    return { model: /iPad/i.test(ua) ? "iPad" : "iPhone", brand: "Apple", platform: "IPHONE", source: "user-agent", ramGb, resolution, refreshHz: null, dpi: pixelRatio ? Math.round(pixelRatio * 160) : null, pixelRatio, smallestWidth };
  }

  const platform = /Android/i.test(ua) || /Android/i.test(nav.userAgentData?.platform || "") ? "ANDROID" : null;
  if (!platform) return null;

  try {
    const data = nav.userAgentData?.getHighEntropyValues ? await nav.userAgentData.getHighEntropyValues(["model", "platform"]) : null;
    const rawModel = cleanModel(data?.model) || modelFromUserAgent(ua);
    const modelCode = extractModelCode(rawModel);
    const marketingName = marketingNameFromModel(rawModel);
    const model = marketingName || modelCode || rawModel;
    if (model) return { model, modelCode, marketingName, brand: brandFromModel(modelCode || model), platform: "ANDROID", source: data?.model ? "client-hints" : "user-agent", ramGb, resolution, refreshHz: null, dpi: pixelRatio ? Math.round(pixelRatio * 160) : null, pixelRatio };
  } catch {
    // Fall through to the standard user-agent parser.
  }

  const model = modelFromUserAgent(ua);
  const modelCode = extractModelCode(model);
  const marketingName = marketingNameFromModel(model);
  return model ? { model: marketingName || modelCode || model, modelCode, marketingName, brand: brandFromModel(modelCode || model), platform: "ANDROID", source: "user-agent", ramGb, resolution, refreshHz: null, dpi: pixelRatio ? Math.round(pixelRatio * 160) : null, pixelRatio } : null;
}
