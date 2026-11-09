import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type PublicPricing = {
  currency: string;
  currency_symbol: string;
  daily_price: number;\n  weekly_price: number;
  monthly_price: number;\n  sensitivity_enabled: boolean;\n  file_support_enabled: boolean;\n  file_support_daily_price: number;\n  file_support_weekly_price: number;\n  file_support_monthly_price: number;
  payment_instructions: string;
  bank_details: string;
  payment_links: string;
};

export type PublicApp = { site_name: string; tagline: string; maintenance_mode: boolean; bypass_premium_enabled: boolean; free_trial_enabled: boolean; free_trial_limit: number };

export const publicConfigQuery = queryOptions({
  queryKey: ["public-config"],
  queryFn: async (): Promise<{ pricing: PublicPricing; app: PublicApp }> => {
    const [{ data: pay }, { data: app }] = await Promise.all([
      supabase.from("payment_settings").select("currency, currency_symbol, daily_price, weekly_price, monthly_price, sensitivity_enabled, file_support_enabled, file_support_daily_price, file_support_weekly_price, file_support_monthly_price, payment_instructions, bank_details, payment_links").eq("id", true).single(),
      (supabase.from("app_settings") as any).select("site_name, tagline, maintenance_mode, bypass_premium_enabled, free_trial_enabled, free_trial_limit").eq("id", true).single(),
    ]);
    return {
      pricing: {
        currency: pay?.currency ?? "NGN",
        currency_symbol: pay?.currency_symbol ?? "₦",
        daily_price: Number(pay?.daily_price ?? 500),\n        weekly_price: Number(pay?.weekly_price ?? 2000),
        monthly_price: Number(pay?.monthly_price ?? 5000),\n        sensitivity_enabled: pay?.sensitivity_enabled ?? true,\n        file_support_enabled: pay?.file_support_enabled ?? true,\n        file_support_daily_price: Number(pay?.file_support_daily_price ?? 0),\n        file_support_weekly_price: Number(pay?.file_support_weekly_price ?? 0),\n        file_support_monthly_price: Number(pay?.file_support_monthly_price ?? 0),
        payment_instructions: pay?.payment_instructions ?? "",
        bank_details: pay?.bank_details ?? "",
        payment_links: pay?.payment_links ?? "",
      },
      app: {
        site_name: app?.site_name ?? "DRAG X",
        tagline: app?.tagline ?? "PRECISION SENSITIVITY CALIBRATION",
        maintenance_mode: app?.maintenance_mode ?? false,
        bypass_premium_enabled: Boolean(app?.bypass_premium_enabled),
        free_trial_enabled: Boolean(app?.free_trial_enabled),
        free_trial_limit: Math.max(0, Number(app?.free_trial_limit ?? 1)),
      },
    };
  },
  staleTime: 30_000,
});

export const PLANS = [
  { id: "WEEKLY" as const, label: "WEEKLY", duration: "7 DAYS", field: "weekly_price" as const },
  { id: "MONTHLY" as const, label: "MONTHLY", duration: "30 DAYS", field: "monthly_price" as const },
];

export function formatPrice(p: PublicPricing, field: "daily_price" | "weekly_price" | "monthly_price" | "file_support_daily_price" | "file_support_weekly_price" | "file_support_monthly_price") { return `${p.currency_symbol}${Number(p[field]).toLocaleString()}`; }

export type PublicSocialLink = { id: string; platform: string; label: string | null; url: string; action_text: string | null };

export const socialLinksQuery = queryOptions({
  queryKey: ["social-links"],
  queryFn: async (): Promise<PublicSocialLink[]> => {
    const { data } = await supabase.from("social_links").select("id, platform, label, url, action_text").eq("active", true).order("sort_order", { ascending: true });
    return (data ?? []) as PublicSocialLink[];
  },
  staleTime: 30_000,
});
