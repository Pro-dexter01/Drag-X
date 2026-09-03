import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const BUCKET = "dragx-audio";
const SIGNED_TTL = 60 * 60 * 24 * 7; // 7 days

type MusicRow = {
  id: string;
  file_name: string;
  file_url: string;
  storage_path: string | null;
  file_type: string;
  is_active: boolean;
  volume: number;
  uploaded_at: string;
};

async function withSignedUrl(db: any, row: MusicRow | null) {
  if (!row) return null;
  if (!row.storage_path) return row;
  const { data } = await db.storage.from(BUCKET).createSignedUrl(row.storage_path, SIGNED_TTL);
  return { ...row, file_url: data?.signedUrl ?? row.file_url };
}

/** Public: the currently active background music track (signed, time-limited URL). */
export const getActiveMusic = createServerFn({ method: "GET" }).handler(async () => {
  const { getAdminClient } = await import("./dragx.server");
  const db = await getAdminClient();
  const { data } = await db
    .from("background_music")
    .select("id, file_name, file_url, storage_path, file_type, is_active, volume, uploaded_at")
    .eq("is_active", true)
    .maybeSingle();
  const row = await withSignedUrl(db, data as MusicRow | null);
  if (!row) return null;
  return {
    id: row.id,
    file_name: row.file_name,
    url: row.file_url,
    volume: Math.min(1, Math.max(0, Number(row.volume) || 0.28)),
  };
});

export const adminMusicList = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { assertAdmin, getAdminClient } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();
    const { data } = await db
      .from("background_music")
      .select("id, file_name, file_url, storage_path, file_type, is_active, volume, uploaded_at")
      .order("uploaded_at", { ascending: false });
    const rows = await Promise.all(((data ?? []) as MusicRow[]).map((r) => withSignedUrl(db, r)));
    return rows.filter(Boolean) as MusicRow[];
  });

export const adminUploadMusic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { filename?: string; contentType?: string; base64?: string; volume?: number };
    if (!i?.filename || !i?.base64) throw new Error("A file is required.");
    if (!/\.(mp3|wav|ogg|m4a)$/i.test(i.filename)) throw new Error("Supported formats: MP3, WAV, OGG, M4A.");
    return {
      filename: i.filename,
      contentType: i.contentType || "audio/mpeg",
      base64: i.base64,
      volume: typeof i.volume === "number" ? Math.min(1, Math.max(0, i.volume)) : 0.28,
    };
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();

    const binary = Buffer.from(data.base64, "base64");
    if (binary.byteLength > 25_000_000) throw new Error("Audio file is larger than 25 MB.");
    const safe = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${Date.now()}-${safe}`;

    const { error: upErr } = await db.storage
      .from(BUCKET)
      .upload(path, binary, { contentType: data.contentType, upsert: false });
    if (upErr) throw new Error("Upload failed. Please try again.");

    // Only one active track at a time.
    await db.from("background_music").update({ is_active: false }).eq("is_active", true);
    const { data: pub } = db.storage.from(BUCKET).getPublicUrl(path);
    const { error } = await db.from("background_music").insert({
      file_name: data.filename,
      file_url: pub?.publicUrl ?? path,
      storage_path: path,
      file_type: data.contentType,
      is_active: true,
      volume: data.volume,
    });
    if (error) throw new Error("Could not save the audio record.");
    await logAudit(context.userId, "BACKGROUND_MUSIC_UPLOADED", null, { filename: data.filename });
    return { ok: true };
  });

export const adminUpdateMusic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { id: string; action: "ACTIVATE" | "DEACTIVATE" | "DELETE" | "VOLUME"; volume?: number };
    if (!i?.id || !i?.action) throw new Error("id and action are required.");
    return i;
  })
  .handler(async ({ data, context }) => {
    const { assertAdmin, getAdminClient, logAudit } = await import("./dragx.server");
    await assertAdmin(context.supabase, context.userId);
    const db = await getAdminClient();

    if (data.action === "ACTIVATE") {
      await db.from("background_music").update({ is_active: false }).eq("is_active", true);
      await db.from("background_music").update({ is_active: true }).eq("id", data.id);
    } else if (data.action === "DEACTIVATE") {
      await db.from("background_music").update({ is_active: false }).eq("id", data.id);
    } else if (data.action === "VOLUME") {
      await db
        .from("background_music")
        .update({ volume: Math.min(1, Math.max(0, Number(data.volume) || 0.28)) })
        .eq("id", data.id);
    } else {
      const { data: row } = await db.from("background_music").select("storage_path").eq("id", data.id).maybeSingle();
      if (row?.storage_path) await db.storage.from(BUCKET).remove([row.storage_path]);
      await db.from("background_music").delete().eq("id", data.id);
    }
    await logAudit(context.userId, `BACKGROUND_MUSIC_${data.action}`, data.id, {});
    return { ok: true };
  });
