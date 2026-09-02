import { Outlet, createFileRoute } from "@tanstack/react-router";

import { MatrixRain } from "@/components/MatrixRain";

export const Route = createFileRoute("/admin")({
  ssr: false,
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
      <MatrixRain variant="deep" />
      <Outlet />
    </div>
  );
}
