import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminRegisterSchema } from "./schemas";

export const adminRegistrationStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { getAdminClient } = await import("./dragx.server");
  const db = await getAdminClient();
  const [{ count }, { data: settings }] = await Promise.all([
    db.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin"),
    db.from("app_settings").select("allow_admin_registration").eq("id", true).maybeSingle(),
  ]);
  return { adminExists: (count ?? 0) > 0, allowAdminRegistration: settings?.allow_admin_registration !== false };
});

export const claimAdminControlled = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => adminRegisterSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { getAdminClient, logAudit, rateLimit } = await import("./dragx.server");
    await rateLimit("claim-admin-controlled", context.userId, 5, 600);
    const db = await getAdminClient();

    const [{ data: settings }, { count: adminCount }] = await Promise.all([
      db.from("app_settings").select("allow_admin_registration").eq("id", true).maybeSingle(),
      db.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin"),
    ]);

    if (settings?.allow_admin_registration === false) {
      throw new Error("Admin account creation is currently disabled.");
    }
    if ((adminCount ?? 0) > 0) {
      throw new Error("An admin account already exists. Sign in with the existing admin account.");
    }

    const { data: existing } = await db
      .from("user_roles")
      .select("id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();

    if (!existing) {
      const { error } = await db.from("user_roles").insert({ user_id: context.userId, role: "admin" });
      if (error) throw new Error("Could not create the admin role.");
    }

    await db.from("profiles").update({ display_name: data.displayName }).eq("id", context.userId);
    await logAudit(context.userId, "ADMIN_ACCOUNT_CREATED", context.userId, {
      displayName: data.displayName,
      method: "controlled-registration",
    });
    return { ok: true };
  });
