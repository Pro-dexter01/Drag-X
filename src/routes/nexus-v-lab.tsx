import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
const NEXUS_URL = "https://nexus-prestonmarvel00-1945.vercel.app";
export const Route = createFileRoute("/nexus-v-lab")({ component: NexusRedirect });
function NexusRedirect() {
  useEffect(() => { window.location.replace(NEXUS_URL); }, []);
  return <main className="min-h-screen bg-[#101010] text-white flex items-center justify-center"><p className="text-sm text-white/70">Opening NEXUS Creative Studio…</p></main>;
}
