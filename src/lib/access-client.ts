const KEY_STORAGE = "dragx.access_key";
const SESSION_STORAGE = "dragx.access_session";

export function getStoredAccessKey(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(KEY_STORAGE);
}

export function getStoredAccessSession(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SESSION_STORAGE);
}

export function setStoredAccessKey(code: string, sessionToken?: string) {
  window.localStorage.setItem(KEY_STORAGE, code.trim().toUpperCase());
  if (sessionToken) window.localStorage.setItem(SESSION_STORAGE, sessionToken);
}

export function clearStoredAccessKey() {
  window.localStorage.removeItem(KEY_STORAGE);
  window.localStorage.removeItem(SESSION_STORAGE);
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
