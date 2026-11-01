import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getCommunityConfig = createServerFn({ method: "GET" }).handler(async () => {
  const { getAdminClient } = await import("./dragx.server");
  const db: any = await getAdminClient();
  const { data } = await db.from("app_settings").select("community_chat_enabled,community_hud_uploads_enabled,community_hud_library_enabled,community_registration_enabled").eq("id", true).maybeSingle();
  return {
    community_chat_enabled: data?.community_chat_enabled !== false,
    community_hud_uploads_enabled: data?.community_hud_uploads_enabled !== false,
    community_hud_library_enabled: data?.community_hud_library_enabled !== false,
    community_registration_enabled: data?.community_registration_enabled !== false,
  };
});

export const listCommunityMessages = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { getAdminClient } = await import("./dragx.server");
  const db: any = await getAdminClient();
  const { data: settings } = await db.from("app_settings").select("community_chat_enabled").eq("id", true).single();
  if (!settings?.community_chat_enabled) throw new Error("Community chat is currently disabled.");
  const { data, error } = await db.from("community_messages").select("id,user_id,body,created_at").is("deleted_at", null).order("created_at", { ascending: true }).limit(150);
  if (error) throw new Error("Could not load community messages.");
  const ids = [...new Set((data ?? []).map((m: any) => m.user_id))];
  const { data: profiles } = ids.length ? await db.from("profiles").select("id,username,display_name").in("id", ids) : { data: [] as any[] };
  const names = new Map((profiles ?? []).map((p: any) => [p.id, p.username || p.display_name || "Player"]));
  return (data ?? []).map((m: any) => ({ ...m, username: names.get(m.user_id) ?? "Player" }));
});

export const postCommunityMessage = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => {
    const body = String((v as { body?: unknown })?.body ?? "").trim();
    if (!body || body.length > 1200) throw new Error("Messages must be between 1 and 1,200 characters.");
    return { body };
  })
  .handler(async ({ data, context }) => {
    const { getAdminClient, rateLimit } = await import("./dragx.server");
    await rateLimit("community-chat", context.userId, 8, 30);
    const db: any = await getAdminClient();
    const [{ data: settings }, { data: profile }] = await Promise.all([
      db.from("app_settings").select("community_chat_enabled").eq("id", true).single(),
      db.from("profiles").select("status").eq("id", context.userId).maybeSingle(),
    ]);
    if (!settings?.community_chat_enabled) throw new Error("Community chat is currently disabled.");
    if (profile?.status !== "ACTIVE") throw new Error("Your account is not active.");
    const { error } = await db.from("community_messages").insert({ user_id: context.userId, body: data.body });
    if (error) throw new Error("Could not send your message.");
    return { ok: true };
  });

export const getMyCommunityProfile = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { getAdminClient } = await import("./dragx.server");
  const db: any = await getAdminClient();
  const { data, error } = await db.from("profiles").select("id,member_id,username,display_name,status,created_at,last_login").eq("id", context.userId).maybeSingle();
  if (error || !data) throw new Error("Your DRAG X profile could not be loaded.");
  return data;
});

export const updateCommunityUsername = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => {
    const username = String((v as { username?: unknown })?.username ?? "").trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) throw new Error("Username must be 3–20 letters, numbers or underscores.");
    return { username };
  })
  .handler(async ({ data, context }) => {
    const { getAdminClient } = await import("./dragx.server");
    const db: any = await getAdminClient();
    const { data: existing } = await db.from("profiles").select("id").ilike("username", data.username).neq("id", context.userId).maybeSingle();
    if (existing) throw new Error("That username is already taken.");
    const { error } = await db.from("profiles").update({ username: data.username, display_name: data.username, updated_at: new Date().toISOString() }).eq("id", context.userId);
    if (error) throw new Error("Could not update your username.");
    return { ok: true, username: data.username };
  });
