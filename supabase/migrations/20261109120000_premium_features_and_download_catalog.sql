-- DRAG X selectable premium features and MediaFire download catalogue.
ALTER TABLE public.payment_settings
  ADD COLUMN IF NOT EXISTS sensitivity_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS file_support_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS file_support_daily_price numeric NOT NULL DEFAULT 0 CHECK (file_support_daily_price >= 0),
  ADD COLUMN IF NOT EXISTS file_support_weekly_price numeric NOT NULL DEFAULT 0 CHECK (file_support_weekly_price >= 0),
  ADD COLUMN IF NOT EXISTS file_support_monthly_price numeric NOT NULL DEFAULT 0 CHECK (file_support_monthly_price >= 0);

ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS features jsonb NOT NULL DEFAULT '{"sensitivity": true, "file_support": false}'::jsonb;

ALTER TABLE public.entitlements
  ADD COLUMN IF NOT EXISTS features jsonb NOT NULL DEFAULT '{"sensitivity": true, "file_support": false}'::jsonb;

-- Sensitivity access must not be granted by a file-only purchase.
CREATE OR REPLACE FUNCTION public.has_active_premium(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.entitlements
    WHERE user_id = _user_id
      AND status = 'ACTIVE'
      AND expires_at > now()
      AND COALESCE((features->>'sensitivity')::boolean, true) = true
  )
$$;

CREATE TABLE IF NOT EXISTS public.download_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 120),
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'FILES',
  version text NOT NULL DEFAULT 'v1',
  size_label text NOT NULL DEFAULT '',
  mediafire_url text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  download_count integer NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT download_catalog_mediafire_url_check CHECK (
    mediafire_url ~* '^https://(www\.)?mediafire\.com/(file|view|download)/'
  )
);

CREATE INDEX IF NOT EXISTS download_catalog_enabled_idx
  ON public.download_catalog(enabled, category, created_at DESC);

ALTER TABLE public.download_catalog ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.download_catalog TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.download_catalog TO authenticated;
GRANT ALL ON public.download_catalog TO service_role;

DROP POLICY IF EXISTS "public can read enabled download catalog" ON public.download_catalog;
CREATE POLICY "public can read enabled download catalog"
  ON public.download_catalog FOR SELECT TO anon, authenticated
  USING (enabled = true OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins manage download catalog" ON public.download_catalog;
CREATE POLICY "admins manage download catalog"
  ON public.download_catalog FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.increment_download_catalog_count(file_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.download_catalog
  SET download_count = download_count + 1, updated_at = now()
  WHERE id = file_id AND enabled = true;
$$;
REVOKE ALL ON FUNCTION public.increment_download_catalog_count(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_download_catalog_count(uuid) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.has_active_premium(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_active_premium(uuid) TO authenticated, service_role;
