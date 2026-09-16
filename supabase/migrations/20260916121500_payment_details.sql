ALTER TABLE public.payment_settings
  ADD COLUMN IF NOT EXISTS bank_details text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_links text NOT NULL DEFAULT '';
