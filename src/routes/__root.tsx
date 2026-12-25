import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n";
import { AudioProvider } from "@/lib/audio";
import { Toaster } from "@/components/ui/sonner";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import appCss from "../styles.css?url";
import { SupportUsBar } from "@/components/support-us-bar";
import { CommunityBottomNav } from "@/components/community-bottom-nav";
import { HolidaySnowfall } from "@/components/holiday-decorations";

function NotFoundComponent() {
  return <div className="flex min-h-screen items-center justify-center bg-background px-4"><div className="max-w-md text-center"><h1 className="text-7xl font-bold text-foreground">404</h1><h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2><p className="mt-2 text-sm text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p><div className="mt-6"><Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Go home</Link></div></div></div>;
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error); const router = useRouter();
  return <div className="flex min-h-screen items-center justify-center bg-background px-4"><div className="max-w-md text-center"><h1 className="text-xl font-semibold tracking-tight text-foreground">This page didn't load</h1><p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p><div className="mt-6 flex flex-wrap justify-center gap-2"><button onClick={() => { router.invalidate(); reset(); }} className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Try again</button><a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent">Go home</a></div></div></div>;
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({ meta: [
    { charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" },
    { title: "DRAG X — Premium Free Fire Sensitivity Calibrator" },
    { name: "description", content: "DRAG X analyses your phone's real hardware and generates a precision Free Fire sensitivity configuration built for headshots." },
    { name: "author", content: "DRAG X" }, { property: "og:title", content: "DRAG X — Premium Free Fire Sensitivity Calibrator" },
    { property: "og:description", content: "Device-aware sensitivity calibration engineered for competitive Free Fire players." },
    { property: "og:type", content: "website" }, { property: "og:image", content: "https://dragx-prestonmarvel00-1945.vercel.app/favicon.png?v=6" }, { name: "twitter:card", content: "summary_large_image" }, { name: "twitter:image", content: "https://dragx-prestonmarvel00-1945.vercel.app/favicon.png?v=6" },
  ], links: [{ rel: "stylesheet", href: appCss }, { rel: "icon", href: "/favicon.png?v=6", type: "image/svg+xml" }, { rel: "shortcut icon", href: "/favicon.png?v=6", type: "image/svg+xml" }, { rel: "apple-touch-icon", href: "/favicon.png?v=6", type: "image/svg+xml" }] }),
  shellComponent: RootShell, component: RootComponent, notFoundComponent: NotFoundComponent, errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) { return <html lang="en"><head><HeadContent /></head><body><div className="dx-global-flux-field" aria-hidden="true"><div className="dx-global-flux-fabric" /><div className="dx-global-flux-glint" /></div>{children}<HolidaySnowfall /><Scripts /></body></html>; }

function NexusVersionGuard() {
  const isNexusRoute = typeof window !== "undefined" && window.location.pathname === "/nexus-v-lab";
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [editorDirty, setEditorDirty] = useState(false);

  useEffect(() => {
    if (window.location.pathname !== "/nexus-v-lab") return;

    let initialVersion = sessionStorage.getItem("nexus-build-version");
    let stopped = false;
    let reloadTimer: number | undefined;

    const refreshNow = () => {
      if (reloadTimer !== undefined) window.clearTimeout(reloadTimer);
      window.location.reload();
    };

    const isEditor = () => Boolean(document.querySelector("video"));

    const checkVersion = async () => {
      try {
        const response = await fetch("/nexus-version.json?ts=" + Date.now(), {
          cache: "no-store",
          headers: { "cache-control": "no-cache" },
        });
        if (!response.ok) return;
        const data = await response.json() as { version?: string };
        if (!data.version || stopped) return;

        if (!initialVersion) {
          initialVersion = data.version;
          sessionStorage.setItem("nexus-build-version", data.version);
          return;
        }

        if (data.version === initialVersion) return;

        setUpdateAvailable(true);

        // Import screen: nothing can be lost, so update immediately.
        if (!isEditor()) {
          refreshNow();
          return;
        }

        // Editor with no detected user interaction can update automatically.
        if (!editorDirty) refreshNow();
      } catch {
        // A failed version check must never interrupt the editor.
      }
    };

    const markDirty = (event: Event) => {
      if (!isEditor()) return;
      const target = event.target as HTMLElement | null;
      if (!target) return;

      // Ignore passive media playback events and version-banner controls.
      if (target.closest("[data-nexus-version-banner]")) return;
      setEditorDirty(true);
    };

    const handleDownload = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const link = target?.closest("a[download]");
      if (!link) return;

      // The export has produced a downloadable file. Reload after the browser
      // has had a moment to start the download.
      setEditorDirty(false);
      reloadTimer = window.setTimeout(refreshNow, 900);
    };

    const handleSaveButton = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const button = target?.closest("button");
      if (!button) return;
      const label = (button.textContent || "").replace(/\s+/g, " ").trim().toUpperCase();
      if (!/(SAVE PROJECT|SAVE CHANGES)/.test(label)) return;

      setEditorDirty(false);
      reloadTimer = window.setTimeout(refreshNow, 900);
    };

    void checkVersion();
    const interval = window.setInterval(checkVersion, 20000);
    document.addEventListener("pointerdown", markDirty, true);
    document.addEventListener("input", markDirty, true);
    document.addEventListener("change", markDirty, true);
    document.addEventListener("keydown", markDirty, true);
    document.addEventListener("click", handleDownload, true);
    document.addEventListener("click", handleSaveButton, true);

    return () => {
      stopped = true;
      window.clearInterval(interval);
      if (reloadTimer !== undefined) window.clearTimeout(reloadTimer);
      document.removeEventListener("pointerdown", markDirty, true);
      document.removeEventListener("input", markDirty, true);
      document.removeEventListener("change", markDirty, true);
      document.removeEventListener("keydown", markDirty, true);
      document.removeEventListener("click", handleDownload, true);
      document.removeEventListener("click", handleSaveButton, true);
    };
  }, [editorDirty]);

  if (!updateAvailable || !isNexusRoute) return null;

  return <div data-nexus-version-banner="true" className="fixed bottom-5 left-1/2 z-[9999] -translate-x-1/2 rounded-full border border-[#eee4df]/20 bg-[#12090d]/95 px-2 py-1.5 shadow-[0_12px_40px_rgba(0,0,0,.55)] backdrop-blur-xl">
    <button onClick={() => window.location.reload()} className="rounded-full px-4 py-2 text-[8px] font-black tracking-[.16em] text-[#eee4df] transition hover:bg-white/[.08]">
      NEW VERSION AVAILABLE — REFRESH
    </button>
  </div>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext(); const router = useRouter();
  useEffect(() => { if (!isSupabaseConfigured()) return; const { data } = supabase.auth.onAuthStateChange((event) => { if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return; router.invalidate(); if (event !== "SIGNED_OUT") queryClient.invalidateQueries(); }); return () => data.subscription.unsubscribe(); }, [router, queryClient]);
  return <QueryClientProvider client={queryClient}><I18nProvider><AudioProvider><Outlet /><CommunityBottomNav /><SupportUsBar /></AudioProvider></I18nProvider><Toaster position="bottom-right" /><NexusVersionGuard /></QueryClientProvider>;
}
