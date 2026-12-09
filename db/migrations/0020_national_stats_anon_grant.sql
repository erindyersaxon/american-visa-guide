-- Migration: table privilege for anon on national_stats
-- Applied to Supabase project lkssaokcpqilrfwagxnv on 2026-12-10
-- (Supabase migration name: national_stats_anon_grant).
--
-- 0019 added a row policy letting anon read national_stats, but anon had no
-- SELECT privilege on the table, so /api/dashboard got "permission denied"
-- (401, Postgres 42501) and returned 502 for every chart. Row policies only
-- filter rows a role can already read; the grant is what lets it read.

GRANT SELECT ON public.national_stats TO anon;
