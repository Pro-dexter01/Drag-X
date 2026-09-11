import type { SupabaseClient } from "@supabase/supabase-js";

import {
  EMPTY_PROFILE,
  type DataSource,
  type DeviceProfile,
} from "./engine";

export type Admin = { supabaseAdmin: SupabaseClient };

export async function getAdminClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as SupabaseClient;
}

/** Verifies (server-side) that the caller holds the ADMIN role. Throws otherwise. */
export async function assertAdmin(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden");
  return true;
}

export async function isAdmin(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  return data === true;
}

export async function logAudit(
  adminId: string,
  action: string,
  target?: string | null,
  metadata: Record<string, unknown> = {},
) {
  const db = await getAdminClient();
  await db.from("audit_logs").insert({ admin_id: adminId, action, target: target ?? null, metadata });
}

/** Simple database-backed sliding window rate limiter. */
export async function rateLimit(bucket: string, identifier: string, max: number, windowSec: number) {
  const db = await getAdminClient();
  const since = new Date(Date.now() - windowSec * 1000).toISOString();
  const { count } = await db
    .from("rate_limits")
    .select("id", { count: "exact", head: true })
    .eq("bucket", bucket)
    .eq("identifier", identifier)
    .gt("created_at", since);
  if ((count ?? 0) >= max) {
    throw new Error("Too many requests. Please wait a moment and try again.");
  }
  await db.from("rate_limits").insert({ bucket, identifier });
}

