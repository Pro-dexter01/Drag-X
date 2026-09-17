const KEY_STORAGE = "dragx.access_key";
const SESSION_STORAGE = "dragx.access_session";
const DEVICE_STORAGE = "dragx.device_token";

export function getStoredAccessKey(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(KEY_STORAGE);
}

export function getStoredAccessSession(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(SESSION_STORAGE);
}

export function getOrCreateDeviceToken(): string {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem(DEVICE_STORAGE);
  if (existing && existing.length >= 16) return existing;
  const token = crypto.randomUUID() + crypto.randomUUID();
  window.localStorage.setItem(DEVICE_STORAGE, token);
  return token;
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
