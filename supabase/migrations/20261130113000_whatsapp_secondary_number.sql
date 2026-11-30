-- A backup WhatsApp number for checkout, with 07068088755 as the main number.
ALTER TABLE public.payment_settings
  ADD COLUMN IF NOT EXISTS whatsapp_secondary_number text NOT NULL DEFAULT '';
UPDATE public.payment_settings
SET whatsapp_number = '+2347068088755',
    whatsapp_secondary_number = '+2347080378175',
    updated_at = now()
WHERE id = true AND whatsapp_secondary_number = '';
