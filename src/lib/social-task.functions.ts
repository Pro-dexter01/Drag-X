import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const sessionSchema = z.string().uuid();
const submitSchema = z.object({
  sessionToken: sessionSchema,
  platform: z.enum(["WHATSAPP", "TIKTOK"]),
  filename: z.string().trim().min(1).max(160),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  base64: z.string().min(1).max(7_000_000),
});
const reviewSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(["VERIFY", "REJECT"]),
  reason: z.string().trim().max(500).default(""),
});

function normalize(value: string) {
  return value.toLowerCase().replace(/https?:\/\//g, "").replace(/[^a-z0-9@]+/g, " ").trim();
}

async function recognizeEvidence(apiKey: string, base64: string) {
  const response = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ requests: [{ image: { content: base64 }, features: [{ type: "TEXT_DETECTION", maxResults: 1 }] }] }),
  });
  if (!response.ok) throw new Error("Screenshot recognition service is unavailable.");
  const payload = await response.json() as { responses?: Array<{ fullTextAnnotation?: { text?: string }; error?: { message?: string } }> };
  const result = payload.responses?.[0];
  if (result?.error) throw new Error(result.error.message || "Screenshot recognition failed.");
  return result?.fullTextAnnotation?.text ?? "";
}

function assessEvidence(platform: "WHATSAPP" | "TIKTOK", text: string, label: string | null, url: string) {
  const content = normalize(text);
  const normalizedLabel = label ? normalize(label) : "";
  const stopWords = new Set(["channel", "official", "account", "whatsapp", "tiktok", "follow", "following", "drag", "x", "com", "www"]);
  const labelTokens = normalizedLabel.split(" ").filter((part) => part.length >= 3 && !stopWords.has(part));
  let handle = "";
  let pathIdentity = "";
  try {
    const parsed = new URL(url);
    handle = parsed.pathname.match(/@([A-Za-z0-9_.-]{3,})/)?.[1]?.toLowerCase() ?? "";
    const segments = parsed.pathname.split("/").filter(Boolean).filter((part) => !["channel", "join", "invite", "user", "c"].includes(part.toLowerCase()));
    if (platform === "WHATSAPP" && segments.length && segments[0].length >= 8) pathIdentity = "";
    else pathIdentity = segments[0]?.replace(/^@/, "").toLowerCase() ?? "";
  } catch {}
  const candidates = [handle, pathIdentity, ...labelTokens].filter((part) => part.length >= 3 && !stopWords.has(part));
  const identity = candidates.some((candidate) => content.includes(normalize(candidate))) ||
    (normalizedLabel.length >= 5 && content.includes(normalizedLabel));
  const following = platform === "TIKTOK"
    ? /\bfollowing\b/.test(content) && !/\bnot following\b/.test(content)
    : /\b(following|joined|you joined|following channel)\b/.test(content);
  const followButton = /\bfollow\b/.test(content) && !/\bfollowing\b/.test(content);
  if (identity && following && !followButton) return { status: "VERIFIED" as const, confidence: 0.92, reason: "OCR found the configured account/channel identity and a visible followed/joined state." };
  if (identity && followButton) return { status: "REJECTED" as const, confidence: 0.82, reason: "The screenshot appears to show a Follow button rather than a Following state." };
  if (!identity) return { status: "NEEDS_REVIEW" as const, confidence: 0.25, reason: "The configured account/channel identity could not be confidently matched in the screenshot." };
  return { status: "NEEDS_REVIEW" as const, confidence: 0.5, reason: "The screenshot identity was detected, but the follow/join state was ambiguous." };
}

