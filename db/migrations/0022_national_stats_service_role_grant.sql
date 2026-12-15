-- Migration: table privilege for service_role on national_stats
-- NOT YET APPLIED.
--
-- /api/dashboard now reads with SUPABASE_SERVICE_ROLE_KEY (PR 423). Migration
-- 0020 granted SELECT on national_stats to anon only, so the dashboard's
-- official charts failed with "permission denied for table national_stats"
-- from the 2026-12-15 deploy until this grant.

GRANT SELECT ON public.national_stats TO service_role;
