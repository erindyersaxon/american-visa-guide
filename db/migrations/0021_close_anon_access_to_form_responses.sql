-- Migration: close public access to member data in form_responses
-- NOT YET APPLIED. Apply only after the code that reads form_responses with
-- SUPABASE_SERVICE_ROLE_KEY (api/data.js, api/dashboard.js,
-- scripts/weekly-discord-report.js) is deployed and /api/data returns data.
-- Applying it first leaves /api/data and /api/dashboard with zero rows.
--
-- Two policies created outside the repo let the anon role read and write
-- every row of form_responses. The site served the anon key to every browser
-- in /js/env.js and /config.json, so anyone could download member emails,
-- usernames, case IDs and notes, or insert rows that skip the checks in
-- api/submit.js. Erin found this in a security review on 2026-12-15.
--
-- The service role bypasses row-level security, so the server code keeps
-- working. The "Service role only form_responses" policy stays.

DROP POLICY IF EXISTS "Allow anon read" ON public.form_responses;
DROP POLICY IF EXISTS "Allow insert form_responses" ON public.form_responses;

REVOKE ALL ON public.form_responses FROM anon, authenticated;
REVOKE USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

-- Supabase security advisor, 2026-12-15:
-- rls_auto_enable is a SECURITY DEFINER event trigger function that anon and
-- signed-in users could call through /rest/v1/rpc. Only the event trigger
-- needs it.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- Pin search_path on the two entry-location functions so a role cannot change
-- which objects they resolve.
ALTER FUNCTION public.canonical_entry_location(text) SET search_path = public, pg_catalog;
ALTER FUNCTION public.form_responses_canonicalize_entry_location() SET search_path = public, pg_catalog;
