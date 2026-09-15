type Props = { variant?: "orange" | "deep" };

/**
 * DRAG X ambient background.
 *
 * Premium void-black surface with controlled luminous orange glows, a subtle
 * perspective grid and a faint vignette. Pure CSS (no canvas / rAF loop) so it
 * is cheap on low-end phones and respects the brand's "minimal unnecessary
 * animation" direction. Replaces the old Matrix falling-code effect.
 */
export function DXBackground({ variant = "orange" }: Props) {
  const glow =
    variant === "deep"
      ? "rgba(217, 95, 0, 0.16)"
      : "rgba(255, 122, 0, 0.20)";
  const glowSoft =
    variant === "deep"
      ? "rgba(255, 149, 0, 0.08)"
      : "rgba(255, 149, 0, 0.12)";

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background" aria-hidden="true">
      {/* Primary luminous glow anchored to the top */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(90% 60% at 50% -10%, ${glow} 0%, transparent 60%)`,
        }}
      />
      {/* Secondary offset glow for depth */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(60% 50% at 85% 20%, ${glowSoft} 0%, transparent 55%)`,
        }}
      />
      {/* Subtle perspective grid */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,122,0,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,122,0,0.06) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(circle at 50% 0%, black 0%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(circle at 50% 0%, black 0%, transparent 75%)",
        }}
      />
      {/* Vignette to keep edges deep black and content legible */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 0%, transparent 30%, rgba(0,0,0,0.85) 100%)",
        }}
      />
    </div>
  );
}