export function normalizeDeviceKey(raw: string) {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9+ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const BRANDS = [
  "samsung", "apple", "iphone", "xiaomi", "redmi", "poco", "oppo", "vivo", "realme", "infinix",
  "tecno", "itel", "huawei", "honor", "oneplus", "nokia", "motorola", "google", "pixel", "asus",
  "lenovo", "sony", "zte", "nothing",
];

export function splitBrandModel(key: string): { brand: string | null; model: string } {
  const parts = key.split(" ");
  const first = parts[0] ?? "";
  if (BRANDS.includes(first)) {
    return { brand: first.toUpperCase(), model: parts.slice(1).join(" ").toUpperCase() || first.toUpperCase() };
  }
  return { brand: null, model: key.toUpperCase() };
}

/* ------------------------------------------------------------------ */
/* Mobile device API                                                    */
/* ------------------------------------------------------------------ */

export const MOBILEAPI_DEFAULT_URL = "https://api.mobileapi.dev/devices/search/?name={device}";

export type MobileApiAuthMethod = "TOKEN_HEADER" | "BEARER_HEADER" | "QUERY_PARAM";

export const MOBILE_API_AUTH_METHODS: MobileApiAuthMethod[] = ["TOKEN_HEADER", "BEARER_HEADER", "QUERY_PARAM"];

export const MOBILE_API_AUTH_LABELS: Record<MobileApiAuthMethod, string> = {
  TOKEN_HEADER: "Authorization: Token <key>",
  BEARER_HEADER: "Authorization: Bearer <key>",
  QUERY_PARAM: "Query parameter ?key=<key>",
};

export type MobileApiConfig = {
  api_url: string | null;
  api_key: string | null;
  auth_header: string;
  auth_method: MobileApiAuthMethod;
  status: string;
};

export async function getMobileApiConfig(): Promise<MobileApiConfig> {
  const db = await getAdminClient();
  const { data } = await db
    .from("mobile_api_config")
    .select("api_url, api_key, auth_header, auth_method, status")
    .eq("id", true)
    .maybeSingle();
  const row = data as (Partial<MobileApiConfig> & Record<string, unknown>) | null;
  return {
    api_url: (row?.api_url as string | null) ?? MOBILEAPI_DEFAULT_URL,
    api_key: (row?.api_key as string | null) ?? null,
    auth_header: (row?.auth_header as string) || "Authorization",
    auth_method: (MOBILE_API_AUTH_METHODS.includes(row?.auth_method as MobileApiAuthMethod)
      ? row?.auth_method
      : "TOKEN_HEADER") as MobileApiAuthMethod,
    status: (row?.status as string) ?? "NOT_CONFIGURED",
  };
}

/** Builds the device-search URL. Supports {device} / {query} placeholders and falls back to ?name=. */
export function buildApiUrl(template: string, query: string) {
  const encoded = encodeURIComponent(query);
  if (template.includes("{device}")) return template.replace("{device}", encoded);
  if (template.includes("{query}")) return template.replace("{query}", encoded);
  const sep = template.includes("?") ? "&" : "?";
  return `${template}${sep}name=${encoded}`;
}

/** Strips any credential-looking query values so URLs are safe to display/log. */
export function redactUrl(url: string) {
  return url.replace(/([?&](?:key|api_key|apikey|token|access_token)=)[^&]*/gi, "$1***");
}

export function describeHttpStatus(status: number | null): string | null {
  if (status === null) return null;
  if (status === 400) return "INVALID REQUEST PARAMETERS";
  if (status === 401) return "INVALID OR MISSING API KEY";
  if (status === 403)
    return "API KEY AUTHENTICATED BUT DOES NOT HAVE PERMISSION FOR THIS ENDPOINT — check account status, plan permissions, key permissions, endpoint access, account activation and remaining API credits.";
  if (status === 404) return "ENDPOINT NOT FOUND";
  if (status === 429) return "RATE LIMIT EXCEEDED";
  if (status >= 500) return "PROVIDER SERVER ERROR";
  if (status >= 200 && status < 300) return null;
  return `UNEXPECTED HTTP ${status}`;
}

/** Maps MobileAPI.dev numeric error codes to actionable explanations. */
const MOBILEAPI_ERROR_CODES: Record<number, string> = {
  1106: "YOUR API KEY IS VALID, BUT YOUR MOBILEAPI.DEV PLAN DOES NOT INCLUDE THE DEVICE DATABASE ENDPOINT — activate/upgrade a plan that grants /devices/search access, then run the connection test again.",
};

/** Extracts a MobileAPI.dev error code from an error payload, if present. */
export function extractApiCode(body: unknown): number | null {
  if (!body || typeof body !== "object") return null;
  const o = body as Record<string, unknown>;
  const code = o["code"] ?? o["error_code"] ?? o["errorCode"];
  if (typeof code === "number" && Number.isFinite(code)) return code;
  if (typeof code === "string") {
    const n = parseInt(code, 10);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

/** Extracts a human message from a MobileAPI.dev error payload, never echoing the key. */
export function extractApiMessage(body: unknown, apiKey: string | null): string | null {
  let raw: string;
  if (typeof body === "string") raw = body;
  else if (body && typeof body === "object") {
    const o = body as Record<string, unknown>;
    const candidate = o["detail"] ?? o["message"] ?? o["error"] ?? o["errors"] ?? o["details"];
    raw = candidate === undefined ? JSON.stringify(body) : typeof candidate === "string" ? candidate : JSON.stringify(candidate);
  } else return null;
  raw = raw.slice(0, 800).trim();
  if (apiKey && apiKey.length > 3) raw = raw.split(apiKey).join("***");
  return raw || null;
}

export type MobileApiAttempt = {
  authMethod: MobileApiAuthMethod;
  authLabel: string;
  endpoint: string;
  ok: boolean;
  status: number | null;
  ms: number;
  diagnostic: string | null;
  apiMessage: string | null;
  body: unknown;
  error: string | null;
};

/** Single dedicated MobileAPI.dev request with an explicit auth method. */
export async function requestMobileApi(
  cfg: MobileApiConfig,
  query: string,
  authMethod: MobileApiAuthMethod,
): Promise<MobileApiAttempt> {
  const base = cfg.api_url || MOBILEAPI_DEFAULT_URL;
  let url = buildApiUrl(base, query);
  const headers: Record<string, string> = { accept: "application/json" };
  const key = cfg.api_key;

  if (key) {
    if (authMethod === "TOKEN_HEADER") headers["Authorization"] = `Token ${key}`;
    else if (authMethod === "BEARER_HEADER") headers["Authorization"] = `Bearer ${key}`;
    else url += `${url.includes("?") ? "&" : "?"}key=${encodeURIComponent(key)}`;
  }

  const endpoint = redactUrl(url);
  const started = Date.now();
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
    const ms = Date.now() - started;
    const text = await res.text();
    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {
      /* keep raw text */
    }
    const apiMessage = extractApiMessage(body, key);
    const apiCode = extractApiCode(body);
    // A known provider error code gives a more actionable message than the HTTP status.
    const diagnostic =
      !res.ok && apiCode !== null && MOBILEAPI_ERROR_CODES[apiCode]
        ? MOBILEAPI_ERROR_CODES[apiCode]!
        : describeHttpStatus(res.status);
    return {
      authMethod,
      authLabel: MOBILE_API_AUTH_LABELS[authMethod],
      endpoint,
      ok: res.ok,
      status: res.status,
      ms,
      diagnostic,
      apiMessage,
      body: res.ok ? body : typeof body === "string" ? body.slice(0, 1200) : body,
      error: res.ok ? null : `HTTP ${res.status}${diagnostic ? ` — ${diagnostic}` : ""}`,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Device API request failed";
    return {
      authMethod,
      authLabel: MOBILE_API_AUTH_LABELS[authMethod],
      endpoint,
      ok: false,
      status: null,
      ms: Date.now() - started,
      diagnostic: "NETWORK OR TIMEOUT ERROR",
      apiMessage: null,
      body: null,
      error: message,
    };
  }
}

/** Runs all three documented MobileAPI.dev authentication methods and reports each result. */
export async function diagnoseMobileApi(query: string): Promise<{
  configured: boolean;
  keySet: boolean;
  endpointTemplate: string;
  configuredMethod: MobileApiAuthMethod;
  attempts: MobileApiAttempt[];
  success: MobileApiAttempt | null;
}> {
  const cfg = await getMobileApiConfig();
  const attempts: MobileApiAttempt[] = [];
  const ordered = [cfg.auth_method, ...MOBILE_API_AUTH_METHODS.filter((m) => m !== cfg.auth_method)];
  for (const method of ordered) {
    const attempt = await requestMobileApi(cfg, query, method);
    attempts.push(attempt);
    if (attempt.ok) break;
  }
  return {
    configured: Boolean(cfg.api_url),
    keySet: Boolean(cfg.api_key),
    endpointTemplate: redactUrl(cfg.api_url || MOBILEAPI_DEFAULT_URL),
    configuredMethod: cfg.auth_method,
    attempts,
    success: attempts.find((a) => a.ok) ?? null,
  };
}

/** Performs the real device lookup using the admin-selected authentication method. */
export async function callMobileApi(query: string): Promise<{
  ok: boolean;
  status: number | null;
  ms: number;
  body: unknown;
  error: string | null;
}> {
  const cfg = await getMobileApiConfig();
  if (!cfg.api_url) {
    return { ok: false, status: null, ms: 0, body: null, error: "Device API is not configured." };
  }
  const attempt = await requestMobileApi(cfg, query, cfg.auth_method);
  return {
    ok: attempt.ok,
    status: attempt.status,
    ms: attempt.ms,
    body: attempt.body,
    error: attempt.ok ? null : `${attempt.error}${attempt.apiMessage ? ` — ${attempt.apiMessage}` : ""}`,
  };
}

/* ------------------------------------------------------------------ */
/* Normalization layer                                                  */
/* ------------------------------------------------------------------ */

function deepFind(obj: unknown, matcher: (key: string) => boolean, depth = 0): unknown {
  if (depth > 6 || obj == null || typeof obj !== "object") return undefined;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const found = deepFind(item, matcher, depth + 1);
      if (found !== undefined) return found;
    }
    return undefined;
  }
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (matcher(k.toLowerCase()) && (typeof v === "string" || typeof v === "number")) return v;
  }
  for (const v of Object.values(obj as Record<string, unknown>)) {
    const found = deepFind(v, matcher, depth + 1);
    if (found !== undefined) return found;
  }
  return undefined;
}

