ALTER TABLE public.mobile_api_config
  ADD COLUMN IF NOT EXISTS auth_method text NOT NULL DEFAULT 'TOKEN_HEADER',
  ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'MOBILEAPI_DEV',
  ADD COLUMN IF NOT EXISTS last_http_status integer,
  ADD COLUMN IF NOT EXISTS last_auth_method text,
  ADD COLUMN IF NOT EXISTS last_response_body text;

UPDATE public.mobile_api_config
SET api_url = COALESCE(NULLIF(api_url, ''), 'https://api.mobileapi.dev/devices/search/?name={device}'),
    auth_header = 'Authorization'
WHERE id = true;