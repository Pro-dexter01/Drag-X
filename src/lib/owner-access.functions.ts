import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Reports whether the signed-in Supabase account has the permanent DRAG X
 * owner entitlement. The browser cannot choose the user ID or grant itself
 * access: requireSupabaseAuth derives userId from a verified Supabase token,
 * and the entitlement is read server-side.
 */
export const getOwnerAccessStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getAdminClient } = await import("./dragx.server");
    const db = (await getAdminClient()) as any;
    const { data, error } = await db
      .from("owner_entitlements")
      .select("status, label")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (error) {
      console.error("[DRAG X owner access] Entitlement lookup failed.");
      throw new Error("Could not verify owner access. Please try again.");
    }

    const isOwner = data?.status === "ACTIVE";
    return {
      isOwner,
      plan: isOwner ? "OWNER_PREMIUM" as const : null,
      label: isOwner ? (data.label as string) : null,
      permanent: isOwner,
    };
  });
