import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

function parseCredentials(input: unknown) {
  const value = input as { username?: unknown; password?: unknown };
  const username = String(value?.username ?? "").trim();
  const password = String(value?.password ?? "");
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    throw new Error("Username must be 3–20 letters, numbers or underscores.");
  }
  if (password.length < 8 || password.length > 128) {
    throw new Error("Password must be between 8 and 128 characters.");
  }
  return { username, password };
}

async function authenticateUsername(username: string, password: string) {
  const { getAdminClient } = await import("./dragx.server");
  const db: any = await getAdminClient();

  let { data: profile } = await db.from("profiles")
    .select("id,username,display_name,status")
    .ilike("username", username)
    .maybeSingle();

  // Backward compatibility: existing email-based accounts may not have a username yet.
  if (!profile) {
    const legacy = await db.from("profiles")
      .select("id,username,display_name,status")
      .ilike("display_name", username)
      .maybeSingle();
    profile = legacy.data;
  }

  if (!profile || profile.status !== "ACTIVE") {
    throw new Error("Incorrect username or password.");
  }

  const { data: authUser, error: userError } = await db.auth.admin.getUserById(profile.id);
  const email = authUser?.user?.email;
  if (userError || !email) throw new Error("Incorrect username or password.");

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Authentication is temporarily unavailable.");

  // A fresh, non-persistent client avoids sharing user sessions between server requests.
  const authClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await authClient.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error("Incorrect username or password.");

  // Claim the legacy display name as the permanent login username after successful password verification.
  if (!profile.username) {
    const { error: updateError } = await db.from("profiles")
      .update({ username, updated_at: new Date().toISOString() })
      .eq("id", profile.id);
    if (updateError) {
      await authClient.auth.signOut();
      throw new Error("Could not finish setting up your username. Please try again.");
    }
  }

  return {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  };
}

export const registerUsernameAccount = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => parseCredentials(input))
  .handler(async ({ data }) => {
    const { getAdminClient, rateLimit } = await import("./dragx.server");
    const db: any = await getAdminClient();
    const username = data.username.trim();
    const normalized = username.toLowerCase();
    await rateLimit("username-signup", normalized, 3, 3600);

    const { data: existing } = await db.from("profiles")
      .select("id")
      .or(`username.ilike.${normalized},display_name.ilike.${normalized}`)
      .limit(1)
      .maybeSingle();
    if (existing) throw new Error("That username is already taken.");

    const email = `dx-${normalized}@accounts.dragx.invalid`;
    const { data: created, error } = await db.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
      user_metadata: { username, display_name: username, auth_mode: "username_password" },
    });
    if (error || !created.user) {
      console.error("[username-signup] account creation failed", error?.message);
      throw new Error("Could not create the account. Try another username.");
    }

    const { error: profileError } = await db.from("profiles")
      .update({ username, display_name: username, updated_at: new Date().toISOString() })
      .eq("id", created.user.id);
    if (profileError) {
      await db.auth.admin.deleteUser(created.user.id);
      throw new Error("Could not finish creating your profile. Please try again.");
    }

    return authenticateUsername(username, data.password);
  });

export const signInUsernameAccount = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => parseCredentials(input))
  .handler(async ({ data }) => authenticateUsername(data.username, data.password));
