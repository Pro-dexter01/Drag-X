import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Logo({ className, showName = true }: { className?: string; showName?: boolean }) {
  return (
    <Link
      to="/"
      className={cn("group inline-flex items-center gap-3 select-none", className)}
      aria-label="DragX"
    >
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/8 shadow-[0_0_28px_-10px_var(--color-neon)] transition-all duration-300 group-hover:border-primary/60 group-hover:shadow-[0_0_34px_-8px_var(--color-neon)]">
        <span className="absolute inset-1 rounded-[9px] border border-primary/15" />
        <svg viewBox="0 0 44 44" aria-hidden="true" className="relative h-7 w-7 overflow-visible">
          <defs>
            <linearGradient id="dragx-logo-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff4d00" />
              <stop offset="0.55" stopColor="#ff8a00" />
              <stop offset="1" stopColor="#ffd166" />
            </linearGradient>
            <filter id="dragx-logo-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="1.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path d="M5 12 L17 13 L22 18 L27 13 L39 12 L29 22 L37 31 L26 30 L22 26 L18 30 L7 31 L15 22 Z" fill="url(#dragx-logo-gradient)" filter="url(#dragx-logo-glow)" />
          <path d="M10 11 Q22 3 34 10" fill="none" stroke="url(#dragx-logo-gradient)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      {showName ? (
        <span className="leading-none">
          <span className="block text-[9px] font-semibold tracking-[0.32em] text-muted-foreground uppercase">Sensitivity Engine</span>
          <span className="display mt-1 block text-[25px] font-black tracking-[0.08em] text-foreground">
            D<span className="text-[18px] font-extrabold tracking-[0.02em]">rag</span><span className="text-primary text-[29px] font-black tracking-[-0.02em]">X</span>
          </span>
        </span>
      ) : null}
    </Link>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("panel p-4 sm:p-6", className)}>{children}</div>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="panel p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_40px_-24px_var(--color-neon)]">
      <p className="text-xs tracking-widest text-muted-foreground">{label}</p>
      <p className="display mt-2 text-2xl neon-text">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "solid" | "outline" | "ghost" };

export function NeonButton({ className, variant = "solid", ...props }: BtnProps) {
  return (
    <button
      {...props}
      className={cn(
        "display inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 text-sm tracking-widest uppercase transition-all duration-150 active:translate-y-0.5 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50",
        variant === "solid" &&
          "bg-linear-to-r from-primary to-[var(--color-neon-soft)] text-primary-foreground shadow-[0_0_28px_-6px_var(--color-neon)] hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_10px_34px_-10px_var(--color-neon)]",
        variant === "outline" &&
          "neon-border bg-transparent text-primary hover:-translate-y-0.5 hover:bg-accent hover:shadow-[0_10px_34px_-14px_var(--color-neon)]",
        variant === "ghost" && "text-muted-foreground hover:-translate-y-0.5 hover:text-primary",
        className,
      )}
    />
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-xs tracking-widest text-muted-foreground uppercase">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint ? <span className="mt-1 block text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "w-full rounded-md border border-border bg-input/40 px-3 py-2.5 text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-primary focus:ring-1 focus:ring-ring";

export function Badge({ children, tone = "neon" }: { children: ReactNode; tone?: "neon" | "muted" | "warn" }) {
  return (
    <span
      className={cn(
        "inline-block rounded px-2 py-0.5 text-[11px] tracking-widest uppercase",
        tone === "neon" && "neon-border text-primary",
        tone === "muted" && "border border-border text-muted-foreground",
        tone === "warn" && "border border-destructive/60 text-destructive",
      )}
    >
      {children}
    </span>
  );
}

export function Countdown({ ms }: { ms: number }) {
  const clamped = Math.max(0, ms);
  const s = Math.floor(clamped / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <span className="font-mono neon-text">
      {d > 0 ? `${d}d ` : ""}
      {pad(h)}:{pad(m)}:{pad(sec)}
    </span>
  );
}
