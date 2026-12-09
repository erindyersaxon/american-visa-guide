-- Migration: let the site read national_stats
-- Applied to Supabase project lkssaokcpqilrfwagxnv on 2026-12-09
-- (Supabase migration name: national_stats_anon_read).
--
-- /api/dashboard reads official USCIS, State Department and DHS figures from
-- national_stats with the anon key. The table holds published government
-- statistics and no member data, so a read-only policy for anon is safe.
-- This replaces the note in 0014 that the site does not read the table.

CREATE POLICY "Anon read national_stats"
  ON public.national_stats
  FOR SELECT
  TO anon
  USING (true);
