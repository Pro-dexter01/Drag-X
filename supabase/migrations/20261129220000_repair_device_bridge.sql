-- Repair the Android device bridge before the Mirakuru premium migration runs.
-- Idempotent so an existing partial bridge schema can be repaired safely.

CREATE TABLE IF NOT EXISTS public.device_bridge_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  access_key_id uuid REFERENCES public.access_keys(id) ON DELETE CASCADE,
  session_token_hash text,
  bridge_token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'RECEIVED', 'EXPIRED', 'FAILED')),
  raw_profile jsonb,
  normalized_profile jsonb,
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  received_at timestamptz,
  error text
);

ALTER TABLE public.device_bridge_sessions
  ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS raw_profile jsonb,
  ADD COLUMN IF NOT EXISTS normalized_profile jsonb,
  ADD COLUMN IF NOT EXISTS received_at timestamptz,
  ADD COLUMN IF NOT EXISTS error text;

ALTER TABLE public.device_bridge_sessions
  ALTER COLUMN access_key_id DROP NOT NULL,
  ALTER COLUMN session_token_hash DROP NOT NULL;

CREATE INDEX IF NOT EXISTS device_bridge_access_key_idx
  ON public.device_bridge_sessions(access_key_id, created_at DESC);
CREATE INDEX IF NOT EXISTS device_bridge_owner_user_idx
  ON public.device_bridge_sessions(owner_user_id, created_at DESC);

ALTER TABLE public.device_bridge_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.device_bridge_sessions FROM public, anon, authenticated;
GRANT ALL ON public.device_bridge_sessions TO service_role;

ALTER TABLE public.calibrations DROP CONSTRAINT IF EXISTS calibrations_data_source_check;
ALTER TABLE public.calibrations
  ADD CONSTRAINT calibrations_data_source_check
  CHECK (data_source IN ('API', 'BRIDGE', 'UPLOAD', 'VERIFIED', 'ESTIMATED'));

ALTER TABLE public.devices DROP CONSTRAINT IF EXISTS devices_source_check;
ALTER TABLE public.devices
  ADD CONSTRAINT devices_source_check
  CHECK (source IN ('API', 'BRIDGE', 'UPLOAD', 'VERIFIED', 'ESTIMATED'));
