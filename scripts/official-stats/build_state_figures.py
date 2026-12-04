#!/usr/bin/env python3
"""Official FY state figures for the Life in the USA map.

Usage:
  python3 scripts/official-stats/build_state_figures.py STATE_DATA.csv [YEAR]

STATE_DATA.csv is the DHS OHSS state data download (for example
2026_0805_ohss_state_data_2013-2024_1.csv). UK-born figures come from
data/official-stats/ohss_uk_born_by_state.csv, which extract_ohss.py builds
from the yearbook workbooks.

Writes:
  data/official-stats/ohss_state_fy<YEAR>.csv   (open data copy)
  public/data/official-states.json              (read by public/life.html)
Standard library only.
"""
import csv, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = sys.argv[1]
year = sys.argv[2] if len(sys.argv) > 2 else '2024'

def num(v):
    v = (v or '').strip().replace(',', '')
    return int(float(v)) if v not in ('', 'D', 'H', '-', 'N/A') else None

uk = {r['state']: r for r in csv.DictReader(open(os.path.join(ROOT, 'data/official-stats/ohss_uk_born_by_state.csv'), newline='', encoding='utf-8-sig'))}

rows = []
for r in csv.DictReader(open(src, newline='', encoding='utf-8-sig')):
    if r['Year'] != year:
        continue
    u = uk.get(r['State'], {})
    rows.append({
        'state': r['State'],
        'new_green_cards': num(r['Lawful Permanent Residents Total']),
        'new_green_cards_rank': num(r['Lawful Permanent Residents Rank']),
        'already_in_us': num(r['Adjustments Total']),
        'new_arrivals': num(r['New Arrivals Total']),
        'naturalized': num(r['Naturalizations Total']),
        'naturalized_rank': num(r['Naturalizations Rank']),
        'uk_born_new_green_cards': num(u.get('uk_born_new_green_cards')),
        'uk_born_naturalized': num(u.get('uk_born_naturalized')),
    })
if not rows:
    sys.exit(f'No rows for {year} in {src}')
rows.sort(key=lambda r: r['state'])

out_csv = os.path.join(ROOT, f'data/official-stats/ohss_state_fy{year}.csv')
with open(out_csv, 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]))
    w.writeheader()
    for r in rows:
        w.writerow({k: '' if v is None else v for k, v in r.items()})

out_json = os.path.join(ROOT, 'public/data/official-states.json')
with open(out_json, 'w') as f:
    json.dump({
        'fiscal_year': int(year),
        'states_ranked': len(rows),
        'source': 'DHS Office of Homeland Security Statistics: state immigration data and Yearbook of Immigration Statistics 2024',
        'source_url': 'https://ohss.dhs.gov/topics/immigration/yearbook/2024',
        'states': {r.pop('state'): r for r in rows},
    }, f, indent=0, separators=(',', ':'))
    f.write('\n')
print(f'{len(rows)} states -> {os.path.relpath(out_csv, ROOT)}, {os.path.relpath(out_json, ROOT)}')
