import { getRequest } from "@tanstack/react-start/server";

export async function requireAdminFromRequest() {
  const request = getRequest();
  const auth = request?.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) throw new Error("Unauthorized");
  const token = auth.slice(7).trim();
  if (!token || token.split(".").length !== 3) throw new Error("Unauthorized");
  const { createClient } = await import("@supabase/supabase-js");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured.");
  const authClient = createClient(url, key, { auth:{persistSession:false,autoRefreshToken:false,storage:undefined}, global:{headers:{Authorization:`Bearer ${token}`}} });
  const { data, error } = await authClient.auth.getClaims(token);
  if (error || !data?.claims?.sub) throw new Error("Unauthorized");
  const { data: role, error: roleError } = await supabaseAdmin.rpc("has_role", {_user_id:data.claims.sub,_role:"admin"});
  if (roleError || role !== true) throw new Error("Forbidden");
  return data.claims.sub as string;
}