const num = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const m = v.match(/(\d+(\.\d+)?)/);
    if (m) return parseFloat(m[1]!);
  }
  return null;
};
const str = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : null;

/** Maps an arbitrary device-API payload onto the internal DeviceProfile shape. */
export function normalizeApiPayload(payload: unknown, fallbackKey: string): DeviceProfile {
  const selected = selectBestDevicePayload(payload, fallbackKey);
  const { brand, model } = splitBrandModel(fallbackKey);
  const ramRaw = deepFind(selected, (k) => k.includes("ram") || k === "memory" || k.includes("internal_memory"));
  let ram = num(ramRaw);
  if (ram !== null && ram > 64) ram = Math.round(ram / 1024); // MB -> GB
  const refresh = num(deepFind(selected, (k) => k.includes("refresh")));
  const touch = num(deepFind(selected, (k) => k.includes("touch_sampling") || k.includes("sampling")));
  const year = num(deepFind(selected, (k) => k.includes("release") || k === "year" || k.includes("announced")));
  return {
    brand: str(deepFind(selected, (k) => k === "brand" || k === "manufacturer")) ?? brand,
    model: str(deepFind(selected, (k) => k === "model" || k === "device_name" || k === "name")) ?? model,
    ram_gb: ram,
    chipset: str(deepFind(selected, (k) => k.includes("chipset") || k.includes("soc") || k.includes("platform"))),
    cpu: str(deepFind(selected, (k) => k === "cpu" || k.includes("processor"))),
    gpu: str(deepFind(selected, (k) => k === "gpu" || k.includes("graphics"))),
    resolution: str(deepFind(selected, (k) => k.includes("resolution"))),
    refresh_hz: refresh !== null && refresh >= 30 && refresh <= 240 ? Math.round(refresh) : null,
    os: str(deepFind(selected, (k) => k === "os" || k.includes("operating"))),
    touch_sampling_hz: touch !== null && touch >= 60 && touch <= 1000 ? Math.round(touch) : null,
    year: year !== null && year > 2000 && year < 2100 ? Math.round(year) : null,
  };
}

