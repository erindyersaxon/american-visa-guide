// Official and community figures for /data/dashboard that are not in Supabase.
// Each block is the CSV the dashboard reads; edit the numbers here when the
// source publishes new ones. parseCsv returns rows of strings, as d3.csvParse
// does, so the calculations treat these and the CSV files alike.

export function parseCsv(text) {
  const rows = []
  let row = [], field = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') q = false
      else field += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      if (row.length > 1 || row[0] !== '') rows.push(row)
      row = []
    } else field += c
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  const [head, ...body] = rows
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])))
}

const CSV = {  // Spouse I-130 approvals posted in the Track My Visa Discord: days from escalating (letter sent or lawsuit filed) to approval. Same source as /data/escalations.
  esc_days: `step,days_to_approval
Demand letter,1
Demand letter,1
Demand letter,2
Demand letter,2
Demand letter,2
Demand letter,3
Demand letter,4
Demand letter,4
Demand letter,4
Demand letter,4
Demand letter,5
Demand letter,5
Demand letter,6
Demand letter,6
Demand letter,7
Demand letter,7
Demand letter,7
Demand letter,7
Demand letter,7
Demand letter,8
Demand letter,10
Demand letter,10
Demand letter,10
Demand letter,12
Demand letter,13
Demand letter,13
Demand letter,13
Demand letter,14
Demand letter,14
Demand letter,14
Demand letter,17
Demand letter,19
Demand letter,21
Demand letter,22
Demand letter,23
Demand letter,25
Demand letter,28
Demand letter,30
Demand letter,31
Demand letter,31
Demand letter,34
Demand letter,36
Demand letter,36
Demand letter,37
Demand letter,38
Demand letter,38
Demand letter,39
Demand letter,39
Demand letter,41
Demand letter,42
Demand letter,42
Demand letter,43
Demand letter,44
Demand letter,44
Demand letter,48
Demand letter,49
Demand letter,49
Demand letter,53
Demand letter,54
Demand letter,57
Demand letter,58
Demand letter,58
Demand letter,58
Demand letter,58
Demand letter,59
Demand letter,62
Demand letter,63
Demand letter,68
Demand letter,72
Demand letter,75
Demand letter,79
Demand letter,80
Demand letter,81
Demand letter,89
Demand letter,89
Demand letter,91
Demand letter,94
Demand letter,100
Demand letter,102
Demand letter,102
Demand letter,107
Demand letter,108
Demand letter,112
Demand letter,124
Writ of mandamus,1
Writ of mandamus,6
Writ of mandamus,7
Writ of mandamus,7
Writ of mandamus,9
Writ of mandamus,10
Writ of mandamus,12
Writ of mandamus,12
Writ of mandamus,14
Writ of mandamus,18
Writ of mandamus,20
Writ of mandamus,20
Writ of mandamus,21
Writ of mandamus,21
Writ of mandamus,21
Writ of mandamus,23
Writ of mandamus,24
Writ of mandamus,26
Writ of mandamus,28
Writ of mandamus,32
Writ of mandamus,32
Writ of mandamus,35
Writ of mandamus,39
Writ of mandamus,40
Writ of mandamus,42
Writ of mandamus,44
Writ of mandamus,44
Writ of mandamus,44
Writ of mandamus,46
Writ of mandamus,49
Writ of mandamus,50
Writ of mandamus,55
Writ of mandamus,56
Writ of mandamus,56
Writ of mandamus,59
Writ of mandamus,60
Writ of mandamus,62
Writ of mandamus,62
Writ of mandamus,66
Writ of mandamus,74
`,
  // Spouse I-130 approvals posted in the Track My Visa Discord in 2026, by month and the most formal step each person took.
  esc_monthly: `month,no_escalation,inquiries_expedite_review,demand_letter,writ_of_mandamus
2026-01,134,11,1,1
2026-02,82,3,0,0
2026-03,28,4,0,1
2026-04,18,9,2,1
2026-05,8,6,3,0
2026-06,8,0,6,1
2026-07,9,1,4,2
2026-08,2,9,20,7
2026-09,0,5,20,4
2026-10,2,10,13,10
2026-11,6,9,19,15
2026-12,5,7,13,9
`,
  // Months from filing to approval for every spouse approval from August 2026, by most formal step. Any priority date, urgent expedites included.
  esc_same: `most_formal_step,months_waited
No escalation mentioned,15.1
No escalation mentioned,17.0
No escalation mentioned,18.2
No escalation mentioned,19.2
No escalation mentioned,20.4
No escalation mentioned,20.6
No escalation mentioned,20.8
No escalation mentioned,20.8
No escalation mentioned,21.2
No escalation mentioned,21.4
No escalation mentioned,21.7
No escalation mentioned,21.8
No escalation mentioned,21.8
No escalation mentioned,23.5
No escalation mentioned,32.6
"Inquiries, expedite or review",5.6
"Inquiries, expedite or review",6.3
"Inquiries, expedite or review",8.5
"Inquiries, expedite or review",10.3
"Inquiries, expedite or review",10.6
"Inquiries, expedite or review",11.0
"Inquiries, expedite or review",11.3
"Inquiries, expedite or review",11.8
"Inquiries, expedite or review",12.0
"Inquiries, expedite or review",12.9
"Inquiries, expedite or review",13.1
"Inquiries, expedite or review",13.3
"Inquiries, expedite or review",13.3
"Inquiries, expedite or review",13.5
"Inquiries, expedite or review",13.7
"Inquiries, expedite or review",13.9
"Inquiries, expedite or review",14.5
"Inquiries, expedite or review",14.8
"Inquiries, expedite or review",15.0
"Inquiries, expedite or review",15.2
"Inquiries, expedite or review",15.3
"Inquiries, expedite or review",15.6
"Inquiries, expedite or review",16.2
"Inquiries, expedite or review",16.2
"Inquiries, expedite or review",16.7
"Inquiries, expedite or review",17.1
"Inquiries, expedite or review",17.2
"Inquiries, expedite or review",17.3
"Inquiries, expedite or review",17.4
"Inquiries, expedite or review",17.6
"Inquiries, expedite or review",17.7
"Inquiries, expedite or review",18.0
"Inquiries, expedite or review",18.0
"Inquiries, expedite or review",18.0
"Inquiries, expedite or review",18.9
"Inquiries, expedite or review",19.0
"Inquiries, expedite or review",19.9
"Inquiries, expedite or review",20.1
"Inquiries, expedite or review",20.4
"Inquiries, expedite or review",20.4
"Inquiries, expedite or review",20.8
"Inquiries, expedite or review",20.9
"Inquiries, expedite or review",21.1
"Inquiries, expedite or review",21.2
"Inquiries, expedite or review",21.3
"Inquiries, expedite or review",21.6
Demand letter,10.0
Demand letter,13.2
Demand letter,13.2
Demand letter,13.8
Demand letter,13.8
Demand letter,14.3
Demand letter,14.3
Demand letter,14.4
Demand letter,15.4
Demand letter,15.4
Demand letter,15.6
Demand letter,15.7
Demand letter,16.1
Demand letter,16.2
Demand letter,16.3
Demand letter,16.3
Demand letter,16.3
Demand letter,16.3
Demand letter,16.4
Demand letter,16.6
Demand letter,16.7
Demand letter,16.8
Demand letter,16.8
Demand letter,16.9
Demand letter,16.9
Demand letter,17.0
Demand letter,17.0
Demand letter,17.2
Demand letter,17.2
Demand letter,17.2
Demand letter,17.3
Demand letter,17.4
Demand letter,17.4
Demand letter,17.4
Demand letter,17.4
Demand letter,17.5
Demand letter,17.5
Demand letter,17.5
Demand letter,17.5
Demand letter,17.6
Demand letter,17.6
Demand letter,17.7
Demand letter,17.9
Demand letter,17.9
Demand letter,17.9
Demand letter,18.0
Demand letter,18.2
Demand letter,18.2
Demand letter,18.2
Demand letter,18.3
Demand letter,18.5
Demand letter,18.5
Demand letter,18.5
Demand letter,18.6
Demand letter,18.7
Demand letter,18.7
Demand letter,19.2
Demand letter,19.3
Demand letter,19.5
Demand letter,19.5
Demand letter,19.6
Demand letter,19.7
Demand letter,19.9
Demand letter,19.9
Demand letter,20.0
Demand letter,20.2
Demand letter,20.3
Demand letter,20.3
Demand letter,20.3
Demand letter,20.4
Demand letter,20.5
Demand letter,20.5
Demand letter,20.6
Demand letter,20.8
Demand letter,20.8
Demand letter,20.9
Demand letter,21.0
Demand letter,21.2
Demand letter,21.2
Demand letter,21.4
Demand letter,21.7
Demand letter,22.0
Demand letter,22.3
Demand letter,24.1
Demand letter,24.6
Writ of mandamus,13.8
Writ of mandamus,14.2
Writ of mandamus,15.1
Writ of mandamus,15.2
Writ of mandamus,15.3
Writ of mandamus,15.9
Writ of mandamus,16.7
Writ of mandamus,17.0
Writ of mandamus,17.0
Writ of mandamus,17.1
Writ of mandamus,17.2
Writ of mandamus,17.5
Writ of mandamus,17.5
Writ of mandamus,17.6
Writ of mandamus,17.6
Writ of mandamus,18.1
Writ of mandamus,18.3
Writ of mandamus,18.4
Writ of mandamus,18.6
Writ of mandamus,18.7
Writ of mandamus,18.9
Writ of mandamus,19.1
Writ of mandamus,19.3
Writ of mandamus,19.3
Writ of mandamus,19.4
Writ of mandamus,19.8
Writ of mandamus,19.8
Writ of mandamus,20.1
Writ of mandamus,20.5
Writ of mandamus,20.6
Writ of mandamus,21.0
Writ of mandamus,21.0
Writ of mandamus,21.6
Writ of mandamus,22.0
Writ of mandamus,23.4
Writ of mandamus,23.6
Writ of mandamus,23.7
Writ of mandamus,23.8
Writ of mandamus,24.3
Writ of mandamus,25.1
Writ of mandamus,25.4
Writ of mandamus,26.6
Writ of mandamus,26.8
Writ of mandamus,29.2
Writ of mandamus,30.3
`,
  // August to December 2026 spouse approvals that mentioned each escalation step. People could mention more than one.
  esc_used: `step,approvals_mentioning,of_approvals
Congressional or Senate inquiry,114,185
Demand letter,113,185
Writ of mandamus,45,185
Expedite request,36,185
White House inquiry,27,185
Review request,25,185
Ombudsman,16,185
`,
  // 2026 spouse approvals: how long the member had waited when they sent a demand letter (no lawsuit) or filed a writ. Dated cases only.
  esc_wait: `step,waited,approvals
Demand letter,Under 16 months,22
Demand letter,16 to 18 months,35
Demand letter,18 to 20 months,12
Demand letter,20 months or more,8
Writ of mandamus,Under 16 months,7
Writ of mandamus,16 to 18 months,12
Writ of mandamus,18 to 20 months,9
Writ of mandamus,20 months or more,9
`,
  // USCIS family-preference (F1 to F4) I-130 petitions received, approved and denied each quarter. Same figures as /data/i130-us.
  i130_pref: `quarter,fiscal_quarter,received,approved,denied
Oct–Dec 2023,FY2024 Q1,61384,15781,13901
Jan–Mar 2024,FY2024 Q2,72303,14043,6454
Apr–Jun 2024,FY2024 Q3,59909,9964,13440
Jul–Sep 2024,FY2024 Q4,58004,19398,12930
Oct–Dec 2024,FY2025 Q1,67593,18591,7371
Jan–Mar 2025,FY2025 Q2,66182,15023,8931
Apr–Jun 2025,FY2025 Q3,58328,15627,17707
Jul–Sep 2025,FY2025 Q4,51382,18496,13156
Oct–Dec 2025,FY2026 Q1,47649,21035,10968
Jan–Mar 2026,FY2026 Q2,37808,13402,10182
Apr–Jun 2026,FY2026 Q3,39905,7951,8883
Jul–Sep 2026,FY2026 Q4,39918,12492,10573
`,
  // Report of the Visa Office, fiscal years 2015 to 2024: immigrant visas issued at London, and UK-born immediate relatives at any post.
  london_fy: `fiscal_year,london_all_immigrant_visas,uk_born_immediate_relatives_worldwide
2015,4099,1895
2016,4231,1987
2017,3816,1610
2018,3870,1502
2019,3898,1575
2020,2299,1117
2021,2956,1602
2022,4755,1138
2023,4399,1509
2024,4369,1434
`,
  // DHS Yearbook 2024 (Table 10): new green cards by route, UK-born against everyone.
  uk_categories: `category,uk_born,share_uk_born_pct,share_everyone_pct
"Spouses, parents and children of US citizens (immediate relatives)",5350,59,49
Through a job (employment-based),3300,37,13
Other family of citizens and green card holders (F1 to F4),270,3,14
Other routes,50,0.6,4.6
Diversity visa lottery,30,0.3,3.7
Refugees and asylees,20,0.2,16
`,
  // DHS Yearbook tables 8 to 11 by route (Table 10): immediate relatives who arrived on an immigrant visa or adjusted status in the US.
  // Same figures as data/official-stats/ohss_route_uk_born.csv.
  uk_route: `fiscal_year,uk_born_visa,uk_born_adjusted,all_visa,all_adjusted
2015,1901,4580,234874,230194
2016,2004,4844,309404,257302
2017,1687,4261,264277,252231
2018,1522,3487,241640,237321
2019,1642,4561,194291,311474
2020,1074,3181,111074,210074
2021,1450,3750,144568,240828
2022,1216,2988,210576,217692
2023,1350,3520,235760,315830
2024,1460,3890,269230,403010
`,
  // DHS Legal Immigration and Adjustment of Status Report, Table 1B, fiscal year 2025, all countries.
  // Same figures as data/official-stats/ohss_route_by_relationship.csv.
  route_by_relationship: `relationship,visa,adjusted
Spouses of US citizens,103830,277580
Children of US citizens,51480,28330
Parents of US citizens,107400,115910
Family preference (F1 to F4),186060,10680
`,
  // DHS Yearbook 2024: UK-born new citizens and new green card holders by state of residence, top 12 states.
  uk_born_states: `state,uk_born_new_citizens,uk_born_green_cards
California,2030,1480
Florida,1030,840
New York,1000,1050
Texas,810,870
New Jersey,490,340
North Carolina,400,290
Georgia,380,310
Washington,380,250
Massachusetts,370,340
Virginia,310,240
Pennsylvania,300,230
Illinois,260,290
`,
  // State Department monthly reports: family-based immigrant visas issued worldwide, nationals of the 75 pause countries and everyone else.
  worldwide: `month,pause_countries,other_countries,total
2024-08,19121,28372,47493
2024-09,19992,24893,44885
2024-10,22123,25813,47936
2024-11,17271,20143,37414
2024-12,18711,20605,39316
2025-01,16625,25313,41938
2025-02,16663,24600,41263
2025-03,14903,26532,41435
2025-04,15094,22434,37528
2025-05,14023,23343,37366
2025-06,13766,21339,35105
2025-07,14508,21741,36249
2025-08,15348,19017,34365
2025-09,15897,22300,38197
2025-10,16670,25476,42146
2025-11,13988,20563,34551
2025-12,16343,22968,39311
2026-01,7272,22777,30049
2026-02,372,21849,22221
`,
}

export const STATIC = Object.fromEntries(Object.entries(CSV).map(([k, t]) => [k, parseCsv(t)]))
