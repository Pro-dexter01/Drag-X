-- Social verification must never mint or store access keys.
DROP FUNCTION IF EXISTS public.issue_social_bypass_key(uuid);
ALTER TABLE public.social_task_submissions DROP COLUMN IF EXISTS reward_code;
