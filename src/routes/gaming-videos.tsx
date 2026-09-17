import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/gaming-videos")({
  beforeLoad: () => { throw redirect({ to: "/nexus-v-lab" }); },
  component: () => null,
});
