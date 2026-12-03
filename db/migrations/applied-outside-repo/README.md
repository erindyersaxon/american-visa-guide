# Applied outside the repository

Each file here records a change that already ran on the live Supabase database. Earlier sessions wrote these files on side branches that never merged into `main`. They were copied here on Dec. 3, 2026, before the branches were deleted.

Do not run them again. Several insert or update rows and are written to do nothing on a second run, but the column changes are not.

The file name starts with the date the change ran. Files named in the database's own migration list (`supabase_migrations.schema_migrations`) are marked "listed"; the others ran in the Supabase SQL editor.

| File | How it ran | Source branch |
|---|---|---|
| 2026-08-25_add_case_id.sql | listed: add_case_id | claude/supabase-next-flights-preview-7l3zfc |
| 2026-08-26_normalize_entry_location_encoding.sql | listed | claude/supabase-next-flights-preview-7l3zfc |
| 2026-08-26_canonicalize_entry_location_labels.sql | listed | claude/supabase-next-flights-preview-7l3zfc |
| 2026-10-06_mattpidd_reschedule_correction.sql | SQL editor | ccr-39cf2211-279dub |
| 2026-10-06_record_carlralph_wildeyesap_approvals.sql | SQL editor | ccr-c983ab74-ryjzs8 |
| 2026-10-08_record_pippyd0321_approval.sql | SQL editor | ccr-e3ad33f2-h1rmj2 |
| 2026-10-11_i130_escalation.sql | SQL editor | ccr-db7861f1-0lg86h |
| 2026-10-11_record_skowih_i130_approval.sql | SQL editor | ccr-db7861f1-0lg86h |
| 2026-10-13_record_kierancarr91_approval.sql | SQL editor | ccr-0704c2ce-qdu34n |
| 2026-11-21_record_quostix_petitioner_interview.sql | listed | ccr-75da82af-8dp704 |
| 2026-11-21_record_didadoo_i130.sql | SQL editor | ccr-75da82af-8dp704 |
| 2026-11-21_normalize_i130_escalation_labels.sql | SQL editor | ccr-75da82af-8dp704 |
| 2026-11-21_record_rapputk_no_petitioner_interview.sql | SQL editor | ccr-75da82af-8dp704 |
| 2026-11-21_record_tomek_hill_i130.sql | SQL editor | ccr-75da82af-8dp704 |

On Dec. 3, 2026, the live rows matched each file: the `case_id` and `i130_escalation` columns exist, and the approvals and petitioner-interview answers for carlralph, wildeyesap, pippyd0321, kierancarr91, mattpidd, skowih, quostix, didadoo, rapputk and tomek hill are in `form_responses`.
