import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getAdminClient } from "@/lib/dragx.server";
import { hashBridgeToken, normalizeDeviceBridge, type RawDeviceProfile } from "@/lib/device-bridge";

const nullableString = z.string().nullable();
const nullableNumber = z.number().finite().nullable();
const rawProfileSchema = z.object({
  schemaVersion: z.literal(1),
  collectedAt: z.string().min(1),
  device: z.object({
    manufacturer: nullableString,
    model: nullableString,
    brand: nullableString,
    androidVersion: nullableString,
    sdkInt: nullableNumber,
    buildFingerprint: nullableString,
    supportedAbis: z.array(z.string()),
  }),
  memory: z.object({
    totalRamBytes: nullableNumber,
    availableRamBytes: nullableNumber,
    lowMemory: z.boolean().nullable(),
  }),
  cpu: z.object({
    hardware: nullableString,
    cores: nullableNumber,
    supportedAbis: z.array(z.string()),
    cpuInfo: nullableString,
  }),
  gpu: z.object({
    renderer: nullableString,
    vendor: nullableString,
    glVersion: nullableString,
  }),
  display: z.object({
    widthPx: nullableNumber,
    heightPx: nullableNumber,
    nativeWidthPx: nullableNumber,
    nativeHeightPx: nullableNumber,
    densityDpi: nullableNumber,
    density: nullableNumber,
    refreshRateHz: nullableNumber,
    supportedRefreshRatesHz: z.array(z.number().finite()),
    smallestScreenWidthDp: nullableNumber,
    pixelRatio: nullableNumber,
  }),
  performance: z.object({
    thermalStatus: nullableNumber,
    thermalStatusName: nullableString,
    thermalHeadroom: nullableNumber,
    sustainedPerformanceMode: z.boolean().nullable(),
    appRequestedGameMode: nullableNumber,
  }),
  capabilities: z.record(z.string(), z.boolean()),
}).strict();

const bodySchema = z.object({
  token: z.string().min(20).max(200),
  profile: rawProfileSchema,
}).strict();

export const Route = createFileRoute("/api/device-bridge")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: z.infer<typeof bodySchema>;
        try {
          body = bodySchema.parse(await request.json());
        } catch {
          return Response.json({ ok: false, error: "INVALID_BRIDGE_REQUEST" }, { status: 400 });
        }

        try {
          const db = await getAdminClient();
          const tokenHash = await hashBridgeToken(body.token);
          const { data: row, error: lookupError } = await db.from("device_bridge_sessions")
            .select("id,status,expires_at")
            .eq("bridge_token_hash", tokenHash)
            .maybeSingle();

          if (lookupError) {
            console.error("[device-bridge] Session lookup failed:", lookupError.message);
            return Response.json({ ok: false, error: "BRIDGE_STORAGE_UNAVAILABLE" }, { status: 500 });
          }
          if (!row) return Response.json({ ok: false, error: "BRIDGE_NOT_FOUND" }, { status: 404 });
          if (row.status !== "PENDING") return Response.json({ ok: false, error: "BRIDGE_ALREADY_USED" }, { status: 409 });

          if (new Date(row.expires_at).getTime() <= Date.now()) {
            const { error: expireError } = await db.from("device_bridge_sessions")
              .update({ status: "EXPIRED" })
              .eq("id", row.id)
              .eq("status", "PENDING");
            if (expireError) {
              console.error("[device-bridge] Expiry update failed:", expireError.message);
              return Response.json({ ok: false, error: "BRIDGE_STORAGE_UNAVAILABLE" }, { status: 500 });
            }
            return Response.json({ ok: false, error: "BRIDGE_EXPIRED" }, { status: 410 });
          }

          const normalized = normalizeDeviceBridge(body.profile as RawDeviceProfile);
          const { data: updated, error: updateError } = await db.from("device_bridge_sessions")
            .update({
              status: "RECEIVED",
              raw_profile: body.profile,
              normalized_profile: normalized,
              received_at: new Date().toISOString(),
              // Leave time to finish the form and generate after the phone has replied.
              expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
              error: null,
            })
            .eq("id", row.id)
            .eq("status", "PENDING")
            .select("id")
            .maybeSingle();

          if (updateError) {
            console.error("[device-bridge] Profile save failed:", updateError.message);
            return Response.json({ ok: false, error: "BRIDGE_STORAGE_UNAVAILABLE" }, { status: 500 });
          }
          if (!updated) return Response.json({ ok: false, error: "BRIDGE_ALREADY_USED" }, { status: 409 });

          return Response.json({ ok: true, status: "RECEIVED" });
        } catch (error) {
          console.error("[device-bridge] Unexpected failure:", error);
          return Response.json({ ok: false, error: "BRIDGE_INTERNAL_ERROR" }, { status: 500 });
        }
      },
    },
  },
});
