import { createServerFn } from "@tanstack/react-start";
import { accessKeyCodeSchema, accessSessionTokenSchema } from "./schemas";
import { createBridgeToken, hashBridgeToken } from "./device-bridge";
import { getAdminClient } from "./dragx.server";

export const createDeviceBridgeSession = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const value = input as { key?: unknown; sessionToken?: unknown };
    return {
      key: accessKeyCodeSchema.parse(value.key),
      sessionToken: accessSessionTokenSchema.parse(value.sessionToken),
    };
  })
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const { data: access } = await db.from("access_keys")
      .select("id,status,max_uses,uses,expires_at")
      .eq("code", data.key)
      .maybeSingle();

    if (!access || access.status !== "ACTIVE" || Number(access.uses) > Number(access.max_uses) ||
        (access.expires_at && new Date(access.expires_at).getTime() <= Date.now())) {
      throw new Error("Calibration access is no longer valid.");
    }

    const { data: session } = await db.from("access_key_sessions")
      .select("id")
      .eq("access_key_id", access.id)
      .eq("session_token", data.sessionToken)
      .maybeSingle();

    if (!session) throw new Error("Calibration session is invalid.");

    const token = createBridgeToken();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await db.from("device_bridge_sessions").insert({
      access_key_id: access.id,
      session_token_hash: await hashBridgeToken(data.sessionToken),
      bridge_token_hash: await hashBridgeToken(token),
      status: "PENDING",
      expires_at: expiresAt.toISOString(),
    });

    return { token, expiresAt: expiresAt.toISOString() };
  });

export const getDeviceBridgeSession = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const value = input as { token?: unknown };
    if (typeof value.token !== "string" || value.token.length < 20) throw new Error("Invalid bridge token.");
    return { token: value.token };
  })
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const { data: row } = await db.from("device_bridge_sessions")
      .select("status,normalized_profile,raw_profile,expires_at,error")
      .eq("bridge_token_hash", await hashBridgeToken(data.token))
      .maybeSingle();

    if (!row) throw new Error("Bridge session not found.");
    if (row.status === "PENDING" && new Date(row.expires_at).getTime() <= Date.now()) {
      await db.from("device_bridge_sessions").update({ status: "EXPIRED" }).eq("bridge_token_hash", await hashBridgeToken(data.token));
      return { status: "EXPIRED" as const };
    }

    return {
      status: row.status as "PENDING" | "RECEIVED" | "EXPIRED" | "FAILED",
      normalizedProfile: row.normalized_profile ?? null,
      rawProfile: row.raw_profile ?? null,
      error: row.error ?? null,
    };
  });
