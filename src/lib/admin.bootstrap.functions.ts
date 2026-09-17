import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getAdminClient, logAudit, rateLimit } from "./dragx.server";

const bootstrapSchema = z.object({
  displayName: z.string().trim().min(2).max(40),
  email: z.string().trim().email().max(255),
  password: z.string().min(10).max(72),
});

/**
 * First-admin bootstrap. Runs entirely on the server so Supabase email
 * confirmation can be explicitly enabled and the browser never calls signUp.
 */
export const createFirstAdmin = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => bootstrapSchema.parse(input))
  .handler(async ({ data }) => {
    const db = await getAdminClient();
    const email = data.email.trim().toLowerCase();

    await rateLimit("admin-bootstrap", email, 5, 600);

    const { count } = await db
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");

    if ((count ?? 0) > 0) {
      throw new Error("Admin registration is closed. Sign in with the existing admin account.");
    }

    let userId: string | null = null;
    const created = await db.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
      user_metadata: { display_name: data.displayName },
    });

    if (created.error) {
      if (!/already registered|already exists|email.*exists/i.test(created.error.message)) {
        throw new Error(created.error.message);
      }

      const listed = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (listed.error) throw new Error(listed.error.message);
      const existing = listed.data.users.find((user) => user.email?.toLowerCase() === email);
      if (!existing) throw new Error("The account exists, but could not be located.");

      const updated = await db.auth.admin.updateUserById(existing.id, {
        password: data.password,
        email_confirm: true,
        user_metadata: { ...(existing.user_metadata ?? {}), display_name: data.displayName },
      });
      if (updated.error) throw new Error(updated.error.message);
      userId = existing.id;
    } else {
      userId = created.data.user?.id ?? null;
    }

    if (!userId) throw new Error("Supabase did not return an account ID.");

    const role = await db.from("user_roles").insert({ user_id: userId, role: "admin" });
    if (role.error) throw new Error(`Admin role could not be created: ${role.error.message}`);

    await db.from("profiles").update({ display_name: data.displayName }).eq("id", userId);
    await logAudit(userId, "ADMIN_ACCOUNT_CREATED", userId, { displayName: data.displayName });

    return { ok: true, userId };
  });
