import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type PublicPricing = {
  currency: string;
  currency_symbol: string;
  daily_price: number;
  weekly_price: number;
  monthly_price: number;
  payment_instructions: string;
  bank_details: string;
  payment_links: string;
  whatsapp_number: string;
  purchase_message: string;
  whatsapp_configured: boolean;
};

export type PublicApp = { site_name: string; tagline: string; maintenance_mode: boolean; bypass_premium_enabled: boolean };

export const publicConfigQuery = queryOptions({
  queryKey: ["public-config"],
  queryFn: async (): Promise<{ pricing: PublicPricing; app: PublicApp }> => {
    const [{ data: pay }, { data: app }] = await Promise.all([
      supabase.from("payment_settings").select("currency, currency_symbol, daily_price, weekly_price, monthly_price, payment_instructions, bank_details, payment_links, whatsapp_number, purchase_message").eq("id", true).single(),
      supabase.from("app_settings").select("site_name, tagline, maintenance_mode, bypass_premium_enabled").eq("id", true).single(),
    ]);
    return {
      pricing: {
        currency: pay?.currency ?? "NGN",
        currency_symbol: pay?.currency_symbol ?? "₦",
        daily_price: Number(pay?.daily_price ?? 0),
        weekly_price: Number(pay?.weekly_price ?? 0),
        monthly_price: Number(pay?.monthly_price ?? 0),
        payment_instructions: pay?.payment_instructions ?? "",
        bank_details: pay?.bank_details ?? "",
        payment_links: pay?.payment_links ?? "",
        whatsapp_number: String(pay?.whatsapp_number ?? "").replace(/\D/g, ""),
        purchase_message: String(pay?.purchase_message ?? "DRAG X — I want the {plan} premium plan ({price}). Please send my payment instructions."),
        whatsapp_configured: String(pay?.whatsapp_number ?? "").replace(/\D/g, "").length > 5,
      },
      app: {
        site_name: app?.site_name ?? "DRAG X",
        tagline: app?.tagline ?? "PRECISION SENSITIVITY CALIBRATION",
        maintenance_mode: app?.maintenance_mode ?? false,
        bypass_premium_enabled: Boolean(app?.bypass_premium_enabled),
      },
    };
  },
  staleTime: 30_000,
});

export const PLANS = [
  { id: "DAILY" as const, label: "DAILY", duration: "24 HOURS", field: "daily_price" as const },
  { id: "WEEKLY" as const, label: "WEEKLY", duration: "7 DAYS", field: "weekly_price" as const },
  { id: "MONTHLY" as const, label: "MONTHLY", duration: "30 DAYS", field: "monthly_price" as const },
];

export function formatPrice(p: PublicPricing, field: "daily_price" | "weekly_price" | "monthly_price") { return `${p.currency_symbol}${Number(p[field]).toLocaleString()}`; }

export type PublicSocialLink = { id: string; platform: string; label: string | null; url: string; action_text: string | null };

export const socialLinksQuery = queryOptions({
  queryKey: ["social-links"],
  queryFn: async (): Promise<PublicSocialLink[]> => {
    const { data } = await supabase.from("social_links").select("id, platform, label, url, action_text").eq("active", true).order("sort_order", { ascending: true });
    return (data ?? []) as PublicSocialLink[];
  },
  staleTime: 30_000,
});
