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
