-- DRAG X real-device bridge: one-time handoff from the Android companion to the calibration backend.
CREATE TABLE IF NOT EXISTS public.device_bridge_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  access_key_id uuid NOT NULL REFERENCES public.access_keys(id) ON DELETE CASCADE,
  session_token_hash text NOT NULL,
  bridge_token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','RECEIVED','EXPIRED','FAILED')),
  raw_profile jsonb,
  normalized_profile jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  received_at timestamptz,
  error text
);

CREATE INDEX IF NOT EXISTS device_bridge_access_key_idx
  ON public.device_bridge_sessions(access_key_id, created_at DESC);

ALTER TABLE public.device_bridge_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.device_bridge_sessions FROM public, anon, authenticated;
GRANT ALL ON public.device_bridge_sessions TO service_role;