export const submitSocialTaskEvidence = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => submitSchema.parse(input))
  .handler(async ({ data }) => {
    const { getAdminClient, rateLimit } = await import("@/lib/dragx.server");
    await rateLimit("social-evidence", data.sessionToken, 8, 3600);
    const bytes = Buffer.from(data.base64.replace(/^data:image\/[^;]+;base64,/, ""), "base64");
    if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new Error("Screenshots must be 5 MB or smaller.");
    const signatures: Record<string, number[]> = {
      "image/jpeg": [0xff, 0xd8, 0xff],
      "image/png": [0x89, 0x50, 0x4e, 0x47],
      "image/webp": [0x52, 0x49, 0x46, 0x46],
    };
    if (!signatures[data.mimeType].every((value, index) => bytes[index] === value)) throw new Error("The selected file does not match its image type.");
    const db = await getAdminClient();
    const { data: target, error: targetError } = await db.from("social_links").select("label,url,platform").eq("active", true).eq("platform", data.platform).order("sort_order", { ascending: true }).limit(1).maybeSingle();
    if (targetError || !target) throw new Error(`The ${data.platform} destination is not configured by the DRAG X administrator.`);
    const ext = data.mimeType === "image/jpeg" ? "jpg" : data.mimeType === "image/png" ? "png" : "webp";
    const path = `${data.sessionToken}/${data.platform.toLowerCase()}-${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await db.storage.from("social-task-evidence").upload(path, bytes, { contentType: data.mimeType, upsert: false });
    if (uploadError) throw new Error("Screenshot upload failed. Please try again.");
    let status: "VERIFIED" | "REJECTED" | "NEEDS_REVIEW" = "NEEDS_REVIEW";
    let confidence = 0;
    let reason = "Automated screenshot recognition is not configured. Your evidence has been queued for manual review.";
    let ocrText = "";
    const visionKey = process.env.GOOGLE_CLOUD_VISION_API_KEY;
    if (visionKey) {
      try {
        ocrText = await recognizeEvidence(visionKey, data.base64.replace(/^data:image\/[^;]+;base64,/, ""));
        const assessment = assessEvidence(data.platform, ocrText, target.label, target.url);
        status = assessment.status;
        confidence = assessment.confidence;
        reason = assessment.reason;
      } catch {
        reason = "Automated recognition could not complete. Your screenshot has been queued for manual review.";
      }
    }
    const { error: saveError } = await (db.from("social_task_submissions") as any).upsert({
      session_token: data.sessionToken, platform: data.platform, screenshot_path: path,
      status, ocr_text: ocrText || null, confidence, verification_reason: reason,
      submitted_at: new Date().toISOString(), reviewed_at: null, reviewed_by: null, updated_at: new Date().toISOString(),
    }, { onConflict: "session_token,platform" });
    if (saveError) throw new Error("The screenshot was uploaded but its verification record could not be saved.");
    let rewardCode: string | null = null;
    if (status === "VERIFIED") {
      const { data: reward } = await db.rpc("issue_social_bypass_key", { p_session_token: data.sessionToken });
      rewardCode = typeof reward === "string" ? reward : null;
    }
    return { ok: true as const, status, confidence, reason, rewardCode };
  });

export const getSocialTaskStatus = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ({ sessionToken: sessionSchema.parse((input as { sessionToken?: string })?.sessionToken) }))
  .handler(async ({ data }) => {
    const { getAdminClient } = await import("@/lib/dragx.server");
    const db = await getAdminClient();
    const { data: rows } = await (db.from("social_task_submissions") as any)
      .select("platform,status,confidence,verification_reason,submitted_at,reward_code")
      .eq("session_token", data.sessionToken);
    const list = (rows ?? []) as Array<{ platform: string; status: string; confidence: number; verification_reason: string; submitted_at: string; reward_code: string | null }>;
    const verified = list.filter((row) => row.status === "VERIFIED").length;
    let rewardCode = list.find((row) => row.reward_code)?.reward_code ?? null;
    if (verified === 2 && !rewardCode) {
      const { data: reward } = await db.rpc("issue_social_bypass_key", { p_session_token: data.sessionToken });
      rewardCode = typeof reward === "string" ? reward : null;
    }
    return { tasks: list.map(({ reward_code, ...row }) => row), rewardCode, complete: verified === 2 && Boolean(rewardCode) };
  });

export const adminSocialTaskSubmissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("@/lib/dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data, error } = await (db.from("social_task_submissions") as any).select("*").order("submitted_at", { ascending: false }).limit(200);
    if (error) throw new Error("Could not load social-task submissions.");
    return Promise.all((data ?? []).map(async (row: any) => {
      const { data: signed } = await db.storage.from("social-task-evidence").createSignedUrl(row.screenshot_path, 300);
      return { ...row, screenshotUrl: signed?.signedUrl ?? null };
    }));
  });

export const adminReviewSocialTaskSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => reviewSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("@/lib/dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const status = data.action === "VERIFY" ? "VERIFIED" : "REJECTED";
    const { data: row, error } = await (db.from("social_task_submissions") as any).update({
      status, verification_reason: data.reason || (status === "VERIFIED" ? "Approved by an administrator." : "Rejected by an administrator."),
      reviewed_at: new Date().toISOString(), reviewed_by: context.userId, updated_at: new Date().toISOString(),
    }).eq("id", data.id).select("session_token,platform").single();
    if (error || !row) throw new Error("Could not update this submission.");
    await logAudit(context.userId, "SOCIAL_TASK_REVIEWED", row.session_token, { platform: row.platform, status });
    if (status === "VERIFIED") {
      const { data: reward } = await db.rpc("issue_social_bypass_key", { p_session_token: row.session_token });
      return { ok: true, rewardCode: typeof reward === "string" ? reward : null };
    }
    return { ok: true, rewardCode: null };
  });
