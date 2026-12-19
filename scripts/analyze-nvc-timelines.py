"""NVC timelines members posted in 2026: welcome letter and document review waits.

Reads the private rows in data/private/nvc-timelines-2026.csv (not in git; see data/nvc-timelines-2026.md) and prints the
figures the NVC guide cites, then each wait by month with case counts.
Run: python3 scripts/analyze-nvc-timelines.py
"""
import csv
import statistics as st
from collections import defaultdict
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / 'data' / 'private' / 'nvc-timelines-2026.csv'
rows = list(csv.DictReader(open(DATA, newline='')))


def summary(vals):
    vals = sorted(vals)
    if not vals:
        return 'n=0'
    q = st.quantiles(vals, n=4) if len(vals) > 1 else [vals[0]] * 3
    flag = '  (fewer than 10: hide)' if len(vals) < 10 else '  (fewer than 30: flag)' if len(vals) < 30 else ''
    return f'n={len(vals):3d}  median {st.median(vals):5.1f}  middle half {q[0]:.0f}-{q[2]:.0f}{flag}'


def wl(keep):
    return [int(r['days_approval_to_welcome_letter']) for r in rows if r['days_approval_to_welcome_letter'] and keep(r)]


print(f'rows {len(rows)}')
print('\n== Approval to welcome letter (days) ==')
print('  2026 approvals        ', summary(wl(lambda r: r['approval_month'] >= '2026-01')))
print('  Aug-Nov 2026 approvals', summary(wl(lambda r: '2026-08' <= r['approval_month'] <= '2026-11')))


def by_month(col, month_col, label):
    g = defaultdict(list)
    for r in rows:
        if r[col] and r[month_col] and r['expedited'] == '0':
            g[r[month_col]].append(int(r[col]))
    print(f'\n== {label} ==')
    for m in sorted(g):
        print(f'  {m}  {summary(g[m])}')


by_month('days_approval_to_welcome_letter', 'approval_month', 'Approval to welcome letter, by approval month (days)')
by_month('days_documents_to_dq', 'documents_month', 'Documents submitted to DQ, by month submitted (days)')
by_month('days_dq_to_interview_letter', 'dq_month', 'DQ to interview letter, by DQ month (days, not expedited)')
