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
  if (!icon) return <span className="text-[10px] font-black">{platform.slice(0, 2)}</span>;
  return <img src={`https://cdn.simpleicons.org/${icon.slug}/${icon.color}`} alt="" aria-hidden="true" className="h-6 w-6 object-contain" loading="lazy" decoding="async" />;
}

function SocialLinks({ links, compact = false }: { links: any[]; compact?: boolean }) {
  const colors: Record<string, string> = {
    WHATSAPP: "#25D366", TIKTOK: "#ffffff", INSTAGRAM: "#E4405F",
    YOUTUBE: "#FF0033", FACEBOOK: "#1877F2", TELEGRAM: "#229ED9",
    X: "#ffffff", DISCORD: "#5865F2",
  };
  return (
    <div className={`flex items-center ${compact ? "gap-1.5" : "flex-wrap justify-center gap-3"}`}>
      {links.map((item) => {
        const platform = item.platform.toUpperCase();
        return (
          <a key={item.id} href={item.url} target="_blank" rel="noreferrer"
            aria-label={item.label || platform} title={item.label || platform}
            className={`flex items-center justify-center rounded-xl border border-white/10 bg-white/[.04] transition hover:-translate-y-0.5 hover:border-primary/50 ${compact ? "h-8 w-8" : "h-12 w-12"}`}
            style={{ color: colors[platform] || "#f97316" }}>
            <SocialBrandMark platform={platform} />
          </a>
        );
      })}
    </div>
  );
}

export function SupportUsBar() {
  const location = useLocation();
  const { data: links = [] } = useQuery(socialLinksQuery);
  const [mounted, setMounted] = useState(false);
  // Each fresh site load starts with the centered OPay-style prompt.
  // Cancel changes it into the persistent bottom support bar for this visit.
  const [presentation, setPresentation] = useState<"prompt" | "bar">("prompt");

  useEffect(() => setMounted(true), []);

  const pathname = location.pathname;
  if (!mounted || pathname.startsWith("/admin")) return null;

  const hasBottomNav = pathname !== "/" && pathname !== "/premium";
  return createPortal(
    presentation === "prompt" ? (
      <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 px-5 py-8 backdrop-blur-sm"
        role="dialog" aria-modal="true" aria-labelledby="support-us-title">
        <section className="relative w-full max-w-sm overflow-hidden rounded-[26px] border border-primary/30 bg-[#090909] px-6 pb-5 pt-7 text-center shadow-[0_20px_90px_rgba(0,0,0,.8),0_0_45px_rgba(255,115,0,.12)]">
          <button type="button" aria-label="Close support notification" onClick={() => setPresentation("bar")}
            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[.04] text-white/65 transition hover:border-primary/40 hover:bg-primary/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/15 to-transparent" />
          <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-2xl font-black italic text-primary shadow-[0_0_28px_rgba(255,115,0,.12)]">D</div>
          <p className="relative mt-5 text-[10px] font-black tracking-[.28em] text-primary">DRAG X COMMUNITY</p>
          <h2 id="support-us-title" className="relative mt-2 text-2xl font-black tracking-tight text-white">SUPPORT US!</h2>
          <p className="relative mx-auto mt-2 max-w-[260px] text-sm leading-6 text-white/60">Join our official channels for updates, announcements and more.</p>
          <div className="relative mt-6"><SocialLinks links={links} /></div>
        </section>
      </div>
    ) : (
      <aside aria-label="Support DRAG X and join our official channels"
        className={`pointer-events-none fixed inset-x-0 z-[1001] px-2 ${hasBottomNav ? "bottom-[calc(78px+env(safe-area-inset-bottom))]" : "bottom-2"}`}>
        <div className="pointer-events-auto mx-auto flex max-w-xl items-center gap-2 rounded-2xl border border-primary/25 bg-[#090909]/95 px-3 py-2 shadow-[0_10px_36px_rgba(0,0,0,.6)] backdrop-blur-xl">
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-black tracking-[.2em] text-primary">SUPPORT US!</p>
            <p className="mt-0.5 truncate text-[10px] text-white/55">Join official channels for more updates</p>
          </div>
          <SocialLinks links={links} compact />
        </div>
      </aside>
    ),
    document.body
  );
}
