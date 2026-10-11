-- DRAG X social-task evidence and premium bypass verification.
CREATE TABLE IF NOT EXISTS public.social_task_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token uuid NOT NULL,
  platform text NOT NULL CHECK (platform IN ('WHATSAPP','TIKTOK')),
  screenshot_path text NOT NULL,
  status text NOT NULL DEFAULT 'NEEDS_REVIEW' CHECK (status IN ('PROCESSING','VERIFIED','REJECTED','NEEDS_REVIEW')),
  ocr_text text,
  verification_reason text NOT NULL DEFAULT 'Evidence submitted; verification has not completed.',
  confidence numeric NOT NULL DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 1),
  reward_code text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_token, platform)
);
CREATE INDEX IF NOT EXISTS social_task_submissions_status_idx ON public.social_task_submissions(status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS social_task_submissions_session_idx ON public.social_task_submissions(session_token);
ALTER TABLE public.social_task_submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.social_task_submissions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.social_task_submissions TO service_role;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('social-task-evidence', 'social-task-evidence', false, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 5242880, allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp'];

-- Called only by the trusted server after both tasks have been verified.
CREATE OR REPLACE FUNCTION public.issue_social_bypass_key(p_session_token uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_code text;
  v_existing text;
BEGIN
  PERFORM 1 FROM public.social_task_submissions
   WHERE session_token = p_session_token
   ORDER BY platform
   FOR UPDATE;
  IF (SELECT count(*) FROM public.social_task_submissions
      WHERE session_token = p_session_token AND status = 'VERIFIED') < 2 THEN
    RAISE EXCEPTION 'Both social tasks must be verified before issuing a reward.';
  END IF;
  SELECT reward_code INTO v_existing
    FROM public.social_task_submissions
   WHERE session_token = p_session_token AND reward_code IS NOT NULL
   LIMIT 1;
  IF v_existing IS NOT NULL THEN RETURN v_existing; END IF;
  v_code := 'DX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  INSERT INTO public.access_keys (code, plan, duration_hours, status, note, max_uses, uses, created_by)
  VALUES (v_code, 'DAILY', 24, 'ACTIVE', 'Social task bypass reward', 1, 0, NULL);
  UPDATE public.social_task_submissions
     SET reward_code = v_code, updated_at = now()
   WHERE session_token = p_session_token AND status = 'VERIFIED';
  RETURN v_code;
END;
$$;
REVOKE ALL ON FUNCTION public.issue_social_bypass_key(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.issue_social_bypass_key(uuid) TO service_role;