function collectDeviceCandidates(value: unknown, depth = 0): Record<string, unknown>[] {
  if (depth > 5 || value === null || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap((item) => collectDeviceCandidates(item, depth + 1));
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).map((key) => key.toLowerCase());
  const looksLikeDevice = keys.some((key) =>
    ["name", "model", "device_name", "brand", "manufacturer", "chipset", "cpu", "gpu"].includes(key),
  );
  return [
    ...(looksLikeDevice ? [record] : []),
    ...Object.values(record).flatMap((item) => collectDeviceCandidates(item, depth + 1)),
  ];
}

/** Selects one coherent record from search responses that contain many devices. */
export function selectBestDevicePayload(payload: unknown, query: string): unknown {
  const candidates = collectDeviceCandidates(payload);
  if (candidates.length === 0) return payload;
  const terms = normalizeDeviceKey(query).split(" ").filter(Boolean);
  const score = (candidate: Record<string, unknown>) => {
    const identity = normalizeDeviceKey(
      [candidate["brand"], candidate["manufacturer"], candidate["model"], candidate["device_name"], candidate["name"]]
        .filter((value) => typeof value === "string" || typeof value === "number")
        .join(" "),
    );
    return terms.reduce((total, term) => total + (identity.split(" ").includes(term) ? 3 : identity.includes(term) ? 1 : 0), 0);
  };
  return candidates.reduce((best, candidate) => (score(candidate) > score(best) ? candidate : best));
}

