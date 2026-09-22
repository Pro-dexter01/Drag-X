import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const categories = ["FREE FIRE", "TUTORIALS", "HIGHLIGHTS", "MONTAGES", "GUIDES"] as const;
const text = (v: unknown, max = 500) => { const s = String(v ?? "").trim(); if (s.length > max) throw new Error("Text field is too long."); return s; };

function videoInput(input: unknown) {
  const d = (input ?? {}) as Record<string, unknown>;
  const title = text(d.title, 140), video_url = text(d.video_url, 1000), game = text(d.game, 60) || "Free Fire";
  const category = text(d.category, 30).toUpperCase();
  if (!title || !video_url) throw new Error("Title and video URL are required.");
  if (!(categories as readonly string[]).includes(category)) throw new Error("Choose a valid gaming video category.");
  if (!/^https?:\/\//i.test(video_url)) throw new Error("Video URL must start with http:// or https://.");
  const rawDuration = d.duration_seconds == null || d.duration_seconds === "" ? null : Number(d.duration_seconds);
  return {
    id: typeof d.id === "string" && d.id ? d.id : null,
    title, video_url, thumbnail_url: text(d.thumbnail_url, 1000) || null, game, category,
    creator: text(d.creator, 100), description: text(d.description, 1200),
    duration_seconds: rawDuration != null && Number.isFinite(rawDuration) ? Math.max(0, Math.floor(rawDuration)) : null,
    featured: Boolean(d.featured), published: Boolean(d.published),
    sort_order: Number.isFinite(Number(d.sort_order)) ? Math.floor(Number(d.sort_order)) : 0,
  };
}

export const adminGetGamingVideoSettings = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { assertAdmin, getAdminClient } = await import("./dragx.server");
  await assertAdmin(context.supabase, context.userId); const db = await getAdminClient();
  const { data } = await db.from("app_settings").select("gaming_video_lab_enabled, gaming_video_hub_enabled, gaming_video_editor_enabled, gaming_quality_enhancer_enabled, gaming_fps_interpolation_enabled, gaming_quality_shield_enabled").eq("id", true).single();
  return data ?? { gaming_video_lab_enabled:false, gaming_video_hub_enabled:true, gaming_video_editor_enabled:true, gaming_quality_enhancer_enabled:true, gaming_fps_interpolation_enabled:true, gaming_quality_shield_enabled:true };
});

export const adminSaveGamingVideoSettings = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ data, context }) => {
  const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
  await assertAdmin(context.supabase, context.userId); const db = await getAdminClient(); const d = (data ?? {}) as Record<string, unknown>;
  const patch = {
    gaming_video_lab_enabled: Boolean(d.gaming_video_lab_enabled), gaming_video_hub_enabled: Boolean(d.gaming_video_hub_enabled),
    gaming_video_editor_enabled: Boolean(d.gaming_video_editor_enabled), gaming_quality_enhancer_enabled: Boolean(d.gaming_quality_enhancer_enabled),
    gaming_fps_interpolation_enabled: Boolean(d.gaming_fps_interpolation_enabled), gaming_quality_shield_enabled: Boolean(d.gaming_quality_shield_enabled),
    updated_at: new Date().toISOString(),
  };
  const { error } = await db.from("app_settings").update(patch).eq("id", true); if (error) throw new Error("Could not save Gaming Video Lab settings.");
  await logAudit(context.userId, "GAMING_VIDEO_SETTINGS_UPDATED", "app_settings", patch); return { ok:true };
});

export const adminListGamingVideos = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { assertAdmin, getAdminClient } = await import("./dragx.server"); await assertAdmin(context.supabase, context.userId); const db = await getAdminClient();
  const { data, error } = await db.from("gaming_videos").select("*").order("featured", { ascending:false }).order("sort_order", { ascending:true }).order("created_at", { ascending:false });
  if (error) throw new Error("Could not load gaming videos."); return data ?? [];
});

export const adminSaveGamingVideo = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ data, context }) => {
  const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server"); await assertAdmin(context.supabase, context.userId); const db = await getAdminClient(); const item = videoInput(data);
  const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,90) || crypto.randomUUID();
  const payload = { title:item.title, slug, video_url:item.video_url, thumbnail_url:item.thumbnail_url, game:item.game, category:item.category, creator:item.creator, description:item.description, duration_seconds:item.duration_seconds, featured:item.featured, published:item.published, sort_order:item.sort_order, updated_at:new Date().toISOString() };
  if (item.id) { const { error } = await db.from("gaming_videos").update(payload).eq("id", item.id); if(error) throw new Error("Could not update gaming video."); await logAudit(context.userId,"GAMING_VIDEO_UPDATED",item.id,{title:item.title}); }
  else { const { data: row, error } = await db.from("gaming_videos").insert(payload).select("id").single(); if(error) throw new Error("Could not create gaming video."); await logAudit(context.userId,"GAMING_VIDEO_CREATED",row.id,{title:item.title}); }
  return {ok:true};
});

export const adminDeleteGamingVideo = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ data, context }) => {
  const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server"); await assertAdmin(context.supabase, context.userId); const db = await getAdminClient(); const id = String(((data ?? {}) as unknown as {id?:unknown}).id ?? "");
  if(!id) throw new Error("Video id is required."); const { error } = await db.from("gaming_videos").delete().eq("id",id); if(error) throw new Error("Could not delete gaming video.");
  await logAudit(context.userId,"GAMING_VIDEO_DELETED",id,{}); return {ok:true};
});
