import { z } from "zod";

export const planSchema = z.enum(["DAILY", "WEEKLY", "MONTHLY"]);

export const playStyleSchema = z.enum([
  "BALANCED",
  "RUSHER",
  "DRAG HEADSHOT",
  "ONE TAP",
  "PVP",
  "LONG RANGE",
]);

export const calibrateSchema = z.object({
  device: z.string().trim().min(2, "Enter your phone model").max(60),
  playStyle: playStyleSchema.default("BALANCED"),
  refinement: z.number().int().min(-3).max(3).default(0),
});

export const feedbackSchema = z.object({
  calibrationId: z.string().uuid(),
  aim: z.enum(["TOO LOW", "GOOD", "TOO HIGH"]).nullable().default(null),
  headshot: z.enum(["WORSE", "SAME", "BETTER"]).nullable().default(null),
  comment: z.string().trim().max(500).nullable().default(null),
});

export const paymentSettingsSchema = z.object({
  currency: z.string().trim().min(1).max(8),
  currency_symbol: z.string().trim().min(1).max(4),
  daily_price: z.number().min(0).max(10_000_000),
  weekly_price: z.number().min(0).max(10_000_000),
  monthly_price: z.number().min(0).max(10_000_000),
  whatsapp_number: z
    .string()
    .trim()
    .max(24)
    .regex(/^[0-9+]*$/, "Digits only, optionally starting with +"),
  payment_instructions: z.string().trim().max(2000),
  purchase_message: z.string().trim().max(1000),
  bank_details: z.string().trim().max(2000).default(""),
  payment_links: z.string().trim().max(2000).default(""),
});

export const appSettingsSchema = z.object({
  site_name: z.string().trim().min(1).max(60),
  tagline: z.string().trim().min(1).max(120),
  engine_version: z.string().trim().min(2).max(16),
  supported_currencies: z.array(z.string().trim().min(1).max(8)).max(12),
  maintenance_mode: z.boolean(),
});

export const mobileApiSchema = z.object({
  api_url: z.string().trim().max(500),
  api_key: z.string().trim().max(300).nullable().default(null),
  auth_header: z.string().trim().min(1).max(60).default("Authorization"),
  auth_method: z.enum(["TOKEN_HEADER", "BEARER_HEADER", "QUERY_PARAM"]).default("TOKEN_HEADER"),
});

export const adminRegisterSchema = z.object({
  displayName: z.string().trim().min(2).max(40),
});

export const uploadSchema = z.object({
  filename: z.string().trim().min(3).max(200),
  content: z.string().min(1, "The file is empty.").max(8_000_000, "File is too large — split it into smaller files."),
});


/* ---------------- DRAG X v2: access keys, social links ---------------- */

export const accessKeyCodeSchema = z
  .string()
  .trim()
  .min(4, "Enter your access key")
  .max(64)
  .transform((v) => v.toUpperCase());

export const testOutcomeSchema = z.enum(["TOO SLOW", "OVERSHOOTS", "PERFECT", "INCONSISTENT"]);
export const testWeaponSchema = z.enum(["M1887", "M1014", "UMP", "DESERT EAGLE"]);

export const weaponTestSchema = z.object({
  weapon: testWeaponSchema,
  outcome: testOutcomeSchema,
});

export const devicePlatformSchema = z.enum(["ANDROID", "IPHONE"]);

export const calibrateV2Schema = z
  .object({
    key: accessKeyCodeSchema,
    device: z.string().trim().min(2, "Enter your phone model").max(60),
    platform: devicePlatformSchema,
    playStyle: playStyleSchema.default("BALANCED"),
    fingers: z.number().int().min(1).max(6).default(4),
    fps: z.string().trim().max(24).nullable().default(null),
    aimPrecision: z.string().trim().max(24).nullable().default(null),
    smallestWidth: z.number().int().min(200).max(1200).nullable().default(null),
    tests: z.array(weaponTestSchema).max(4).default([]),
    refinement: z.number().int().min(-3).max(3).default(0),
  })
  .superRefine((data, ctx) => {
    if (data.platform === "ANDROID" && data.smallestWidth === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["smallestWidth"],
        message: "Enter your Android smallest width (DPI).",
      });
    }
  })
  .transform((data) => ({
    ...data,
    smallestWidth: data.platform === "ANDROID" ? data.smallestWidth : null,
  }));

export const keyFeedbackSchema = z.object({
  key: accessKeyCodeSchema,
  calibrationId: z.string().uuid(),
  aim: z.enum(["TOO LOW", "GOOD", "TOO HIGH"]).nullable().default(null),
  headshot: z.enum(["WORSE", "SAME", "BETTER"]).nullable().default(null),
  comment: z.string().trim().max(500).nullable().default(null),
});

export const accessKeyCreateSchema = z.object({
  code: z.string().trim().max(64).optional(),
  plan: z.enum(["DAILY", "WEEKLY", "MONTHLY", "CUSTOM"]).default("DAILY"),
  durationHours: z.number().int().min(1).max(24 * 365).default(24),
  maxUses: z.number().int().min(1).max(10000).default(1),
  note: z.string().trim().max(200).nullable().default(null),
  quantity: z.number().int().min(1).max(50).default(1),
});

export const accessKeyUpdateSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(["CANCEL", "REACTIVATE", "DELETE", "EXTEND"]),
  extendHours: z.number().int().min(1).max(24 * 365).optional(),
});

export const SOCIAL_PLATFORMS = [
  "WHATSAPP",
  "TELEGRAM",
  "YOUTUBE",
  "TIKTOK",
  "INSTAGRAM",
  "FACEBOOK",
  "X",
  "DISCORD",
  "WEBSITE",
  "OTHER",
] as const;

export const socialLinkSchema = z.object({
  id: z.string().uuid().optional(),
  platform: z.enum(SOCIAL_PLATFORMS),
  label: z.string().trim().max(60).nullable().default(null),
  url: z.string().trim().url("Enter a valid link").max(500),
  action_text: z.string().trim().max(40).nullable().default(null),
  active: z.boolean().default(true),
  sort_order: z.number().int().min(0).max(999).default(0),
});
