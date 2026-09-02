const KEY_STORAGE = "dragx.access_key";

export function getStoredAccessKey(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(KEY_STORAGE);
}

export function setStoredAccessKey(code: string) {
  window.localStorage.setItem(KEY_STORAGE, code.trim().toUpperCase());
}

export function clearStoredAccessKey() {
  window.localStorage.removeItem(KEY_STORAGE);
}

export const PLATFORM_ACTION: Record<string, string> = {
  WHATSAPP: "JOIN CHANNEL",
  TELEGRAM: "JOIN CHANNEL",
  YOUTUBE: "SUBSCRIBE",
  TIKTOK: "FOLLOW",
  INSTAGRAM: "FOLLOW",
  FACEBOOK: "FOLLOW",
  X: "FOLLOW",
  DISCORD: "JOIN SERVER",
  WEBSITE: "VISIT WEBSITE",
  OTHER: "OPEN LINK",
};
