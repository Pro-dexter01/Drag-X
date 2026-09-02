import { useEffect, useRef } from "react";

type Props = { variant?: "orange" | "deep" };

const CHARS = "01ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ<>[]{}/\\|=+*#$%&ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/**
 * Dense, continuous Matrix rain. Many independent streams with varying
 * position, speed, length, density, opacity, delay and characters.
 * Canvas based, DPR-aware and throttled on low-end devices.
 */
export function MatrixRain({ variant = "orange" }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cores = navigator.hardwareConcurrency ?? 4;
    const lowEnd = cores <= 4 || window.innerWidth < 480;
    const dpr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 2);
    const fontSize = lowEnd ? 13 : 15;
    const targetFps = reduce ? 12 : lowEnd ? 26 : 44;

    // DRAG X brand rain: bright orange head, medium orange body, dark orange trail.
    const hue =
      variant === "deep"
        ? { head: "#FFB35C", body: "#D95F00", dim: "#4a2200" }
        : { head: "#FF9500", body: "#FF7A00", dim: "#5a2c00" };

    type Stream = { x: number; y: number; speed: number; len: number; alpha: number; chars: string[] };
    let streams: Stream[] = [];
    let w = 0;
    let h = 0;

    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    function build() {
      w = canvas!.clientWidth;
      h = canvas!.clientHeight;
      canvas!.width = Math.floor(w * dpr);
      canvas!.height = Math.floor(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.font = `${fontSize}px "Share Tech Mono", monospace`;
      ctx!.textBaseline = "top";

      const columns = Math.floor(w / (fontSize * 0.82));
      const density = lowEnd ? 0.72 : 1;
      const count = Math.max(18, Math.floor(columns * density));
      streams = Array.from({ length: count }, (_, i) => {
        const len = Math.floor(rand(8, 34));
        return {
          x: (i / count) * w + rand(-4, 4),
          y: rand(-h * 1.4, h),
          speed: rand(28, 130),
          len,
          alpha: rand(0.25, 1),
          chars: Array.from({ length: len }, () => CHARS[Math.floor(Math.random() * CHARS.length)]!),
        };
      });
      ctx!.fillStyle = "#000";
      ctx!.fillRect(0, 0, w, h);
    }

    build();

    let raf = 0;
    let last = 0;
    let frame = 0;

    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 1000 / targetFps) return;
      const dt = Math.min((t - last) / 1000, 0.1);
      last = t;
      frame++;

      ctx.fillStyle = "rgba(0,0,0,0.13)";
      ctx.fillRect(0, 0, w, h);

      for (const s of streams) {
        s.y += s.speed * dt;
        if (s.y - s.len * fontSize > h) {
          s.y = rand(-h * 0.6, -fontSize);
          s.x = rand(0, w);
          s.speed = rand(28, 130);
          s.alpha = rand(0.25, 1);
        }
        if (frame % 4 === 0) {
          const i = Math.floor(Math.random() * s.chars.length);
          s.chars[i] = CHARS[Math.floor(Math.random() * CHARS.length)]!;
        }
        for (let i = 0; i < s.len; i++) {
          const y = s.y - i * fontSize;
          if (y < -fontSize || y > h) continue;
          const fade = 1 - i / s.len;
          ctx.globalAlpha = Math.min(1, fade * s.alpha);
          ctx.fillStyle = i === 0 ? hue.head : fade > 0.55 ? hue.body : hue.dim;
          ctx.shadowColor = i === 0 ? hue.head : "transparent";
          ctx.shadowBlur = i === 0 ? 10 : 0;
          ctx.fillText(s.chars[i]!, s.x, y);
        }
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    };

    raf = requestAnimationFrame(draw);
    const onResize = () => build();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [variant]);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
      <canvas ref={ref} className="h-full w-full" />
      <div className="absolute inset-0 bg-background/72" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 80% at 50% 0%, transparent 20%, rgba(0,0,0,0.75) 100%)",
        }}
      />
    </div>
  );
}
