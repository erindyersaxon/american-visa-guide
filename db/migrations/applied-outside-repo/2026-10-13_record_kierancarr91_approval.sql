-- 2026-10-13: kierancarr91 reported to the admin as approved at the
-- rescheduled 10-13 interview (originally 09-02). outcome_status -> approved.
UPDATE public.form_responses
  SET interview_outcome = 'Approved',
      notes = notes || ' Approved at the 2026-10-13 interview (reported to the admin).'
  WHERE id = 117 AND username_raw = 'kierancarr91' AND interview_outcome IS NULL;
