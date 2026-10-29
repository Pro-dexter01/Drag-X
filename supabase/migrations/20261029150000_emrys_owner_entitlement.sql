-- DRAG X owner entitlement foundation.
-- This migration grants the permanent owner entitlement to the existing,
-- verified Supabase admin account only. It does not grant Premium based on a
-- public username, and it does not change normal access-key behavior.
CREATE TABLE IF NOT EXISTS public.owner_entitlements (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE', 'REVOKED')),
  label text NOT NULL DEFAULT 'Emrys10',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.owner_entitlements ENABLE ROW LEVEL SECURITY;

-- The table is read through the server-side service-role client only.
REVOKE ALL ON TABLE public.owner_entitlements FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.owner_entitlements TO service_role;

-- Seed the currently verified owner account by immutable Supabase Auth user ID.
-- Do not replace this with a username comparison.
INSERT INTO public.owner_entitlements (user_id, status, label)
VALUES ('b83acc62-195d-497d-9de1-260c4282fbee', 'ACTIVE', 'Emrys10')
ON CONFLICT (user_id) DO UPDATE
SET status = 'ACTIVE',
    label = 'Emrys10',
    updated_at = now();


-- Owner calibrations are tied to the authenticated owner account and do not
-- consume or require an access key. Existing key-based rows remain unchanged.
ALTER TABLE public.calibrations
  ALTER COLUMN access_key_id DROP NOT NULL;
