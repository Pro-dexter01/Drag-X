import { createFileRoute } from "@tanstack/react-router";
import { getAdminClient } from "@/lib/dragx.server";
import { parseDeviceId, premiumFrom } from "@/lib/mirakuru";

/** The Mirakuru app asks here whether a device has paid premium. */
export const Route = createFileRoute("/api/mirakuru-premium")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const headers = { "cache-control": "no-store" };
        const deviceId = parseDeviceId(new URL(request.url).searchParams.get("device"));
        if (!deviceId) {
          return Response.json({ ok: false, error: "INVALID_DEVICE" }, { status: 400, headers });
        }
        const db = await getAdminClient();
        const { data, error } = await db
          .from("mirakuru_orders")
          .select("plan,expires_at")
          .eq("device_id", deviceId)
          .eq("status", "PAID");
        // An error must not look like "no premium", or the app would lock a paying user out.
        if (error) {
          return Response.json({ ok: false, error: "UNAVAILABLE" }, { status: 503, headers });
        }
        return Response.json({ ok: true, ...premiumFrom(data ?? []) }, { headers });
      },
    },
  },
});
