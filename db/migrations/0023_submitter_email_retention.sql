-- Migration: retention schedule for submitter_email on form_responses
-- NOT YET APPLIED. Drafted 2026-12-15 for review.
--
-- Why: UK GDPR Art 5(1)(e) (storage limitation) and Art 13(2)(a) (tell people
-- how long data is kept, or the criteria). The privacy policy says the email
-- is used only to contact a member about their own submission. Once a case is
-- finished and any corrections are done, that purpose has ended.
--
-- Rules (the privacy policy's "Data retention" section states the same).
-- A row reaches its deletion point at the earliest of:
--   1. Case complete: 90 days after the later of the last milestone (green
--      card or SSN received) and the row's last update.
--   2. Case closed without a visa (outcome_status = 'denied'): 90 days after
--      the row's last update. Open refusals (221(g), waiver review) are not
--      'denied' and stay until rule 1 or rule 3 applies. A member who
--      withdraws is handled by hand, as a deletion request.
--   3. Backstop: 24 months after the row's last update.
--      Member-reported data (15 Dec 2026): priority date to green card took a
--      median 644 days, 90th percentile 766 days (36 cases).
--
-- Notice: at the deletion point the row appears in email_retention_due.
-- Erin emails the member to thank them and give the deletion date, then
-- records the notice with mark_retention_notice_sent(). The job clears the
-- email 14 days after the notice. If no notice is sent within 30 days of the
-- deletion point, the job clears it anyway, so the address is never kept past
-- what the policy states. A member who updates their timeline after a notice
-- moves their deletion point; the old notice then no longer counts.
--
-- Preview on 2026-12-15, before this migration: 14 of 87 rows with an email
-- have reached rule 1 (9 of them more than 30 days ago); rules 2 and 3 match
-- none. Section 2 gives all of them the full notice window.
--
-- Only the email is cleared. The timeline stays, so statistics don't change.
-- Copies outside this table (Fillout responses, Gmail threads, Supabase
-- backups) are covered by the policy but not by this job.
--
-- Supabase grants new objects in public to anon and authenticated by default,
-- so every object below revokes them.

-- 1. updated_at: when the row last changed. Backfilled from submitted_at.
ALTER TABLE public.form_responses
  ADD COLUMN IF NOT EXISTS updated_at timestamptz;

UPDATE public.form_responses
  SET updated_at = submitted_at
  WHERE updated_at IS NULL;

ALTER TABLE public.form_responses
  ALTER COLUMN updated_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET NOT NULL;

-- When Erin emailed the member about deleting their address.
ALTER TABLE public.form_responses
  ADD COLUMN IF NOT EXISTS retention_notice_sent_at timestamptz;

CREATE OR REPLACE FUNCTION public.form_responses_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  -- Clearing the email or recording a notice is not a member update, so
  -- neither resets the clock.
  IF (to_jsonb(NEW) - 'submitter_email' - 'updated_at' - 'retention_notice_sent_at')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'submitter_email' - 'updated_at' - 'retention_notice_sent_at') THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS form_responses_touch_updated_at ON public.form_responses;
CREATE TRIGGER form_responses_touch_updated_at
  BEFORE UPDATE ON public.form_responses
  FOR EACH ROW EXECUTE FUNCTION public.form_responses_touch_updated_at();

-- 2. The date this policy started: the day the migration is applied. A row
-- that passed its deletion point earlier is treated as reaching it on this
-- date, so every existing member gets the full notice window. Created once;
-- re-running the migration keeps the first date.
DO $do$
BEGIN
  IF to_regprocedure('public.email_retention_start()') IS NULL THEN
    EXECUTE format(
      'CREATE FUNCTION public.email_retention_start() RETURNS date '
      'LANGUAGE sql IMMUTABLE AS %L',
      format('SELECT %L::date', current_date));
  END IF;
END;
$do$;

REVOKE EXECUTE ON FUNCTION public.email_retention_start() FROM PUBLIC, anon, authenticated;

