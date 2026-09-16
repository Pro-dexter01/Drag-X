ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS allow_admin_registration boolean NOT NULL DEFAULT true;

UPDATE public.app_settings
SET allow_admin_registration = true
WHERE id = true;
