import { createServerFn } from "@tanstack/react-start";
import { calibrateV3Schema } from "./schemas";

export const runCalibrationV3 = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => calibrateV3Schema.parse(input))
  .handler(async ({ data }) => {
    const { runCalibrationV3: run } = await import("./calibration-v3.server");
    return run({
      device:data.device,
      platform:data.platform,
      ramGb:data.ramGb,
      refreshHz:data.refreshHz,
      smallestWidth:data.smallestWidth,
      dpi:data.dpi,
      resolutionWidth:data.resolutionWidth,
      resolutionHeight:data.resolutionHeight,
      fpsMode:data.fpsMode,
      aimPrecision:data.aimPrecision,
      dragProfile:data.dragProfile ?? null,
      accessKey:data.key,
      sessionToken:data.sessionToken,
      bridgeToken:data.bridgeToken,
      username:data.username,
    });
  });
