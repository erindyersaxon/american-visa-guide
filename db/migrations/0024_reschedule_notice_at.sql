-- Migration: when the rescheduling notice arrived
-- Applied to Supabase project lkssaokcpqilrfwagxnv on 2026-12-19
-- (Supabase migration name: reschedule_notice_at). Next: add the Fillout
-- question (key: reschedule_notice_at); see docs/clinic-update/fillout-reschedule-notice.md.
--
-- new_interview_at records the new appointment, not when London sent it.
-- The CLINIC v. Rubio update (Step 0.1, fix 1) needs the notice date to show
-- when London started rebooking. api/submit.js writes webhook keys straight
-- to columns, so the Fillout webhook must send this exact key name.

ALTER TABLE public.form_responses
  ADD COLUMN reschedule_notice_at timestamptz;

-- No CHECK against new_interview_at: a failed constraint rejects the whole
-- submission (see dropFutureMilestones in api/_lib/submit-fields.js), and a
-- member's other answers matter more than one mistyped notice date.

COMMENT ON COLUMN public.form_responses.reschedule_notice_at IS
  'When the embassy''s email or letter with the new date arrived (UK time). Pairs with new_interview_at. Backfilled rows with no known clock time are stored at midnight UTC (migration 0024).';

-- Backfill the three rows whose notes give the notice date.
UPDATE public.form_responses
  SET reschedule_notice_at = '2026-10-06 00:00:00+00'
  WHERE id = 359 AND new_interview_at::date = '2026-10-21'
    AND reschedule_notice_at IS NULL;   -- notes: "rescheduled on 2026-10-06 for 2026-10-21"

UPDATE public.form_responses
  SET reschedule_notice_at = '2026-10-23 13:51:00+00'
  WHERE id = 373 AND new_interview_at::date = '2026-11-16'
    AND reschedule_notice_at IS NULL;   -- notes: "IL received 2026-10-23 14:51 (Europe/London)", BST

UPDATE public.form_responses
  SET reschedule_notice_at = '2026-09-08 00:00:00+00'
  WHERE id = 356 AND new_interview_at::date = '2026-09-09'
    AND reschedule_notice_at IS NULL;   -- notes: "Rescheduled on 2026-09-08 ... to 2026-09-09"
