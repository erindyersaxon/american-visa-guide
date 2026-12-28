-- Migration: the member's choice about the weekly London list
-- Applied to Supabase project lkssaokcpqilrfwagxnv on 2026-12-28
-- (Supabase migration name: discord_list_choice).
--
-- Fillout question: "Can I include you in the weekly London list on Discord?"
--   "Yes, include me" | "No, leave me off"      -> discord_list
-- api/submit.js writes webhook keys straight to columns, so the Fillout
-- webhook must send this exact key name.
--
-- Text with no CHECK, so an unexpected label can never reject a submission.
-- Skipping the question is not consent.

ALTER TABLE public.form_responses
  ADD COLUMN discord_list text;

COMMENT ON COLUMN public.form_responses.discord_list IS
  'Fillout: "Can I include you in the weekly London list on Discord?" Stores the answer label. Starts with Yes: include. Starts with No: never include. NULL: not asked or skipped, which is not consent (migration 0026).';
