import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Music, Volume2, VolumeX } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { getActiveMusic } from "@/lib/music.functions";
import { useI18n } from "@/lib/i18n";

const MUTE_KEY = "dragx_music_muted";

type AudioCtx = {
  hasTrack: boolean;
  playing: boolean;
  muted: boolean;
  toggleMute: () => void;
};

const Ctx = createContext<AudioCtx | null>(null);

/**
 * One global background-music player for the whole platform.
 * The <audio> element lives at the root, so route changes never restart it.
 */
export function AudioProvider({ children }: { children: ReactNode }) {
  const fetchTrack = useServerFn(getActiveMusic);
  const { data: track } = useQuery({
    queryKey: ["active-music"],
    queryFn: () => fetchTrack({}),
    staleTime: 5 * 60_000,
    retry: false,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setMuted(window.localStorage.getItem(MUTE_KEY) === "1");
    setReady(true);
  }, []);

  // Create the single audio element once a track exists.
  useEffect(() => {
    if (!ready || !track?.url) return;
    let el = audioRef.current;
    if (!el) {
      el = new Audio();
      el.loop = true;
      el.preload = "auto";
      audioRef.current = el;
    }
    if (el.src !== track.url) {
      el.src = track.url;
      el.load();
    }
    el.volume = track.volume ?? 0.28;
    el.muted = muted;
    return () => {};
  }, [ready, track?.url, track?.volume, muted]);

  const tryPlay = useCallback(() => {
    const el = audioRef.current;
    if (!el || muted) return;
    el.play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  }, [muted]);

  // Browsers block autoplay until the user interacts: start on the first gesture.
  useEffect(() => {
    if (!track?.url || muted) return;
    tryPlay();
    const onGesture = () => tryPlay();
    const opts = { passive: true } as AddEventListenerOptions;
    window.addEventListener("pointerdown", onGesture, opts);
    window.addEventListener("keydown", onGesture, opts);
    window.addEventListener("touchstart", onGesture, opts);
    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
      window.removeEventListener("touchstart", onGesture);
    };
  }, [track?.url, muted, tryPlay]);

  useEffect(() => () => audioRef.current?.pause(), []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      window.localStorage.setItem(MUTE_KEY, next ? "1" : "0");
      const el = audioRef.current;
      if (el) {
        el.muted = next;
        if (next) {
          el.pause();
          setPlaying(false);
        } else {
          el.play()
            .then(() => setPlaying(true))
            .catch(() => setPlaying(false));
        }
      }
      return next;
    });
  }, []);

  const value = useMemo<AudioCtx>(
    () => ({ hasTrack: Boolean(track?.url), playing, muted, toggleMute }),
    [track?.url, playing, muted, toggleMute],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <MusicControl />
    </Ctx.Provider>
  );
}

export function useBackgroundAudio() {
  return useContext(Ctx);
}

/** Small, unobtrusive control in the bottom-left corner. */
function MusicControl() {
  const ctx = useContext(Ctx);
  const { t } = useI18n();
  if (!ctx?.hasTrack) return null;

  const needsGesture = !ctx.playing && !ctx.muted;
  const label = needsGesture ? t("audio.enable") : ctx.muted ? t("audio.unmute") : t("audio.mute");

  return (
    <button
      type="button"
      onClick={ctx.toggleMute}
      aria-label={label}
      title={label}
      className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-primary/50 bg-card/90 px-3 py-2 text-[10px] tracking-widest text-muted-foreground uppercase backdrop-blur transition-colors hover:text-primary neon-hover"
    >
      {needsGesture ? (
        <Music className="h-4 w-4 text-primary" />
      ) : ctx.muted ? (
        <VolumeX className="h-4 w-4" />
      ) : (
        <Volume2 className="h-4 w-4 text-primary" />
      )}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