export function normalizeStoredSpecs(specs: Record<string, unknown>, fallbackKey: string): DeviceProfile {
  const merged = normalizeApiPayload(specs, fallbackKey);
  return { ...EMPTY_PROFILE, ...merged };
}

/* ------------------------------------------------------------------ */
/* Device resolution: cache -> uploaded/verified -> API -> estimate     */
/* ------------------------------------------------------------------ */

const CACHE_FRESH_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export async function resolveDevice(rawQuery: string): Promise<{
  key: string;
  profile: DeviceProfile;
  source: DataSource;
  deviceId: string | null;
  apiError: string | null;
  fromCache: boolean;
}> {
  const db = await getAdminClient();
  const key = normalizeDeviceKey(rawQuery);
  const { brand, model } = splitBrandModel(key);

  const { data: stored } = await db
    .from("devices")
    .select("id, normalized_key, brand, model, specs, source, fetched_at")
    .eq("normalized_key", key)
    .maybeSingle();

  // Uploaded / verified data always wins; API results are used while fresh.
  if (stored) {
    const fresh = Date.now() - new Date(stored.fetched_at as string).getTime() < CACHE_FRESH_MS;
    const source = stored.source as DataSource;
    if (source === "UPLOAD" || source === "VERIFIED" || (source === "API" && fresh)) {
      return {
        key,
        profile: normalizeStoredSpecs((stored.specs ?? {}) as Record<string, unknown>, key),
        source,
        deviceId: stored.id as string,
        apiError: null,
        fromCache: true,
      };
    }
  }

  const cfg = await getMobileApiConfig();
  if (cfg.api_url) {
    const res = await callMobileApi(rawQuery);
    await db.from("device_lookups").insert({
      normalized_key: key,
      success: res.ok,
      source: "API",
      error: res.error,
      response_ms: res.ms,
    });
    await db
      .from("mobile_api_config")
      .update(
        res.ok
          ? { status: "CONNECTED", last_success_at: new Date().toISOString(), last_response_ms: res.ms, last_error: null }
          : { status: "ERROR", last_error: res.error, last_error_at: new Date().toISOString(), last_response_ms: res.ms },
      )
      .eq("id", true);

    if (res.ok && res.body) {
      const profile = normalizeApiPayload(res.body, key);
      const hasSignal = profile.chipset || profile.ram_gb || profile.refresh_hz || profile.cpu;
      if (hasSignal) {
        const { data: up } = await db
          .from("devices")
          .upsert(
            {
              normalized_key: key,
              brand: profile.brand,
              model: profile.model,
              specs: profile as unknown as Record<string, unknown>,
              source: "API",
              fetched_at: new Date().toISOString(),
            },
            { onConflict: "normalized_key" },
          )
          .select("id")
          .maybeSingle();
        return { key, profile, source: "API", deviceId: (up?.id as string) ?? null, apiError: null, fromCache: false };
      }
    }
    // Stale cached API data is better than nothing, but is reported as cached.
    if (stored) {
      return {
        key,
        profile: normalizeStoredSpecs((stored.specs ?? {}) as Record<string, unknown>, key),
        source: stored.source as DataSource,
        deviceId: stored.id as string,
        apiError: res.error,
        fromCache: true,
      };
    }
    return {
      key,
      profile: { ...EMPTY_PROFILE, brand, model },
      source: "ESTIMATED",
      deviceId: null,
      apiError: res.error ?? "Device not found in the configured device API",
      fromCache: false,
    };
  }

  await db.from("device_lookups").insert({
    normalized_key: key,
    success: false,
    source: "ESTIMATED",
    error: "Mobile device API not configured",
  });

  return {
    key,
    profile: { ...EMPTY_PROFILE, brand, model },
    source: "ESTIMATED",
    deviceId: null,
    apiError: "Mobile device API is not configured — calibration is estimated.",
    fromCache: false,
  };
}

