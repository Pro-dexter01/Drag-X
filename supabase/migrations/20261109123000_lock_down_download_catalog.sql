-- File links must only be readable by admins and users with active File Support.
DROP POLICY IF EXISTS "public can read enabled download catalog" ON public.download_catalog;
CREATE POLICY "file support users and admins can read download catalog"
  ON public.download_catalog FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.entitlements e
      WHERE e.user_id = auth.uid()
        AND e.status = 'ACTIVE'
        AND e.expires_at > now()
        AND COALESCE((e.features->>'file_support')::boolean, false) = true
    )
  );
REVOKE SELECT ON public.download_catalog FROM anon;
GRANT SELECT ON public.download_catalog TO authenticated;
CREATE OR REPLACE FUNCTION public.increment_download_catalog_count(file_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.download_catalog d
  SET download_count = download_count + 1, updated_at = now()
  WHERE d.id = file_id
    AND d.enabled = true
    AND auth.uid() IS NOT NULL
    AND (
      public.has_role(auth.uid(), 'admin')
      OR EXISTS (
        SELECT 1 FROM public.entitlements e
        WHERE e.user_id = auth.uid()
          AND e.status = 'ACTIVE'
          AND e.expires_at > now()
          AND COALESCE((e.features->>'file_support')::boolean, false) = true
      )
    );
$$;
REVOKE ALL ON FUNCTION public.increment_download_catalog_count(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_download_catalog_count(uuid) TO authenticated, service_role;