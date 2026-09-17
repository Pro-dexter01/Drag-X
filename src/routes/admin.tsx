import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { adminMe } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    // Login and first-admin registration must remain reachable without an
    // authenticated admin session. The previous implementation redirected
    // these routes into /x, while /x redirected back to /admin, creating a
    // redirect loop and making the admin area appear broken.
    const pathname = location.pathname.replace(/\/+$/, "") || "/";
    if (pathname === "/admin/login" || pathname === "/admin/register") return;

    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/admin/login" });

    try {
      await adminMe();
    } catch (guardError) {
      console.error("Admin authorization failed", guardError);
      await supabase.auth.signOut();
      throw redirect({ to: "/admin/login" });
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
