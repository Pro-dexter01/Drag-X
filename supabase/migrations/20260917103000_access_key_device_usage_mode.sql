ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS access_key_device_lock_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.access_key_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  access_key_id uuid NOT NULL REFERENCES public.access_keys(id) ON DELETE CASCADE,
  device_token text NOT NULL,
  session_token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (access_key_id, device_token)
);

CREATE INDEX IF NOT EXISTS access_key_sessions_key_idx ON public.access_key_sessions(access_key_id);
ALTER TABLE public.access_key_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.access_key_sessions FROM public, anon, authenticated;
GRANT ALL ON public.access_key_sessions TO service_role;

CREATE OR REPLACE FUNCTION public.redeem_access_key(p_code text, p_session_token text, p_device_token text)
RETURNS TABLE(id uuid, plan text, expires_at timestamptz, session_token text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_row public.access_keys%rowtype;
  v_now timestamptz := now();
  v_exp timestamptz;
  v_lock boolean;
BEGIN
  IF length(trim(p_session_token)) < 16 THEN RAISE EXCEPTION 'Invalid session token'; END IF;
  IF length(trim(p_device_token)) < 16 THEN RAISE EXCEPTION 'Invalid device token'; END IF;
  SELECT coalesce(a.access_key_device_lock_enabled, false) INTO v_lock FROM public.app_settings a WHERE a.id = true;
  SELECT * INTO v_row FROM public.access_keys WHERE code = upper(trim(p_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid access key'; END IF;
  IF v_row.status <> 'ACTIVE' THEN RAISE EXCEPTION 'Access key is not active'; END IF;
  IF v_row.expires_at IS NOT NULL AND v_row.expires_at <= v_now THEN RAISE EXCEPTION 'Access key has expired'; END IF;
  IF v_row.uses >= v_row.max_uses THEN RAISE EXCEPTION 'Access key has reached its usage limit'; END IF;
  IF v_lock AND EXISTS (SELECT 1 FROM public.access_key_sessions s WHERE s.access_key_id = v_row.id AND s.device_token <> p_device_token) THEN RAISE EXCEPTION 'Access key is locked to another device'; END IF;
  IF NOT v_lock AND EXISTS (SELECT 1 FROM public.access_key_sessions s WHERE s.access_key_id = v_row.id AND s.device_token = p_device_token) THEN RAISE EXCEPTION 'This access key has already been used on this device'; END IF;
  v_exp := coalesce(v_row.expires_at, v_now + make_interval(hours => v_row.duration_hours));
  INSERT INTO public.access_key_sessions(access_key_id, device_token, session_token, created_at) VALUES(v_row.id, p_device_token, p_session_token, v_now);
  UPDATE public.access_keys ak SET uses = ak.uses + 1, activated_at = coalesce(ak.activated_at, v_now), expires_at = v_exp, session_token = p_session_token, session_created_at = v_now, updated_at = v_now WHERE ak.id = v_row.id;
  RETURN QUERY SELECT v_row.id, v_row.plan, v_exp, p_session_token;
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_access_key(text,text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.redeem_access_key(text,text,text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_access_key(text,text,text) TO anon, authenticated;
