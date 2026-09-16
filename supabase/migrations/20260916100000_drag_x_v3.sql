-- DRAG X V3: anonymous username identity + current calibration inputs.
CREATE TABLE IF NOT EXISTS public.public_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.public_users ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.public_users TO service_role;
CREATE INDEX IF NOT EXISTS public_users_username_idx ON public.public_users (lower(username));

ALTER TABLE public.calibrations ADD COLUMN IF NOT EXISTS username text;
CREATE INDEX IF NOT EXISTS calibrations_username_idx ON public.calibrations (lower(username));
