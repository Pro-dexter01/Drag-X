import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { calibrateV3Schema } from "./schemas";

export const runCalibrationV3 = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => calibrateV3Schema.parse(input))
  .handler(async ({ data }) => {
    const { runCalibrationV3: run } = await import("./calibration-v3.server");
    return run({ device:data.device, platform:data.platform, ramGb:data.ramGb, refreshHz:data.refreshHz, accessKey:data.key });
  });
