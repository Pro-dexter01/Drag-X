import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Pure CSS wordmark — black + orange only, no image asset, no green. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn(
        "display inline-flex items-center gap-2 text-xl tracking-[0.28em] uppercase select-none",
        className,
      )}
      aria-label="DRAG X"
    >
      <span className="text-foreground [text-shadow:0_0_10px_rgba(255,122,0,0.35)]">DRAG</span>
      <span className="neon-text rounded-sm border border-primary/60 px-1.5 leading-none neon-glow">X</span>
    </Link>
  );
}


export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("panel p-4 sm:p-6", className)}>{children}</div>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="panel p-4">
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
        "display inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 text-sm tracking-widest uppercase transition-all disabled:cursor-not-allowed disabled:opacity-50",
        variant === "solid" &&
          "bg-primary text-primary-foreground shadow-[0_0_28px_-6px_var(--color-neon)] hover:brightness-110",
        variant === "outline" && "neon-border bg-transparent text-primary hover:bg-accent",
        variant === "ghost" && "text-muted-foreground hover:text-primary",
        className,
      )}
    />
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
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
