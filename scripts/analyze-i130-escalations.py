"""Escalation trends in self-reported 2026 I-130 approvals.

Reads the private rows in data/private/i130-approvals-2026.csv (not in git; see data/i130-approvals-2026.md) and prints:
method mix and waits by period, same-queue-position comparison, and how soon
approval followed a demand letter or WOM. Run: python3 scripts/analyze-i130-escalations.py
"""
import csv
import statistics as st
from collections import Counter, defaultdict
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data' / 'private' / 'i130-approvals-2026.csv'
LEVELS = ['None mentioned', 'Inquiries only', 'Expedite', 'Review request', 'Demand letter', 'WOM']


def strongest(m):
    if 'M' in m: return 'WOM'
    if 'D' in m: return 'Demand letter'
    if 'Q' in m: return 'Review request'
    if 'E' in m: return 'Expedite'
    if any(c in m for c in 'CWOKFA'): return 'Inquiries only'
    return 'None mentioned'


def med(xs):
    return round(st.median(xs), 1) if xs else '-'


rows = list(csv.DictReader(open(DATA)))
for r in rows:
    r['lvl'], r['per'], r['wait'] = strongest(r['methods']), r['period'], float(r['wait_months'])

S = [r for r in rows if r['category'] == 'spouse' and not r['per'].startswith('0')
     and r['urgent_expedite_recent_pd'] == '0']
print('rows', len(rows), dict(Counter(r['category'] for r in rows)), '| spousal 2026 analysed', len(S))

print('\n== Spousal: strongest step by period (n, share, median months PD->approval) ==')
for p in sorted({r['per'] for r in S}):
    g = [r for r in S if r['per'] == p]
    print(f'\n{p}: n={len(g)}  median wait {med([r["wait"] for r in g])}')
    for lv in LEVELS:
        h = [r for r in g if r['lvl'] == lv]
        if h:
            print(f'  {lv:15s} {len(h):4d} {100*len(h)/len(g):5.1f}%  wait {med([r["wait"] for r in h])}')

print('\n== Spousal approvals by month: demand letter / WOM use ==')
by_month = defaultdict(list)
for r in S:
    by_month[r['approval_month']].append(r)
for k in sorted(by_month):
    g = by_month[k]
    dl = sum('D' in r['methods'] for r in g)
    wm = sum('M' in r['methods'] for r in g)
    print(f'  {k}: n={len(g):3d}  DL {dl:3d} ({100*dl/len(g):3.0f}%)  WOM {wm:3d} ({100*wm/len(g):3.0f}%)  median wait {med([r["wait"] for r in g])}')

print('\n== Aug-Dec approvals with PD Feb-Apr 2025 (same queue position) ==')
g = [r for r in S if r['per'].startswith('3') and '2025-02' <= r['priority_month'] <= '2025-04']
for lv in LEVELS:
    h = sorted((r for r in g if r['lvl'] == lv), key=lambda r: r['wait'])
    if h:
        print(f'  {lv:15s} n={len(h):3d}  median wait {med([r["wait"] for r in h])}  median approval month {h[len(h)//2]["approval_month"]}')


def lag(key, label, keep=lambda r: True):
    x = sorted(int(r[key]) for r in rows if r[key] and keep(r) and int(r[key]) >= 0)
    print(f'\n== Days from {label} to approval: n={len(x)} median {st.median(x)} '
          f'p25 {x[len(x)//4]} p75 {x[3*len(x)//4]} max {x[-1]}  within 14 days: {sum(v <= 14 for v in x)}')


lag('days_demand_letter_to_approval', 'demand letter (no WOM filed)', lambda r: 'M' not in r['methods'])
lag('days_wom_to_approval', 'WOM filed/served')

print('\n== Aug-Dec spousal: petitioner interview share by strongest step ==')
g = [r for r in S if r['per'].startswith('3')]
for lv in LEVELS:
    h = [r for r in g if r['lvl'] == lv]
    if h:
        print(f'  {lv:15s} {sum(r["petitioner_interview"] == "1" for r in h)}/{len(h)}')

print('\n== RFE or NOID reported (all categories; blank = not said or not matched) ==')
def rfe_share(key):
    g = defaultdict(lambda: [0, 0])
    for r in rows:
        v = r['rfe_or_noid_reported']
        if v:
            k = key(r)
            g[k][0] += v == '1'
            g[k][1] += 1
    for k in sorted(g):
        a, n = g[k]
        print(f'  {k}: {a}/{n} ({100 * a / n:.0f}%)')
print(' By approval quarter:')
rfe_share(lambda r: f"{r['approval_month'][:4]} Q{(int(r['approval_month'][5:]) - 1) // 3 + 1}")
print(' By filing half-year (priority date):')
rfe_share(lambda r: f"{r['priority_month'][:4]} H{1 if int(r['priority_month'][5:]) <= 6 else 2}")
