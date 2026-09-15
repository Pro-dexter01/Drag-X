import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { DXBackground } from "@/components/DXBackground";
import { supabase } from "@/integrations/supabase/client";
import { adminMe } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    if (location.pathname === "/admin/login" || location.pathname === "/admin/register") return;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/admin/login" });
    try {
      await adminMe();
    } catch (guardError) {
      console.error("Admin authorization failed", guardError);
      throw redirect({ to: "/admin/login" });
    }
  },
  head: () => ({
    meta: [
      { title: "DRAG X Control Center" },
      { name: "robots", content: "noindex" },
      { name: "description", content: "DRAG X administration control center." },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <div className="theme-admin relative min-h-screen bg-background text-foreground">
      <DXBackground variant="deep" />
      <Outlet />
    </div>
  );
}
