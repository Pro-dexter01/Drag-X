import type { DeviceProfile } from "./engine-v3";

/**
 * GFX Overdrive extraction notes used as model knowledge, not as a runtime dependency.
 *
 * Static inspection of GFX Overdrive 0.1 exposed Android-side concepts around:
 * - refresh-rate modes (60/90/120)
 * - system touch sensitivity / pointer speed
 * - touch pressure scale
 * - thermal state / thermal bypass controls
 * - FPS selection
 *
 * Drag X does NOT execute those optimization commands. We use the safe, observable
 * concepts as calibration signals and keep the original APK out of the runtime path.
 */
export type GfxDerivedProfile = {
  displayResponseClass: "LOW" | "BALANCED" | "HIGH";
  stabilityClass: "COOL" | "STABLE" | "THERMALLY_LIMITED" | "UNKNOWN";
  responseFactor: number;
  notes: string[];
};

export function deriveGfxKnowledge(
  profile: DeviceProfile,
  densityDpi: number | null,
  thermalStatusName: string | null,
  thermalHeadroom: number | null,
): GfxDerivedProfile {
  const refresh = profile.refresh_hz ?? 60;
  const density = densityDpi ?? 0;

  const responseFactor = Math.max(
    0.82,
    Math.min(1.18, 0.94 + (refresh - 60) * 0.0015 + (density ? Math.min(120, Math.abs(density - 420)) * 0.00015 : 0)),
  );

  const displayResponseClass = refresh >= 120 ? "HIGH" : refresh >= 90 ? "BALANCED" : "LOW";

  let stabilityClass: GfxDerivedProfile["stabilityClass"] = "UNKNOWN";
  if (thermalStatusName) {
    const t = thermalStatusName.toUpperCase();
    if (t === "SEVERE" || t === "CRITICAL" || t === "EMERGENCY" || t === "SHUTDOWN") stabilityClass = "THERMALLY_LIMITED";
    else if (t === "LIGHT" || t === "MODERATE") stabilityClass = "STABLE";
    else if (t === "NONE") stabilityClass = "COOL";
  }
  if (thermalHeadroom !== null && Number.isFinite(thermalHeadroom)) {
    if (thermalHeadroom < 0.25) stabilityClass = "THERMALLY_LIMITED";
    else if (thermalHeadroom >= 0.75 && stabilityClass === "UNKNOWN") stabilityClass = "COOL";
  }

  const notes = [
    `GFX-derived display response model: ${displayResponseClass.toLowerCase()}.`,
    "Refresh-rate and display-response signals are treated as calibration inputs, not device-control commands.",
  ];
  if (thermalStatusName) notes.push(`Android thermal state observed: ${thermalStatusName}.`);
  if (thermalHeadroom !== null) notes.push(`Android thermal headroom observed: ${thermalHeadroom}.`);

  return { displayResponseClass, stabilityClass, responseFactor, notes };
}
