import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Logo({ className, showName = true }: { className?: string; showName?: boolean }) {
  return (
    <Link
      to="/"
      className={cn("group inline-flex items-center gap-2.5 select-none", className)}
      aria-label="DragX"
    >
      <svg
        viewBox="0 0 72 72"
        aria-hidden="true"
        className="h-11 w-11 shrink-0 overflow-visible transition-transform duration-300 group-hover:scale-105"
      >
        <defs>
          <linearGradient id="dx-logo-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff4d00" />
            <stop offset="0.5" stopColor="#ff8a00" />
            <stop offset="1" stopColor="#ffd166" />
          </linearGradient>
          <filter id="dx-logo-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d="M8 23 L27 24 L36 33 L45 24 L64 23 L49 38 L61 51 L43 49 L36 42 L29 49 L11 51 L23 38 Z"
          fill="url(#dx-logo-gradient)"
          filter="url(#dx-logo-glow)"
        />
        <path
          d="M17 20 Q36 5 57 17 Q66 22 64 35 Q62 51 43 57 Q24 62 10 51"
          fill="none"
          stroke="url(#dx-logo-gradient)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M16 21 L28 22 M56 17 L62 21"
          stroke="#ffd166"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity=".9"
        />
      </svg>
      {showName ? (
        <span className="display flex items-baseline text-foreground font-black tracking-[0.04em]">
          <span className="text-[25px] leading-none">D</span>
          <span className="text-[17px] font-extrabold leading-none tracking-[0.01em]">ʀᴀɢ</span>
          <span className="text-[25px] leading-none text-primary">X</span>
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
