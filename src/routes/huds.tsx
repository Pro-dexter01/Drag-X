import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Image as ImageIcon, LockKeyhole, Copy } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app-header";
import { Panel } from "@/components/dx";
import { getPremiumHuds } from "@/lib/huds.functions";
import { getStoredAccessKey, getStoredAccessSession } from "@/lib/access-client";

export const Route = createFileRoute("/huds")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "DRAG X — HUD Library" },
      { name: "description", content: "Premium Free Fire HUD layouts and control references." },
    ],
  }),
  component: HudGallery,
});

function HudGallery() {
  const get = useServerFn(getPremiumHuds);
  const [credentials, setCredentials] = useState({
    key: null as string | null,
    session: null as string | null,
  });

  useEffect(() => {
    setCredentials({
      key: getStoredAccessKey(),
      session: getStoredAccessSession(),
    });
  }, []);

  const q = useQuery({
    queryKey: ["premium-huds", credentials.key, credentials.session],
    enabled: Boolean(credentials.key && credentials.session),
    queryFn: () =>
      get({
        data: {
          key: credentials.key!,
          sessionToken: credentials.session!,
        },
      }),
    retry: false,
    staleTime: 60_000,
  });

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6">
        <p className="text-[9px] font-bold tracking-[.3em] text-primary">
          DRAG X / PREMIUM LIBRARY
        </p>
        <div className="mt-2 flex items-center justify-between gap-3">
          <div>
            <h1 className="display text-3xl sm:text-4xl">
              HUD <span className="neon-text">LIBRARY.</span>
            </h1>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-white/45">
              Browse uploaded Free Fire HUD layouts. Use screenshots as references and adapt
              button placement to your own hands and screen.
            </p>
          </div>
          <ImageIcon className="hidden h-8 w-8 text-primary sm:block" />
        </div>

        {q.isLoading && (
          <p className="mt-10 text-sm text-white/40">Loading HUD library…</p>
        )}

        {q.isError && (
          <Panel className="mt-8 border-white/10 p-6">
            <LockKeyhole className="h-5 w-5 text-primary" />
            <h2 className="display mt-4 text-xl">PREMIUM ACCESS REQUIRED</h2>
            <p className="mt-2 text-sm text-white/40">
              Your Premium session could not be verified. Activate your Premium access key
              or review the available plans.
            </p>
          </Panel>
        )}

        {q.data && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {q.data.map((h) => (
              <Panel key={h.id} className="overflow-hidden border-white/10 p-0">
                <div className="flex h-40 items-center justify-center bg-black/50 sm:h-44">
                  {h.image_url ? (
                    <img
                      src={h.image_url}
                      alt={h.title + " HUD layout"}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-white/20">
                      NO IMAGE
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <div className="flex flex-wrap gap-2 text-[8px] font-bold tracking-widest text-primary">
                    <span>{h.game_mode}</span>
                    <span>·</span>
                    <span>{h.device_label || "ALL DEVICES"}</span>
                  </div>
                  <h2 className="display mt-1.5 text-lg">{h.title}</h2>
                  {h.hud_code ? (
                    <div className="mt-3 rounded-lg border border-primary/20 bg-primary/[.045] p-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[9px] font-bold tracking-[.2em] text-primary">
                          HUD CODE
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void navigator.clipboard
                              .writeText(h.hud_code)
                              .then(() => toast.success("HUD code copied."))
                              .catch(() => toast.error("Could not copy HUD code."))
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-primary/30 px-2.5 py-1.5 text-[8px] font-bold tracking-wider text-primary transition hover:bg-primary/10"
                        >
                          <Copy className="h-3 w-3" /> COPY HUD CODE
                        </button>
                      </div>
                      <pre className="mt-2 max-h-20 overflow-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-4 text-white/85">
                        {h.hud_code}
                      </pre>
                    </div>
                  ) : null}
                  <p className="mt-2 text-[11px] leading-5 text-white/45">
                    {h.description || "No additional notes."}
                  </p>
                </div>
              </Panel>
            ))}
          </div>
        )}

        {q.data && q.data.length === 0 && (
          <p className="mt-10 text-sm text-white/35">
            No HUD layouts have been published yet.
          </p>
        )}
      </main>
    </div>
  );
}
