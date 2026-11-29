import { createServerFn } from "@tanstack/react-start";
import { accessKeyCodeSchema, accessSessionTokenSchema } from "./schemas";
import { createBridgeToken, hashBridgeToken } from "./device-bridge";
import { getAdminClient, rateLimit } from "./dragx.server";
import { optionalSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const createMobileApiSession = createServerFn({ method: "POST" })
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: unknown) => {
    const value = input as { key?: unknown; sessionToken?: unknown };
    // Signed-in members have no access key.
    if (!value.key) return { key: null, sessionToken: null };
    return {
      key: accessKeyCodeSchema.parse(value.key),
      sessionToken: accessSessionTokenSchema.parse(value.sessionToken),
    };
  })
  .handler(async ({ data, context }) => {
    const db = await getAdminClient();
    let owner: Record<string, string>;

    if (data.key && data.sessionToken) {
      const { data: access, error: accessError } = await db.from("access_keys")
        .select("id,status,max_uses,uses,expires_at")
        .eq("code", data.key)
        .maybeSingle();
      if (accessError) throw new Error("Could not verify calibration access. Please try again.");

      if (!access || access.status !== "ACTIVE" || Number(access.uses) > Number(access.max_uses) ||
          (access.expires_at && new Date(access.expires_at).getTime() <= Date.now())) {
        throw new Error("Calibration access is no longer valid.");
      }

      const { data: session, error: sessionError } = await db.from("access_key_sessions")
        .select("id")
        .eq("access_key_id", access.id)
        .eq("session_token", data.sessionToken)
        .maybeSingle();
      if (sessionError) throw new Error("Could not verify the calibration session. Please try again.");

      if (!session) throw new Error("Calibration session is invalid.");
      owner = { access_key_id: access.id, session_token_hash: await hashBridgeToken(data.sessionToken) };
    } else {
      const userId = context?.userId;
      if (!userId) throw new Error("Sign in or enter an access key to connect your device.");
      await rateLimit("device-bridge", userId, 20, 600);
      owner = { owner_user_id: userId };
    }

    const token = createBridgeToken();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const { error } = await db.from("device_bridge_sessions").insert({
      ...owner,
      bridge_token_hash: await hashBridgeToken(token),
      status: "PENDING",
      expires_at: expiresAt.toISOString(),
    });
    if (error) throw new Error("Could not start the device connection. Please try again.");

    return { token, expiresAt: expiresAt.toISOString() };
  });

export const getMobileApiSession = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const value = input as { token?: unknown };
    if (typeof value.token !== "string" || value.token.length < 20) throw new Error("Invalid bridge token.");
    return { token: value.token };
  })
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const tokenHash = await hashBridgeToken(data.token);
    const { data: row, error: lookupError } = await db.from("device_bridge_sessions")
      .select("status,normalized_profile,expires_at,error")
      .eq("bridge_token_hash", tokenHash)
      .maybeSingle();

    if (lookupError) throw new Error("Could not read the device connection. Please try again.");
    if (!row) throw new Error("Bridge session not found.");
    if (row.status === "PENDING" && new Date(row.expires_at).getTime() <= Date.now()) {
      const { error: expireError } = await db.from("device_bridge_sessions")
        .update({ status: "EXPIRED" })
        .eq("bridge_token_hash", tokenHash)
        .eq("status", "PENDING");
      if (expireError) throw new Error("Could not update the device connection. Please try again.");
      return { status: "EXPIRED" as const };
    }

    return {
      status: row.status as "PENDING" | "RECEIVED" | "EXPIRED" | "FAILED",
      normalizedProfile: row.normalized_profile ?? null,
      error: row.error ?? null,
    };
  });
