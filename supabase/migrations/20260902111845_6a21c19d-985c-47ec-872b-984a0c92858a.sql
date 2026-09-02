-- Access keys (subscription without user accounts)
CREATE TABLE public.access_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  plan text NOT NULL DEFAULT 'DAILY',
  duration_hours integer NOT NULL DEFAULT 24,
  status text NOT NULL DEFAULT 'ACTIVE',
  note text,
  max_uses integer NOT NULL DEFAULT 1,
  uses integer NOT NULL DEFAULT 0,
  activated_at timestamptz,
  expires_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.access_keys TO service_role;
ALTER TABLE public.access_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "access_keys_admin_read" ON public.access_keys FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX access_keys_code_idx ON public.access_keys (code);

-- Social media links used by the BYPASS PREMIUM flow
CREATE TABLE public.social_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL,
  label text,
  url text NOT NULL,
  action_text text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.social_links TO anon, authenticated;
GRANT ALL ON public.social_links TO service_role;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "social_links_public_read" ON public.social_links FOR SELECT TO anon, authenticated USING (active = true);

-- Learning database of successful calibration patterns
CREATE TABLE public.device_patterns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  normalized_key text NOT NULL,
  play_style text NOT NULL,
  samples integer NOT NULL DEFAULT 0,
  drs numeric,
  sensitivity jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (normalized_key, play_style)
);
GRANT ALL ON public.device_patterns TO service_role;
ALTER TABLE public.device_patterns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "device_patterns_admin_read" ON public.device_patterns FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Anonymous (key-based) calibrations and feedback
ALTER TABLE public.calibrations ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.calibrations ADD COLUMN IF NOT EXISTS access_key_id uuid;
ALTER TABLE public.calibrations ADD COLUMN IF NOT EXISTS drs numeric;
ALTER TABLE public.feedback ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.feedback ADD COLUMN IF NOT EXISTS access_key_id uuid;

-- Payment methods / bank details managed by the admin
ALTER TABLE public.payment_settings ADD COLUMN IF NOT EXISTS bank_details text NOT NULL DEFAULT '';
ALTER TABLE public.payment_settings ADD COLUMN IF NOT EXISTS payment_links text NOT NULL DEFAULT '';