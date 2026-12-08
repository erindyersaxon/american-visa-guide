-- Migration: London IH3 and FX issuances in national_stats
-- Applied 8 December 2026 to project lkssaokcpqilrfwagxnv
-- (Supabase migration name: national_stats_london_ih3_fx); 58 rows.
--
-- Migration 0014 seeded London's family classes without IH3 (children adopted
-- abroad by US citizens) or FX (F2A spouses and children of green card holders
-- exempt from the per-country limit). The tracker-vs-uscis page counts both, so
-- national_stats came out 10 children and 99 preference visas short:
-- 432 vs 442 and 1,705 vs 1,804 for October 2023 to February 2026.
-- Figures from data/official-stats/london_issuances_all_classes.csv, which
-- scripts/official-stats/extract_dos.py builds from the State Department
-- monthly reports. A month with no row in that file is a zero.

INSERT INTO public.national_stats
  (source, series, period_type, period_start, period_label, value, unit, source_title)
SELECT 'state_iv_issuances', s.series, 'month', v.m::date, v.label, s.val, 'visas',
       'State Department monthly immigrant visa issuances by post and class'
FROM (VALUES
    ('2023-10-01', 'Oct 2023', 0, 0),
    ('2023-11-01', 'Nov 2023', 0, 1),
    ('2023-12-01', 'Dec 2023', 3, 0),
    ('2024-01-01', 'Jan 2024', 0, 0),
    ('2024-02-01', 'Feb 2024', 1, 1),
    ('2024-03-01', 'Mar 2024', 0, 5),
    ('2024-04-01', 'Apr 2024', 0, 4),
    ('2024-05-01', 'May 2024', 0, 10),
    ('2024-06-01', 'Jun 2024', 1, 6),
    ('2024-07-01', 'Jul 2024', 1, 15),
    ('2024-08-01', 'Aug 2024', 0, 7),
    ('2024-09-01', 'Sep 2024', 0, 5),
    ('2024-10-01', 'Oct 2024', 0, 7),
    ('2024-11-01', 'Nov 2024', 0, 2),
    ('2024-12-01', 'Dec 2024', 0, 0),
    ('2025-01-01', 'Jan 2025', 0, 0),
    ('2025-02-01', 'Feb 2025', 1, 2),
    ('2025-03-01', 'Mar 2025', 0, 4),
    ('2025-04-01', 'Apr 2025', 0, 2),
    ('2025-05-01', 'May 2025', 0, 0),
    ('2025-06-01', 'Jun 2025', 0, 0),
    ('2025-07-01', 'Jul 2025', 1, 0),
    ('2025-08-01', 'Aug 2025', 0, 3),
    ('2025-09-01', 'Sep 2025', 0, 1),
    ('2025-10-01', 'Oct 2025', 0, 5),
    ('2025-11-01', 'Nov 2025', 0, 5),
    ('2025-12-01', 'Dec 2025', 0, 8),
    ('2026-01-01', 'Jan 2026', 1, 6),
    ('2026-02-01', 'Feb 2026', 1, 0)
) AS v(m, label, ih3, fx)
CROSS JOIN LATERAL (VALUES ('london_ih3', v.ih3::numeric), ('london_fx', v.fx::numeric)) AS s(series, val)
ON CONFLICT (source, series, period_start) DO UPDATE SET value = EXCLUDED.value
RETURNING series, period_start, value;
