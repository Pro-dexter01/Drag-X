import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    // Login and first-admin registration must remain reachable without an
    // authenticated admin session. The previous implementation redirected
    // these routes into /x, while /x redirected back to /admin, creating a
    // redirect loop and making the admin area appear broken.
    const pathname = location.pathname.replace(/\/+$/, "") || "/";
    if (pathname === "/admin/login" || pathname === "/admin/register") return;

    // Read the locally cached Supabase session for instant client-side routing.
    // The shared AdminShell performs the server-verified admin check once and caches
    // it for five minutes; every sensitive admin server function still authorizes
    // each operation independently. Avoid a network auth + admin role lookup on
    // every sidebar click, which made route transitions feel blocked.
    const { data } = await supabase.auth.getSession();
    if (!data.session?.user) throw redirect({ to: "/admin/login" });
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
