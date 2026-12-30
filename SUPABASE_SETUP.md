# Supabase Setup

How American Visa Guide stores and reads member data in Supabase. Rewritten on 15 December 2026 after a security review. The earlier version described tables and browser code that the site no longer uses, and told readers to give the anon key read access to every table. Do not follow that advice.

## Security rule

**Only server code may touch Supabase. The browser never gets a Supabase key.**

`form_responses` holds member emails, usernames, case IDs and free-text notes. Until 15 December 2026 the site sent the anon key to every browser, and an RLS policy let the `anon` role read every row. Anyone could download the table. Migration `0021` closed that.

- Never grant the `anon` or `authenticated` role any access to `form_responses`.
- Never add a policy on `form_responses` for `anon`, and never disable RLS on it.
- Never put a Supabase key in `public/`, in a build step that writes to `public/`, or in a `NEXT_PUBLIC_` variable read by browser code.
- If a read fails with "permission denied", grant the table to `service_role`. Do not grant it to `anon`. See migration `0022`.

After any change to policies or grants, run the Supabase security advisor (Dashboard, then Advisors) and confirm it reports nothing.

## Tables

### `public.form_responses`

The single source of member timeline data. One row per member, keyed on `username_raw`.

- `outcome_status` is a generated column. Do not write to it. It sorts the free-text `interview_outcome`, `resolution_outcome` and `notes` into `approved`, `cleared`, `not_approved`, `visa_pause`, `denied` or `NULL`. Query it instead of matching outcome strings.
- `not_approved_reason` is free text explaining why an interview was not approved.
- `discord_list` holds the member's answer about the weekly London list (migration `0026`). "Yes…" means include, "No…" means never include, and `NULL` is not consent.
- CHECK constraints enforce milestone order (DQ, then IL, then interview, then passport). The database rejects impossible dates on write.
- The old `submissions` table was dropped in migration `0002`. Do not bring it back.

Access: RLS on. One policy, `Service role only form_responses`, for `service_role`. No access for `anon` or `authenticated`.

### `public.national_stats`

Published USCIS, State Department and DHS figures. No member data.

Access: RLS on. `service_role` reads it (migration `0022`). A policy and grant also let `anon` read it (migrations `0019` and `0020`); that is harmless because the table holds only public figures, and no browser code uses it.

## Who reads and writes

| Code | Runs on | Key | Does |
|------|---------|-----|------|
| `api/submit.js` | Vercel function | `SUPABASE_SERVICE_ROLE_KEY` | Writes rows from the FillOut webhook. Rejects any request without `SUBMIT_WEBHOOK_SECRET`. |
| `api/data.js` | Vercel function | `SUPABASE_SERVICE_ROLE_KEY` | Reads `form_responses` and returns aggregate stats to pages. |
| `api/dashboard.js` | Vercel function | `SUPABASE_SERVICE_ROLE_KEY` | Reads `form_responses` and `national_stats` for the dashboard. |
| `scripts/weekly-discord-report.js` | Erin's machine | `SUPABASE_SERVICE_ROLE_KEY` | Prints the weekly London report. |

Pages fetch `/api/data` and `/api/dashboard`. They never call Supabase.

## Environment variables

Set these in Vercel, under Settings, then Environment Variables:

- `NEXT_PUBLIC_SUPABASE_URL`: the project URL. Only server code reads it, despite the prefix.
- `SUPABASE_SERVICE_ROLE_KEY`: the service role key. It bypasses RLS, so it must stay on the server. Never commit it, never log it, never send it to the browser.
- `SUBMIT_WEBHOOK_SECRET`: the shared secret the FillOut webhook sends to `api/submit.js`.

`.env.example` lists them with placeholder values. To run the weekly report locally, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in your shell, and keep them out of shell history.

## Migrations

Migrations live in `db/migrations/`. Older ones applied outside this numbering are in `db/migrations/applied-outside-repo/`. Each file says whether and when it was applied to project `lkssaokcpqilrfwagxnv`.

Add every schema, policy or grant change as a new numbered file, even if you apply it from the Supabase dashboard.

## Troubleshooting

### `/api/data` or `/api/dashboard` returns 503

The response names the missing variable. Add it in Vercel and redeploy. Preview deployments may lack `SUPABASE_SERVICE_ROLE_KEY` even when production has it.

### Supabase returns "permission denied for table ..."

The `service_role` lacks a grant on that table. Add a migration with `GRANT SELECT ON public.<table> TO service_role;`. Do not grant the table to `anon`.

### The FillOut form stops adding rows

Check that `SUBMIT_WEBHOOK_SECRET` in Vercel matches the secret in the FillOut webhook settings. `api/submit.js` returns 401 when they differ.

## FillOut form

Members submit their dates through https://forms.fillout.com/t/dTRqnkx9uxus. FillOut sends each submission to `/api/submit`.
