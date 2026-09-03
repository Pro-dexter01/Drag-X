CREATE TABLE public.background_music (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  file_url text NOT NULL,
  storage_path text,
  file_type text NOT NULL DEFAULT 'audio/mpeg',
  is_active boolean NOT NULL DEFAULT false,
  volume numeric NOT NULL DEFAULT 0.28,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.background_music TO anon;
GRANT SELECT ON public.background_music TO authenticated;
GRANT ALL ON public.background_music TO service_role;

ALTER TABLE public.background_music ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read background music"
  ON public.background_music FOR SELECT
  USING (true);

CREATE POLICY "Admins manage background music"
  ON public.background_music FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE UNIQUE INDEX background_music_single_active
  ON public.background_music (is_active) WHERE is_active;

CREATE TRIGGER update_background_music_updated_at
  BEFORE UPDATE ON public.background_music
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
