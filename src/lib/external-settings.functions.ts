import { createServerFn } from "@tanstack/react-start";
import { accessKeyCodeSchema, externalSettingsUpdateSchema, externalSettingsUploadSchema } from "./schemas";

export const adminExternalSettingsList = createServerFn({ method: "GET" }).middleware([]).handler(async ({}) => {
  const { getAdminClient, assertAdmin } = await import("./dragx.server");
  const { getRequest } = await import("@tanstack/react-start/server");
  const request = getRequest();
  const auth = request?.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) throw new Error("Unauthorized");
  const { supabase } = await import("@/integrations/supabase/auth-middleware");
  void supabase;
  // The admin UI uses the existing protected server functions below; this handler is intentionally not used.
  return [];
});

export const publicRecommendedSettings = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ({
    key: accessKeyCodeSchema.parse((input as { key: string })?.key),
    device: String((input as { device?: string })?.device ?? "").trim().slice(0, 120),
    platform: String((input as { platform?: string })?.platform ?? "ANY"),
  }))
  .handler(async ({ data }) => {
    const { getAdminClient, validateAccessKey } = await import("./dragx.server");
    const state = await validateAccessKey(data.key, false);
    if (!state.ok) throw new Error("Access expired. Please unlock DRAG X again.");
    const db = await getAdminClient();
    const { data: rows, error } = await db
      .from("external_settings_files")
      .select("id,name,description,original_filename,mime_type,size_bytes,version,recommended,compatibility,download_count,created_at")
      .eq("enabled", true)
      .eq("recommended", true)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw new Error("Could not load recommended settings.");
    const normalized = data.device.toLowerCase();
    const result = (rows ?? []).filter((row) => {
      const c = (row.compatibility ?? {}) as { devices?: string[]; os?: string };
      const osOk = !c.os || c.os === "ANY" || c.os === data.platform;
      const devices = Array.isArray(c.devices) ? c.devices : [];
      const deviceOk = devices.length === 0 || devices.some((d) => normalized.includes(String(d).toLowerCase()) || String(d).toLowerCase().includes(normalized));
      return osOk && deviceOk;
    });
    return { files: result, expiresAt: state.expiresAt };
  });

export const downloadExternalSettings = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ({
    key: accessKeyCodeSchema.parse((input as { key: string })?.key),
    fileId: String((input as { fileId?: string })?.fileId ?? ""),
  }))
  .handler(async ({ data }) => {
    const { getAdminClient, validateAccessKey, rateLimit } = await import("./dragx.server");
    const state = await validateAccessKey(data.key, false);
    if (!state.ok) throw new Error("Access expired. Please unlock DRAG X again.");
    await rateLimit("settings-download", `${state.key.id}:${data.fileId}`, 20, 300);
    const db = await getAdminClient();
    const { data: file, error } = await db.from("external_settings_files").select("id,name,storage_path,original_filename,mime_type,enabled").eq("id", data.fileId).eq("enabled", true).maybeSingle();
    if (error || !file) throw new Error("Settings file is unavailable.");
    const { data: signed, error: signedError } = await db.storage.from("drag-x-settings").createSignedUrl(file.storage_path as string, 300, { download: file.original_filename as string });
    if (signedError || !signed?.signedUrl) throw new Error("Could not prepare the download.");
    await db.from("external_settings_files").update({ download_count: Number((await db.from("external_settings_files").select("download_count").eq("id", data.fileId).single()).data?.download_count ?? 0) + 1 }).eq("id", data.fileId);
    return { url: signed.signedUrl, filename: file.original_filename, mimeType: file.mime_type, expiresAt: state.expiresAt };
  });

export const adminUploadExternalSettings = createServerFn({ method: "POST" })
  .middleware([])
  .inputValidator((input: unknown) => externalSettingsUploadSchema.parse(input))
  .handler(async ({ data }) => {
    const { requireAdminFromRequest } = await import("./external-settings.server");
    await requireAdminFromRequest();
    const { getAdminClient } = await import("./dragx.server");
    const db = await getAdminClient();
    const safeName = data.filename.replace(/[^A-Za-z0-9._-]/g, "_").slice(-160);
    const path = `${crypto.randomUUID()}/${safeName}`;
    const binary = Uint8Array.from(atob(data.base64), (c) => c.charCodeAt(0));
    const { error: uploadError } = await db.storage.from("drag-x-settings").upload(path, binary, { contentType: data.mimeType || "application/octet-stream", upsert: false });
    if (uploadError) throw new Error(`Could not upload settings file: ${uploadError.message}`);
    const { data: row, error } = await db.from("external_settings_files").insert({ name:data.name, description:data.description, storage_path:path, original_filename:safeName, mime_type:data.mimeType || "application/octet-stream", size_bytes:binary.byteLength, version:data.version, recommended:data.recommended, compatibility:data.compatibility }).select("*").single();
    if (error) { await db.storage.from("drag-x-settings").remove([path]); throw new Error("Could not save settings metadata."); }
    return { ok:true, file:row };
  });

export const adminUpdateExternalSettings = createServerFn({ method: "POST" })
  .middleware([])
  .inputValidator((input: unknown) => externalSettingsUpdateSchema.parse(input))
  .handler(async ({ data }) => {
    await (await import("./external-settings.server")).requireAdminFromRequest();
    const db = await (await import("./dragx.server")).getAdminClient();
    const patch = data.action === "ENABLE" ? {enabled:true} : data.action === "DISABLE" ? {enabled:false} : data.action === "RECOMMEND" ? {recommended:true,enabled:true} : data.action === "UNRECOMMEND" ? {recommended:false} : null;
    if (patch) { const {error}=await db.from("external_settings_files").update(patch).eq("id",data.id); if(error) throw new Error("Could not update settings file."); }
    else { const {data:file}=await db.from("external_settings_files").select("storage_path").eq("id",data.id).maybeSingle(); await db.from("external_settings_files").delete().eq("id",data.id); if(file?.storage_path) await db.storage.from("drag-x-settings").remove([file.storage_path as string]); }
    return {ok:true};
  });
