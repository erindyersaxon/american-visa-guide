-- Migration: retention schedule for submitter_email on form_responses
-- NOT YET APPLIED. Drafted 2026-12-15 for review.
--
-- Why: UK GDPR Art 5(1)(e) (storage limitation) and Art 13(2)(a) (tell people
-- how long data is kept, or the criteria). The privacy policy says the email
-- is used only to contact a member about their own submission. Once a case is
-- finished and any corrections are done, that purpose has ended.
--
-- Rules (the privacy policy's "Data retention" section states the same):
--   1. Case complete: clear the email 90 days after the later of the last
--      milestone (green card or SSN received) and the row's last update.
--   2. Case closed without a visa (outcome_status = 'denied'): clear the email
--      90 days after the row's last update. Open refusals (221(g), waiver
--      review) are not 'denied' and stay until rule 1 or rule 3 applies.
--      A member who withdraws is handled by hand, as a deletion request.
--   3. Backstop: clear every email 24 months after the row's last update.
--      Member-reported data (15 Dec 2026): priority date to green card took a
--      median 644 days, 90th percentile 766 days (36 cases).
--
-- Preview on 2026-12-15, before this migration: rule 1 matches 14 of 87 rows
-- with an email; rules 2 and 3 match none.
--
-- Only the email is cleared. The timeline stays, so statistics don't change.
-- Copies outside this table (Fillout responses, Gmail threads, Supabase
-- backups) are covered by the policy but not by this job.

-- 1. updated_at: when the row last changed. Backfilled from submitted_at.
ALTER TABLE public.form_responses
  ADD COLUMN IF NOT EXISTS updated_at timestamptz;

UPDATE public.form_responses
  SET updated_at = submitted_at
  WHERE updated_at IS NULL;

ALTER TABLE public.form_responses
  ALTER COLUMN updated_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL;

CREATE OR REPLACE FUNCTION public.form_responses_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  -- Clearing the email alone is not a member update, so it doesn't reset
  -- the clock for the other rules.
  IF (to_jsonb(NEW) - 'submitter_email' - 'updated_at')
     IS DISTINCT FROM (to_jsonb(OLD) - 'submitter_email' - 'updated_at') THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS form_responses_touch_updated_at ON public.form_responses;
CREATE TRIGGER form_responses_touch_updated_at
  BEFORE UPDATE ON public.form_responses
  FOR EACH ROW EXECUTE FUNCTION public.form_responses_touch_updated_at();

-- 2. Run log: counts only, never addresses. Evidence for Art 5(2).
CREATE TABLE IF NOT EXISTS public.email_retention_log (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_at        timestamptz NOT NULL DEFAULT now(),
  case_complete integer NOT NULL,
  case_denied   integer NOT NULL,
  backstop      integer NOT NULL
);

ALTER TABLE public.email_retention_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_retention_log FROM anon, authenticated;

-- 3. The purge.
CREATE OR REPLACE FUNCTION public.purge_expired_submitter_emails()
RETURNS public.email_retention_log
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
DECLARE
  n_complete integer;
  n_denied   integer;
  n_backstop integer;
  result     public.email_retention_log;
BEGIN
  -- Rule 1: case complete.
  UPDATE public.form_responses
     SET submitter_email = NULL
   WHERE submitter_email IS NOT NULL
     AND greatest(gc_received, ssn_received) IS NOT NULL
     AND greatest(greatest(gc_received, ssn_received), updated_at::date)
         < current_date - 90;
  GET DIAGNOSTICS n_complete = ROW_COUNT;

  -- Rule 2: case closed without a visa.
  UPDATE public.form_responses
     SET submitter_email = NULL
   WHERE submitter_email IS NOT NULL
     AND outcome_status = 'denied'
     AND updated_at < now() - interval '90 days';
  GET DIAGNOSTICS n_denied = ROW_COUNT;

  -- Rule 3: backstop.
  UPDATE public.form_responses
     SET submitter_email = NULL
   WHERE submitter_email IS NOT NULL
     AND updated_at < now() - interval '24 months';
  GET DIAGNOSTICS n_backstop = ROW_COUNT;

  -- Empty strings carry no address; normalise them so counts stay honest.
  UPDATE public.form_responses
     SET submitter_email = NULL
   WHERE submitter_email = '';

  INSERT INTO public.email_retention_log (case_complete, case_denied, backstop)
  VALUES (n_complete, n_denied, n_backstop)
  RETURNING * INTO result;

  RETURN result;
END;
$$;

-- Only the database owner (and pg_cron, which runs as postgres) may call it.
REVOKE EXECUTE ON FUNCTION public.purge_expired_submitter_emails() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.form_responses_touch_updated_at() FROM PUBLIC, anon, authenticated;

-- 4. Schedule: weekly, Mondays at 03:17 UTC.
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.unschedule(jobid)
  FROM cron.job
 WHERE jobname = 'purge-expired-submitter-emails';

SELECT cron.schedule(
  'purge-expired-submitter-emails',
  '17 3 * * 1',
  $$SELECT public.purge_expired_submitter_emails()$$
);