/* ------------------------------------------------------------------ */
/* Entitlement                                                          */
/* ------------------------------------------------------------------ */

export const PLAN_DURATION_MS: Record<string, number> = {
  DAILY: 24 * 60 * 60 * 1000,
  WEEKLY: 7 * 24 * 60 * 60 * 1000,
  MONTHLY: 30 * 24 * 60 * 60 * 1000,
};

export async function activeEntitlement(userId: string) {
  const db = await getAdminClient();
  const { data } = await db
    .from("entitlements")
    .select("id, plan, activated_at, expires_at, status")
    .eq("user_id", userId)
    .eq("status", "ACTIVE")
    .gt("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ?? null;
}

/* ------------------------------------------------------------------ */
/* Access keys (subscription without user accounts)                     */
/* ------------------------------------------------------------------ */

export type AccessKeyRow = {
  id: string;
  code: string;
  plan: string;
  duration_hours: number;
  status: string;
  max_uses: number;
  uses: number;
  activated_at: string | null;
  expires_at: string | null;
};

export type AccessState =
  | { ok: true; key: AccessKeyRow; expiresAt: string; plan: string }
  | { ok: false; reason: "NOT_FOUND" | "CANCELLED" | "EXPIRED" | "USED_UP" };

/** Server-side validation: the key must exist, be active, and not be expired. */
export async function validateAccessKey(code: string, activate: boolean): Promise<AccessState> {
  const db = await getAdminClient();
  const normalized = code.trim().toUpperCase();
  const { data } = await db
    .from("access_keys")
    .select("id, code, plan, duration_hours, status, max_uses, uses, activated_at, expires_at")
    .eq("code", normalized)
    .maybeSingle();
  const key = data as AccessKeyRow | null;
  if (!key) return { ok: false, reason: "NOT_FOUND" };
  if (key.status !== "ACTIVE") return { ok: false, reason: "CANCELLED" };

  const now = new Date();

  if (!key.activated_at) {
    if (!activate) return { ok: false, reason: "NOT_FOUND" };
    if (key.uses >= key.max_uses) return { ok: false, reason: "USED_UP" };
    const expires = new Date(now.getTime() + key.duration_hours * 3600 * 1000);
    await db
      .from("access_keys")
      .update({
        activated_at: now.toISOString(),
        expires_at: expires.toISOString(),
        uses: key.uses + 1,
        updated_at: now.toISOString(),
      })
      .eq("id", key.id);
    return { ok: true, key, expiresAt: expires.toISOString(), plan: key.plan };
  }

  const expiresAt = key.expires_at ? new Date(key.expires_at) : null;
  // Subscription lock: expiry is always evaluated against current server time.
  if (!expiresAt || expiresAt.getTime() <= now.getTime()) {
    if (key.status === "ACTIVE") {
      await db.from("access_keys").update({ status: "EXPIRED", updated_at: now.toISOString() }).eq("id", key.id);
    }
    return { ok: false, reason: "EXPIRED" };
  }
  return { ok: true, key, expiresAt: expiresAt.toISOString(), plan: key.plan };
}

export function accessKeyMessage(reason: "NOT_FOUND" | "CANCELLED" | "EXPIRED" | "USED_UP") {
  switch (reason) {
    case "NOT_FOUND":
      return "This access key was not found. Check it and try again.";
    case "CANCELLED":
      return "This access key has been cancelled.";
    case "USED_UP":
      return "This access key has already been used the maximum number of times.";
    case "EXPIRED":
      return "This access key has expired. Purchase a new plan to unlock premium again.";
  }
}

export function generateKeyCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const block = () =>
    Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `DX-${block()}-${block()}-${block()}`;
}
