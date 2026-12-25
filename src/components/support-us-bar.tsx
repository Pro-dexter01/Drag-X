import { ArrowRight, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { socialLinksQuery } from "@/lib/public-config";
import { SantaHat } from "@/components/holiday-decorations";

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
  return <img src={`https://cdn.simpleicons.org/${icon.slug}/${icon.color}`} alt="" aria-hidden="true" className="h-5 w-5 object-contain" loading="lazy" decoding="async" />;
}

function SocialLinks({ links }: { links: any[] }) {
  const colors: Record<string, string> = {
    WHATSAPP: "#25D366", TIKTOK: "#ffffff", INSTAGRAM: "#E4405F",
    YOUTUBE: "#FF0033", FACEBOOK: "#1877F2", TELEGRAM: "#229ED9",
    X: "#ffffff", DISCORD: "#5865F2",
  };
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      {links.map((item) => {
        const platform = item.platform.toUpperCase();
        return (
          <a key={item.id} href={item.url} target="_blank" rel="noreferrer"
            aria-label={item.label || platform} title={item.label || platform}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[.04] transition hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/10"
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
  const [dismissed, setDismissed] = useState(false);
  const [showChannels, setShowChannels] = useState(false);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem("dragx.community.dismissed") === "true");
    } catch {}
    setMounted(true);
  }, []);

  const pathname = location.pathname;
  if (!mounted || dismissed || pathname.startsWith("/admin")) return null;

  return createPortal(
    <div
      role="region"
      aria-label="DRAG X community notification"
      style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "calc(100% - 2.5rem)", maxWidth: "420px", zIndex: 2147483000, pointerEvents: "none" }}
    >
      <section className="pointer-events-auto relative w-full max-w-[420px] overflow-hidden rounded-2xl border border-primary/25 bg-[#080808]/95 px-5 pb-5 pt-5 text-center shadow-[0_18px_65px_rgba(0,0,0,.72),0_0_35px_rgba(255,115,0,.10)] backdrop-blur-2xl sm:px-7 sm:pb-6 sm:pt-6">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-primary/[.13] via-primary/[.04] to-transparent" />
        <button type="button" onClick={() => setDismissed(true)} aria-label="Close support notification"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-white/45 transition hover:bg-white/[.07] hover:text-white">
          <X className="h-5 w-5" />
        </button>

        <div className="relative mx-auto flex h-[76px] w-[76px] items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-2xl" />
          <img src="/drag-x-logo.webp" alt="DRAG X" className="relative h-[70px] w-[70px] object-contain drop-shadow-[0_0_18px_rgba(255,115,0,.45)]" />
          <SantaHat className="left-[36px] top-[2px] h-9 w-10" />
        </div>

        <p className="relative mt-3 text-[10px] font-black tracking-[.28em] text-primary">DRAG X COMMUNITY</p>
        <h2 id="support-us-title" className="relative mt-3 text-[21px] font-black leading-tight tracking-[-.04em] text-white sm:text-[24px]">
          Stay connected with DRAG X.
        </h2>
        <p className="relative mx-auto mt-3 max-w-[330px] text-sm leading-6 text-white/55">
          Get the latest updates, announcements, tips and community news from our official channels.
        </p>

        <button type="button" onClick={() => setShowChannels((value) => !value)}
          className="relative mt-5 flex h-[50px] w-full items-center justify-center gap-3 rounded-xl bg-primary px-5 text-[13px] font-black tracking-[.12em] text-black shadow-[0_7px_28px_rgba(255,115,0,.2)] transition hover:brightness-110 active:scale-[.985]">
          {showChannels ? "HIDE CHANNELS" : "JOIN OUR COMMUNITY"}
          <ArrowRight className={`h-5 w-5 transition-transform ${showChannels ? "rotate-90" : ""}`} />
        </button>

        <button
          type="button"
          onClick={() => {
            try {
              localStorage.setItem("dragx.community.dismissed", "true");
            } catch {}
            setDismissed(true);
          }}
          className="relative mt-3 text-xs font-semibold text-red-400 transition hover:text-red-300"
        >
          Don&apos;t show again
        </button>

        {showChannels && (
          <div className="relative mt-5 border-t border-white/[.08] pt-5">
            <p className="mb-4 text-[10px] font-bold tracking-[.2em] text-white/45">FOLLOW OUR OFFICIAL CHANNELS</p>
            {links.length > 0 ? <SocialLinks links={links} /> : (
              <p className="text-xs text-white/45">Official community links are currently unavailable.</p>
            )}
          </div>
        )}
      </section>
    </div>,
    document.body
  );
}
