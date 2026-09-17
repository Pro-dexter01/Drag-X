import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn("group inline-flex h-11 w-11 select-none items-center justify-center", className)}
      aria-label="DRAG X"
    >
      <svg
        viewBox="0 0 64 64"
        role="img"
        aria-hidden="true"
        className="h-full w-full overflow-visible drop-shadow-[0_0_12px_var(--color-neon)] transition-all duration-300 group-hover:scale-105 group-hover:drop-shadow-[0_0_20px_var(--color-neon)]"
      >
        <defs>
          <linearGradient id="drag-x-icon" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="currentColor" />
            <stop offset="0.5" stopColor="var(--color-neon-soft)" />
            <stop offset="1" stopColor="currentColor" />
          </linearGradient>
        </defs>
        <path
          d="M10 10h18c12.7 0 22 8.7 22 22s-9.3 22-22 22H10V10Zm10 9v26h8c7 0 12-5 12-13s-5-13-12-13h-8Z"
          fill="url(#drag-x-icon)"
        />
        <path
          d="M39 10h11l-8.5 14.2L52 34.5 43.5 49 36 36.2l-7.5 12.8H17l13-22.1L20 10h11l5.5 9.6L39 10Z"
          fill="none"
          stroke="var(--color-neon-soft)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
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
