import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

const HOLIDAY_END = Date.UTC(2027, 0, 2);

function useHolidayActive() {
  const [active, setActive] = useState(() => Date.now() < HOLIDAY_END);

  useEffect(() => {
    const remaining = HOLIDAY_END - Date.now();
    if (remaining <= 0) {
      setActive(false);
      return;
    }
    const timer = window.setTimeout(() => setActive(false), remaining);
    return () => window.clearTimeout(timer);
  }, []);

  return active;
}

export function SantaHat({ className = "" }: { className?: string }) {
  const active = useHolidayActive();
  if (!active) return null;

  return (
    <svg className={`dx-santa-hat pointer-events-none absolute z-10 h-10 w-12 drop-shadow-[0_2px_5px_rgba(0,0,0,.55)] ${className}`} viewBox="0 0 68 54" fill="none" aria-hidden="true">
      <path d="M7 34C17 27 21 13 39 7C48 4 56 8 59 14C51 16 49 22 54 29C43 35 25 40 9 42L7 34Z" fill="#D71920" />
      <path d="M20 26C29 16 39 10 48 10" stroke="#F44747" strokeWidth="3" strokeLinecap="round" opacity=".75" />
      <path d="M6 34C22 31 44 27 59 30C64 31 65 36 62 40C45 37 25 43 9 45C4 43 3 38 6 34Z" fill="#F7F3EC" />
      <path d="M8 37C23 34 44 31 60 33" stroke="#D9D4CD" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
      <circle cx="59" cy="13" r="6" fill="#F7F3EC" />
      <circle cx="59" cy="13" r="2.2" fill="#FFF" />
    </svg>
  );
}

const flakes = Array.from({ length: 42 }, (_, index) => {
  const seed = index + 1;
  return {
    left: (seed * 37 + 9) % 100,
    delay: -((seed * 3) % 18),
    duration: 16 + ((seed * 7) % 13),
    drift: ((seed * 29) % 75) - 37,
    size: 10 + ((seed * 5) % 6),
    opacity: 0.48 + ((seed * 7) % 4) * 0.12,
  };
});

export function HolidaySnowfall() {
  const active = useHolidayActive();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!active || !mounted) return null;

  return createPortal(
    <div className="dx-snowfall pointer-events-none fixed inset-0 z-[2147482000] overflow-hidden select-none" aria-hidden="true">
      {flakes.map((flake, index) => (
        <span
          key={index}
          className="dx-snowflake absolute -top-8 text-white"
          style={{
            left: `${flake.left}%`,
            animationDelay: `${flake.delay}s`,
            animationDuration: `${flake.duration}s`,
            fontSize: `${flake.size}px`,
            opacity: flake.opacity,
            "--dx-snow-drift": `${flake.drift}px`,
          } as CSSProperties}
        >
          ❄
        </span>
      ))}
    </div>,
    document.body
  );
}
