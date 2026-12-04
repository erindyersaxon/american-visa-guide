"""Extract UK-born figures from the DHS Yearbook of Immigration Statistics into CSV.

Source workbooks: ohss.dhs.gov > Yearbook of Immigration Statistics > Yearbook 2024
  - Lawful Permanent Residents tables (e.g. 2026_0604_ohss_yearbook_lawful_permanent_residents_fy2024.xlsx)
  - Naturalizations tables (e.g. 2026_0604_ohss_yearbook_naturalizations_fy2024.xlsx)

Usage (needs openpyxl):
  python3 scripts/official-stats/extract_ohss.py LPR.xlsx NATZ.xlsx data/official-stats

Writes three files:
  ohss_uk_born_by_year.csv    UK-born and all new green card holders and new citizens, FY2015 onwards
                              (Tables 3 and 22), with naturalization applications filed and denied (Table 21)
  ohss_uk_born_by_class.csv   new green card holders by broad class, UK-born and all (Table 10), latest year
  ohss_uk_born_by_state.csv   UK-born new green card holders and new citizens by state of residence
                              (LPR and NATZ Supplemental Table 1), latest year

DHS counts by country of birth, not by the embassy that issued a visa, and rounds counts to the nearest 10.
"D" (withheld for privacy) and "-" (zero) are written as empty and 0.
"""
import csv, os, re, sys
import openpyxl

LPR, NATZ, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
COUNTRY = 'United Kingdom'


def rows(path, sheet):
    ws = openpyxl.load_workbook(path, read_only=True, data_only=True)[sheet]
    return [list(r) for r in ws.iter_rows(values_only=True)]


def label(v):
    # Footnote digits ride on labels ("1907 2", "Military1"); keep the text only
    if v is None: return ''
    s = re.sub(r'\s+\d+$', '', str(v).strip())
    return re.sub(r'(?<=[A-Za-z])\d+$', '', s)


def n(v):
    if v is None or v in ('D', 'X', 'NA'): return ''
    if v == '-': return 0
    return int(v)


def header_and(rs, first_col):
    """Return (header, {row label: row}) for a table whose header row starts with first_col."""
    h = next(i for i, r in enumerate(rs) if r and str(r[0] or '').startswith(first_col))
    body = {}
    for r in rs[h + 1:]:
        k = label(r[0])
        if k and k not in body: body[k] = r  # first match: the country rows come after REGION totals
    return rs[h], body


def by_year():
    hdr3, t3 = header_and(rows(LPR, 'Table 3'), 'Region and country of birth')
    hdr22, t22 = header_and(rows(NATZ, 'Table 22'), 'Region and country of birth')
    t21 = {label(r[0]): r for r in rows(NATZ, 'Table 21') if r and label(r[0]).isdigit()}
    years = [int(y) for y in hdr3[1:] if y]
    out = []
    for i, y in enumerate(years, 1):
        j = hdr22.index(y) if y in hdr22 else hdr22.index(str(y))
        a = t21[str(y)]
        out.append(dict(fiscal_year=y,
                        uk_born_new_green_cards=n(t3[COUNTRY][i]), all_new_green_cards=n(t3['Total'][i]),
                        uk_born_naturalized=n(t22[COUNTRY][j]), all_naturalized=n(t22['Total'][j]),
                        all_naturalization_applications_filed=n(a[1]),
                        all_naturalization_applications_denied=n(a[6])))
    return out


def by_class():
    hdr, t = header_and(rows(LPR, 'Table 10'), 'Region and country of birth')
    return [dict(broad_class=hdr[i], uk_born=n(t[COUNTRY][i]), all=n(t['Total'][i]))
            for i in range(2, len(hdr)) if hdr[i]]


def by_state():
    hl, tl = header_and(rows(LPR, 'LPRSuppTable 1'), 'Region and country of birth')
    hn, tn = header_and(rows(NATZ, 'NATZSuppTable1'), 'Region and country of birth')
    states = [s for s in hl[2:] if s and s != 'Unknown']
    return [dict(state=s,
                 uk_born_new_green_cards=n(tl[COUNTRY][hl.index(s)]),
                 uk_born_naturalized=n(tn[COUNTRY][hn.index(s)]) if s in hn else '')
            for s in states]


def write(name, data):
    with open(os.path.join(OUT, name), 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(data[0])); w.writeheader(); w.writerows(data)
    print(f'{name}: {len(data)} rows')


write('ohss_uk_born_by_year.csv', by_year())
write('ohss_uk_born_by_class.csv', by_class())
write('ohss_uk_born_by_state.csv', by_state())
