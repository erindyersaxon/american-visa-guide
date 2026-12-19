# Applied outside the repository

Each file here records a change that already ran on the live Supabase database. Earlier sessions wrote these files on side branches that never merged into `main`. They were copied here on Dec. 3, 2026, before the branches were deleted.

Do not run them again. Several insert or update rows and are written to do nothing on a second run, but the column changes are not.

The file name starts with the date the change ran. Files named in the database's own migration list (`supabase_migrations.schema_migrations`) are marked "listed"; the others ran in the Supabase SQL editor.

| File | How it ran | Source branch |
|---|---|---|
| 2026-08-25_add_case_id.sql | listed: add_case_id | claude/supabase-next-flights-preview-7l3zfc |
| 2026-08-26_normalize_entry_location_encoding.sql | listed | claude/supabase-next-flights-preview-7l3zfc |
| 2026-08-26_canonicalize_entry_location_labels.sql | listed | claude/supabase-next-flights-preview-7l3zfc |
| 2026-10-06_reschedule_correction_row_359.sql | SQL editor | ccr-39cf2211-279dub |
| 2026-10-06_record_approvals_rows_39_332.sql | SQL editor | ccr-c983ab74-ryjzs8 |
| 2026-10-08_record_approval_row_346.sql | SQL editor | ccr-e3ad33f2-h1rmj2 |
| 2026-10-11_i130_escalation.sql | SQL editor | ccr-db7861f1-0lg86h |
| 2026-10-11_record_i130_approval_row_368.sql | SQL editor | ccr-db7861f1-0lg86h |
| 2026-10-13_record_approval_row_117.sql | SQL editor | ccr-0704c2ce-qdu34n |
| 2026-11-21_record_petitioner_interview_row_167.sql | listed | ccr-75da82af-8dp704 |
| 2026-11-21_record_i130_row_381.sql | SQL editor | ccr-75da82af-8dp704 |
| 2026-11-21_normalize_i130_escalation_labels.sql | SQL editor | ccr-75da82af-8dp704 |
| 2026-11-21_record_no_petitioner_interview_row_378.sql | SQL editor | ccr-75da82af-8dp704 |
| 2026-11-21_record_i130_row_382.sql | SQL editor | ccr-75da82af-8dp704 |

On Dec. 3, 2026, the live rows matched each file: the `case_id` and `i130_escalation` columns exist, and the approvals and petitioner-interview answers for rows 39, 332, 346, 117, 359, 368, 167, 381, 378 and 382 are in `form_responses`.

On 19 December 2026 we took member usernames out of these files and their names, and out of the numbered migrations. Row ids identify the cases instead. The SQL that ran also checked `username_raw` in most updates. This repository is public, so never put a username in a migration.
