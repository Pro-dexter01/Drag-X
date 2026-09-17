import { createFileRoute, redirect } from "@tanstack/react-router";

// Admin registration is intentionally not a public feature. The first admin
// account should be provisioned privately; exposing a self-service registration
// page would make the admin surface discoverable and creates unnecessary risk.
export const Route = createFileRoute("/admin/register")({
  head: () => ({
    meta: [{ title: "DRAG X" }, { name: "robots", content: "noindex,nofollow,noarchive" }],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/admin/login", replace: true });
  },
  component: () => null,
});
