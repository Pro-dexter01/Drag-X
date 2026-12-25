import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Logo({ className, showName = true }: { className?: string; showName?: boolean }) {
  const [showHolidayHat, setShowHolidayHat] = useState(() => Date.now() < Date.UTC(2027, 0, 2));
  useEffect(() => {
    const remaining = Date.UTC(2027, 0, 2) - Date.now();
    if (remaining <= 0) {
      setShowHolidayHat(false);
      return;
    }
    const timer = window.setTimeout(() => setShowHolidayHat(false), remaining);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <Link
      to="/"
      className={cn("group inline-flex items-center gap-0 select-none", className)}
      aria-label="DragX"
    >
      <span className="relative inline-block h-20 w-28 shrink-0 transition-transform duration-300 group-hover:scale-105">
        <img src="/drag-x-logo.webp?v=6" alt="" aria-hidden="true" className="h-full w-full object-contain" />
        {showHolidayHat ? (
          <svg className="dx-santa-hat pointer-events-none absolute left-[42px] top-0 z-10 h-10 w-12 drop-shadow-[0_2px_5px_rgba(0,0,0,.55)]" viewBox="0 0 68 54" fill="none" aria-hidden="true">
            <path d="M7 34C17 27 21 13 39 7C48 4 56 8 59 14C51 16 49 22 54 29C43 35 25 40 9 42L7 34Z" fill="#D71920" />
            <path d="M20 26C29 16 39 10 48 10" stroke="#F44747" strokeWidth="3" strokeLinecap="round" opacity=".75" />
            <path d="M6 34C22 31 44 27 59 30C64 31 65 36 62 40C45 37 25 43 9 45C4 43 3 38 6 34Z" fill="#F7F3EC" />
            <path d="M8 37C23 34 44 31 60 33" stroke="#D9D4CD" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
            <circle cx="59" cy="13" r="6" fill="#F7F3EC" />
            <circle cx="59" cy="13" r="2.2" fill="#FFF" />
          </svg>
        ) : null}
      </span>
      {showName ? (
        <span className="display -ml-1 flex items-baseline text-foreground font-black tracking-[0.04em]">
          <span className="text-[32px] leading-none">D</span>
          <span className="text-[22px] font-extrabold leading-none tracking-[0.01em]">ʀᴀɢ</span>
          <span className="text-[32px] leading-none text-primary">X</span>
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
