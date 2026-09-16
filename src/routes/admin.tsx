import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { adminMe } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    // /admin itself is no longer an admin entry point. The private entry is /x.
    if (location.pathname === "/admin") throw redirect({ to: "/x" });
    // Legacy login/register endpoints are deliberately disabled; use /x/login and /x/register.
    if (location.pathname === "/admin/login" || location.pathname === "/admin/register") throw redirect({ to: "/x/login" });
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/x/login" });
    try {
      await adminMe();
    } catch (guardError) {
      console.error("Admin authorization failed", guardError);
      throw redirect({ to: "/x/login" });
    }
  },
  head: () => ({
    meta: [
      { title: "DRAG X Control Center" },
      { name: "robots", content: "noindex,nofollow" },
      { name: "description", content: "Private DRAG X administration control center." },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return <div className="theme-admin relative min-h-screen bg-background text-foreground"><Outlet /></div>;
}
