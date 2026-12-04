-- Migration: DHS yearbook figures in national_stats
-- NOT YET APPLIED. Run in the Supabase SQL editor for project
-- lkssaokcpqilrfwagxnv, then change this line to the date it was applied
-- (Supabase migration name: national_stats_ohss_yearbook).
--
-- UK-born and all new green card holders (Table 3) and new citizens
-- (Table 22), with naturalization applications filed and denied (Table 21),
-- fiscal years 2015 to 2024, from the DHS Office of Homeland Security
-- Statistics Yearbook of Immigration Statistics 2024 (published June 2026).
-- Same figures as data/official-stats/ohss_uk_born_by_year.csv, which
-- scripts/official-stats/extract_ohss.py builds from the yearbook workbooks.
--
-- DHS counts by country of birth, not by embassy, and rounds to the nearest 10.
-- RETURNING lists the rows written; expect 60 the first time.

INSERT INTO public.national_stats
  (source, series, period_type, period_start, period_label, value, unit, source_title, source_url)
SELECT 'ohss_yearbook', s.series, 'fiscal_year', make_date(v.fy - 1, 10, 1), 'FY' || v.fy, s.val,
       CASE WHEN s.series LIKE '%applications%' THEN 'applications' ELSE 'persons' END,
       'DHS OHSS Yearbook of Immigration Statistics 2024 (Tables 3, 21, 22; published June 2026)',
       'https://ohss.dhs.gov/topics/immigration/yearbook/2024'
FROM (VALUES
  -- fy,  UK-born green cards, all green cards, UK-born naturalized, all naturalized, applications filed, denied
  (2015, 12590, 1051030, 10100, 730260, 783060,  75810),
  (2016, 12670, 1183510,  9560, 753060, 972150,  86030),
  (2017, 10950, 1127170,  9050, 707270, 986850,  83180),
  (2018,  9910, 1096610, 10540, 761900, 837170,  92630),
  (2019, 11340, 1031770, 12200, 843590, 830560,  97790),
  (2020,  9660,  707360,  8840, 628250, 967760,  80610),
  (2021,  9230,  740000, 11410, 813860, 789120,  85170),
  (2022,  9140, 1018350, 12980, 969380, 781080, 111640),
  (2023,  9720, 1172910, 10990, 878460, 827610, 100490),
  (2024,  9020, 1364090, 10790, 818570, 994130,  86410)
) AS v(fy, ukg, allg, ukn, alln, filed, denied)
CROSS JOIN LATERAL (VALUES
  ('uk_born_new_green_cards', v.ukg),
  ('all_new_green_cards', v.allg),
  ('uk_born_naturalized', v.ukn),
  ('all_naturalized', v.alln),
  ('all_naturalization_applications_filed', v.filed),
  ('all_naturalization_applications_denied', v.denied)
) AS s(series, val)
ON CONFLICT (source, series, period_start) DO UPDATE
  SET value = EXCLUDED.value, period_label = EXCLUDED.period_label,
      source_title = EXCLUDED.source_title, source_url = EXCLUDED.source_url
RETURNING series, period_label, value;