-- 3. Who has reached a deletion point, and when their email goes.
CREATE OR REPLACE VIEW public.email_retention_due
WITH (security_invoker = true) AS
SELECT r.id,
       r.username_raw,
       r.submitter_email,
       d.reason,
       d.due_on,
       r.retention_notice_sent_at AS notice_sent_at,
       (r.retention_notice_sent_at IS NOT NULL
        AND r.retention_notice_sent_at::date >= d.due_on) AS notice_counts,
       CASE
         WHEN r.retention_notice_sent_at IS NOT NULL
              AND r.retention_notice_sent_at::date >= d.due_on
           THEN r.retention_notice_sent_at::date + 14
         ELSE d.due_on + 30
       END AS delete_on
  FROM public.form_responses r
  CROSS JOIN LATERAL (
    SELECT greatest(v.due_on, public.email_retention_start()) AS due_on, v.reason
      FROM (VALUES
        (CASE WHEN greatest(r.gc_received, r.ssn_received) IS NOT NULL
              THEN greatest(greatest(r.gc_received, r.ssn_received),
                            r.updated_at::date) + 90 END, 'case_complete'),
        (CASE WHEN r.outcome_status = 'denied'
              THEN r.updated_at::date + 90 END, 'case_denied'),
        ((r.updated_at + interval '24 months')::date, 'backstop')
      ) AS v(due_on, reason)
     WHERE v.due_on IS NOT NULL
     ORDER BY v.due_on, v.reason
     LIMIT 1
  ) d
 WHERE r.submitter_email IS NOT NULL
   AND r.submitter_email <> ''
   AND d.due_on <= current_date;

REVOKE ALL ON public.email_retention_due FROM PUBLIC, anon, authenticated;

-- 4. Record that notices went out. Usage:
--    SELECT public.mark_retention_notice_sent(ARRAY[12, 34]);
CREATE OR REPLACE FUNCTION public.mark_retention_notice_sent(ids bigint[])
RETURNS integer
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
DECLARE
  n integer;
BEGIN
  UPDATE public.form_responses
     SET retention_notice_sent_at = now()
   WHERE id = ANY(ids)
     AND submitter_email IS NOT NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

-- 5. Run log: counts only, never addresses. Evidence for Art 5(2).
CREATE TABLE IF NOT EXISTS public.email_retention_log (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  run_at         timestamptz NOT NULL DEFAULT now(),
  case_complete  integer NOT NULL,
  case_denied    integer NOT NULL,
  backstop       integer NOT NULL,
  without_notice integer NOT NULL
);

ALTER TABLE public.email_retention_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_retention_log FROM PUBLIC, anon, authenticated;

-- 6. The purge: clear emails whose delete_on has arrived.
CREATE OR REPLACE FUNCTION public.purge_expired_submitter_emails()
RETURNS public.email_retention_log
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
DECLARE
  result public.email_retention_log;
BEGIN
  WITH due AS (
    SELECT id, reason, NOT notice_counts AS no_notice
      FROM public.email_retention_due
     WHERE delete_on <= current_date
  ), purged AS (
    UPDATE public.form_responses r
       SET submitter_email = NULL
      FROM due
     WHERE r.id = due.id
    RETURNING due.reason, due.no_notice
  )
  INSERT INTO public.email_retention_log
    (case_complete, case_denied, backstop, without_notice)
  SELECT count(*) FILTER (WHERE reason = 'case_complete'),
         count(*) FILTER (WHERE reason = 'case_denied'),
         count(*) FILTER (WHERE reason = 'backstop'),
         count(*) FILTER (WHERE no_notice)
    FROM purged
  RETURNING * INTO result;

  -- Empty strings carry no address; normalise them so counts stay honest.
  UPDATE public.form_responses
     SET submitter_email = NULL
   WHERE submitter_email = '';

  RETURN result;
END;
$$;

-- Only the database owner (and pg_cron, which runs as postgres) may call these.
REVOKE EXECUTE ON FUNCTION public.purge_expired_submitter_emails() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_retention_notice_sent(bigint[]) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.form_responses_touch_updated_at() FROM PUBLIC, anon, authenticated;

-- 7. Schedule: daily at 03:17 UTC, so deletions land on their stated date.
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.unschedule(jobid)
  FROM cron.job
 WHERE jobname = 'purge-expired-submitter-emails';

SELECT cron.schedule(
  'purge-expired-submitter-emails',
  '17 3 * * *',
  $$SELECT public.purge_expired_submitter_emails()$$
);
