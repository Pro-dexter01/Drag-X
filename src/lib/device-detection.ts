export type DetectedDevice = {
  model: string;
  platform: "ANDROID" | "IPHONE";
  source: "client-hints" | "user-agent";
};

type NavigatorWithUAData = Navigator & {
  userAgentData?: {
    platform?: string;
    mobile?: boolean;
    getHighEntropyValues?: (hints: string[]) => Promise<{ model?: string; platform?: string }>;
  };
};

function cleanModel(value: string | undefined) {
  const model = value?.replace(/[\\/]+/g, " ").replace(/\s+/g, " ").trim();
  if (!model || /^(generic|unknown|android|linux|mobile)$/i.test(model)) return "";
  return model;
}

function modelFromUserAgent(ua: string) {
  // iPhone/iPad do not expose a marketing model through the browser UA.
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";

  const android = ua.match(/Android[^;)]*;\s*(?:[a-z]{2}[-_][A-Z]{2};\s*)?(?:wv;\s*)?(?:[^;]+;\s*)?([^;)]+?)(?:\s+Build[ /][^;)]+)?[;)]/i);
  const candidate = cleanModel(android?.[1]);
  if (candidate && !/^(Build|wv|Mobile|Tablet)$/i.test(candidate)) return candidate;

  return "";
}

export async function detectDevice(): Promise<DetectedDevice | null> {
  if (typeof navigator === "undefined") return null;

  const nav = navigator as NavigatorWithUAData;
  const ua = navigator.userAgent || "";
  const isApple = /iPhone|iPad|iPod/i.test(ua) || /iOS/i.test(nav.userAgentData?.platform || "");

  if (isApple) {
    return { model: /iPad/i.test(ua) ? "iPad" : "iPhone", platform: "IPHONE", source: "user-agent" };
  }

  const platform = /Android/i.test(ua) || /Android/i.test(nav.userAgentData?.platform || "") ? "ANDROID" : null;
  if (!platform) return null;

  try {
    const data = nav.userAgentData?.getHighEntropyValues
      ? await nav.userAgentData.getHighEntropyValues(["model", "platform"])
      : null;
    const model = cleanModel(data?.model) || modelFromUserAgent(ua);
    if (model) return { model, platform: "ANDROID", source: data?.model ? "client-hints" : "user-agent" };
  } catch {
    // Fall through to the standard user-agent parser.
  }

  const model = modelFromUserAgent(ua);
  return model ? { model, platform: "ANDROID", source: "user-agent" } : null;
}
