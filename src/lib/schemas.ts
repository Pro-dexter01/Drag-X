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
  auth_header: z.string().trim().min(1).max(60),
});

export const adminRegisterSchema = z.object({
  displayName: z.string().trim().min(2).max(40),
});

export const uploadSchema = z.object({
  filename: z.string().trim().min(3).max(200),
  content: z.string().max(4_000_000),
});
