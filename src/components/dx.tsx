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
      <img
        src="data:image/jpeg;base64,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"
        alt=""
        aria-hidden="true"
        className="h-10 w-14 shrink-0 object-contain transition-transform duration-300 group-hover:scale-105"
      />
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
