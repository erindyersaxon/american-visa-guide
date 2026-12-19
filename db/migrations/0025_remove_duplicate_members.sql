-- Remove four rows that counted a member twice, and correct two others.
-- Applied to Supabase project lkssaokcpqilrfwagxnv on 2026-12-19, after the
-- admin reviewed each pair. Row ids only: this repository is public.
--
--   deleted  kept
--   27       238
--   317      339
--   348      410
--   357      414
--
-- Row 317 reported an I-130 request for evidence, so
-- row 339 now does too, confirmed by the admin. Nothing else was carried over.
--
-- Row 414 is the case that moved to London from another embassy
-- (TRANSFERRED_IN in api/_lib/phases.js). Its DQ year was a typing mistake:
-- 4 February 2026, not 2025.
--
-- Rows 368 and 382 are one case reported under two usernames. Both stay, with
-- a shared case_id, which the site counts once (onePerCase in phases.js).
--
-- Already applied. Running it again changes nothing.

BEGIN;

DELETE FROM public.form_responses d
  USING (VALUES (27, 238), (317, 339), (348, 410), (357, 414)) AS pair(dup, keep)
  WHERE d.id = pair.dup
    AND d.embassy = 'London, United Kingdom'
    AND EXISTS (SELECT 1 FROM public.form_responses k WHERE k.id = pair.keep);

UPDATE public.form_responses
  SET dq_date = DATE '2026-02-04'
  WHERE id = 414 AND dq_date = DATE '2025-02-04';

UPDATE public.form_responses
  SET i130_rfe = true
  WHERE id = 339 AND i130_rfe IS FALSE;

UPDATE public.form_responses
  SET case_id = 'case-368'
  WHERE id IN (368, 382) AND case_id IS NULL;

COMMIT;
