import { X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { socialLinksQuery } from "@/lib/public-config";

function SocialBrandMark({ platform }: { platform: string }) {
  const icons: Record<string, { slug: string; color: string }> = {
    WHATSAPP: { slug: "whatsapp", color: "25D366" },
    TIKTOK: { slug: "tiktok", color: "FFFFFF" },
    INSTAGRAM: { slug: "instagram", color: "E4405F" },
    YOUTUBE: { slug: "youtube", color: "FF0033" },
    FACEBOOK: { slug: "facebook", color: "0866FF" },
    TELEGRAM: { slug: "telegram", color: "26A5E4" },
    X: { slug: "x", color: "FFFFFF" },
    DISCORD: { slug: "discord", color: "5865F2" },
  };
  const icon = icons[platform.toUpperCase()];
  if (!icon) return <span className="text-[9px] font-black">{platform.slice(0, 2)}</span>;
  return <img src={`https://cdn.simpleicons.org/${icon.slug}/${icon.color}`} alt="" aria-hidden="true" className="h-5 w-5 object-contain" loading="lazy" decoding="async" />;
}

export function SupportUsBar() {
  const location = useLocation();
  const { data: links = [] } = useQuery(socialLinksQuery);
  const [mounted, setMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Dismissal is intentionally memory-only: a fresh site load shows the bar again.
    setDismissed(false);
  }, []);

  const pathname = location.pathname;
  if (!mounted || pathname.startsWith("/admin") || dismissed) return null;

  const hasBottomNav = pathname !== "/" && pathname !== "/premium";
  return createPortal(
    <aside
      aria-label="Support DRAG X and join our official channels"
      className={`pointer-events-none fixed inset-x-0 z-[1001] px-2 ${hasBottomNav ? "bottom-[calc(78px+env(safe-area-inset-bottom))]" : "bottom-2"}`}
    >
      <div className="pointer-events-auto mx-auto flex max-w-xl items-center gap-2 rounded-2xl border border-primary/25 bg-[#090909]/95 px-3 py-2 shadow-[0_10px_36px_rgba(0,0,0,.6)] backdrop-blur-xl">
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-black tracking-[.2em] text-primary">SUPPORT US!</p>
          <p className="mt-0.5 truncate text-[10px] text-white/55">Join official channels for more updates</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {links.map((item) => {
            const platform = item.platform.toUpperCase();
            const colors: Record<string, string> = {
              WHATSAPP: "#25D366", TIKTOK: "#ffffff", INSTAGRAM: "#E4405F",
              YOUTUBE: "#FF0033", FACEBOOK: "#1877F2", TELEGRAM: "#229ED9",
              X: "#ffffff", DISCORD: "#5865F2",
            };
            return (
              <a key={item.id} href={item.url} target="_blank" rel="noreferrer"
                aria-label={item.label || platform} title={item.label || platform}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[.035] transition hover:-translate-y-0.5 hover:border-white/30"
                style={{ color: colors[platform] || "#f97316" }}>
                <SocialBrandMark platform={platform} />
              </a>
            );
          })}
        </div>
        <button type="button" aria-label="Dismiss support bar" onClick={() => setDismissed(true)}
          className="ml-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/35 hover:bg-white/10 hover:text-white">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </aside>,
    document.body
  );
}
