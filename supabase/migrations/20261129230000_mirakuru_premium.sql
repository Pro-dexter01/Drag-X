-- Mirakuru app premium orders. Only the server (service role) can read or write them.
CREATE TABLE IF NOT EXISTS public.mirakuru_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  device_id text NOT NULL,
  plan text NOT NULL CHECK (plan IN ('DAYS_30','DAYS_90','LIFETIME')),
  amount numeric NOT NULL,
  currency text NOT NULL DEFAULT 'NGN',
  status text NOT NULL DEFAULT 'SELECTED' CHECK (status IN ('SELECTED','BUY_CLICKED','PAID','REJECTED','REVOKED')),
  selected_at timestamptz NOT NULL DEFAULT now(),
  buy_clicked_at timestamptz,
  paid_at timestamptz,
  expires_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS mirakuru_orders_open_idx
  ON public.mirakuru_orders(device_id, plan) WHERE status IN ('SELECTED','BUY_CLICKED');
CREATE INDEX IF NOT EXISTS mirakuru_orders_device_idx ON public.mirakuru_orders(device_id, status);
CREATE INDEX IF NOT EXISTS mirakuru_orders_updated_idx ON public.mirakuru_orders(updated_at DESC);
ALTER TABLE public.mirakuru_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mirakuru_orders FROM public, anon, authenticated;
GRANT ALL ON public.mirakuru_orders TO service_role;

-- Signed-in premium and trial members can connect a device too, not only access-key users.
ALTER TABLE public.device_bridge_sessions
  ALTER COLUMN access_key_id DROP NOT NULL,
  ALTER COLUMN session_token_hash DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add the WhatsApp payment number to DRAG X checkout if none is set.
UPDATE public.payment_settings
SET whatsapp_number = '+2347068088755'
WHERE id = true
  AND (btrim(whatsapp_number) = '' OR regexp_replace(whatsapp_number, '[^0-9]', '', 'g') = '07068088755');

-- DRAG X purchases are inserted from the browser, so set their amount from the saved prices.
CREATE OR REPLACE FUNCTION public.price_member_purchase()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE p public.payment_settings%ROWTYPE;
BEGIN
  IF auth.role() IS DISTINCT FROM 'authenticated' THEN
    RETURN NEW;
  END IF;
  SELECT * INTO p FROM public.payment_settings WHERE id = true;
  NEW.amount :=
    CASE WHEN COALESCE((NEW.features->>'sensitivity')::boolean, false) THEN
      CASE NEW.plan WHEN 'DAILY' THEN p.daily_price WHEN 'WEEKLY' THEN p.weekly_price ELSE p.monthly_price END
    ELSE 0 END
    +
    CASE WHEN COALESCE((NEW.features->>'file_support')::boolean, false) THEN
      CASE NEW.plan WHEN 'DAILY' THEN p.file_support_daily_price WHEN 'WEEKLY' THEN p.file_support_weekly_price ELSE p.file_support_monthly_price END
    ELSE 0 END;
  NEW.currency := p.currency;
  NEW.confirmed_at := NULL;
  NEW.confirmed_by := NULL;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS purchases_server_price ON public.purchases;
CREATE TRIGGER purchases_server_price BEFORE INSERT ON public.purchases
  FOR EACH ROW EXECUTE FUNCTION public.price_member_purchase();
