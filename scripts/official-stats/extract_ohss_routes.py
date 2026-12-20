"""Extract DHS counts of new green card holders by route (immigrant visa or adjustment of status) into CSV.

Source workbooks, all from ohss.dhs.gov:
  - Yearbook tables 8 to 11 broken out by new arrivals and adjustments, FY2015 to FY2024 (Table 10)
    /topics/immigration/lawful-permanent-residents/lpr-yearbook-tables-8-11-expanded
  - Legal Immigration and Adjustment of Status Report, fourth quarter, FY2016 to FY2025 (Table 1B)
    /topics/immigration/legal-immigration-and-adjustment-status-report

Usage (standard library only): put the workbooks in one folder, under any names, then
  python3 scripts/official-stats/extract_ohss_routes.py FOLDER data/official-stats

Writes two files:
  ohss_route_uk_born.csv          immediate relatives by route, UK-born and all, by fiscal year
  ohss_route_by_relationship.csv  family green cards by route and relationship, all countries, by fiscal year

"New arrivals" entered the US on an immigrant visa. "Adjustments" were already in the US.
The script stops if a column heading is missing or the parts do not add up to the published total.
"""
import csv, glob, os, re, sys, zipfile
import xml.etree.ElementTree as ET

M = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'
IR = 'Immediate relatives of U.S. citizens'


def col(ref):
    n = 0
    for ch in re.match('[A-Z]+', ref).group(): n = n * 26 + ord(ch) - 64
    return n


def load(path):
    """{sheet name: [{column number: text}, ...]}, blank cells and rows left out."""
    z = zipfile.ZipFile(path)
    strings = [''.join(t.text or '' for t in si.iter(M + 't')) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall(M + 'si')]
    target = {r.get('Id'): r.get('Target').lstrip('/') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    out = {}
    for sh in ET.fromstring(z.read('xl/workbook.xml')).find(M + 'sheets'):
        t = target[sh.get(R)]
        rows = []
        for r in ET.fromstring(z.read(t if t.startswith('xl/') else 'xl/' + t)).iter(M + 'row'):
            d = {}
            for c in r.findall(M + 'c'):
                v = c.find(M + 'v')
                if v is None: continue
                s = (strings[int(v.text)] if c.get('t') == 's' else v.text).strip()
                if s: d[col(c.get('r'))] = s
            if d: rows.append(d)
        out[sh.get('name')] = rows
    return out


def n(s):
    return 0 if s == '-' else int(float(s.replace(',', '')))


def fiscal_year(rows):
    return int(re.search(r'FISCAL YEAR (\d{4})', ' '.join(v for d in rows[:6] for v in d.values()), re.I).group(1))


def groups(rows):
    """Columns where 'Adjustments of status' and 'New arrivals' start, when one sheet holds both."""
    at = {}
    for d in rows[:9]:
        for c, v in d.items():
            if re.match('adjustments? of status$', v, re.I): at['adjustments'] = c
            if re.match('new arrivals$', v, re.I): at['new_arrivals'] = c
    return at


def uk_born(book):
    """Table 10: immediate relatives by route, for the UK and for everyone."""
    found, year = {}, None
    for name, rows in book.items():
        if not re.match(r'Table 10\b', name): continue
        year = fiscal_year(rows)
        cols = next(sorted(c for c, v in d.items() if v == IR) for d in rows if IR in d.values())
        if len(cols) == 1:  # FY2023 on: one sheet per route
            where = {'adjustments' if 'adj' in name.lower() else 'new_arrivals': cols[0]}
        else:
            at = groups(rows)
            where = {k: next(c for c in reversed(cols) if c >= at[k]) if k == max(at, key=at.get) else cols[0] for k in at}
        for who, label in (('uk_born', 'United Kingdom'), ('all', 'Total')):
            d = next(d for d in rows if d.get(1) == label and re.match(r'[\d,.]+$', d.get(2, '')))
            for route, c in where.items(): found[f'{who}_{route}'] = n(d[c])
    assert len(found) == 4, (year, found)
    return dict(fiscal_year=year, **{k: found[k] for k in ('uk_born_new_arrivals', 'uk_born_adjustments', 'all_new_arrivals', 'all_adjustments')})


RELATIONSHIPS = [('spouses', ['Spouses']), ('children', ['Children']), ('parents', ['Parents']),
                 ('family_preference', ['First:', 'Second:', 'Third:', 'Fourth:'])]


def by_relationship(book):
    """Table 1B: spouses, children and parents of citizens, and the family preference classes, by route."""
    rows = next(r for k, r in book.items() if re.match(r'Table 1B', k))
    year, at = fiscal_year(rows), groups(rows)

    def line(start):
        # Children carry a footnote digit in some years; the full word match keeps "Children born abroad" out.
        want = re.compile(re.escape(start) + (r'' if start.endswith(':') else r'\s*\d*$'))
        return next(d for d in rows if want.match(d.get(1, '')))

    out = []
    for rel, starts in RELATIONSHIPS:
        ls = [line(s) for s in starts]
        a, b, total = (sum(n(d[c]) for d in ls) for c in (at['new_arrivals'], at['adjustments'], 2))
        assert abs(a + b - total) <= 10 * len(ls) * 2, (year, rel, a, b, total)
        out.append(dict(fiscal_year=year, relationship=rel, new_arrivals=a, adjustments=b))
    ir = next(d for d in rows if d.get(1) == IR)
    for k in ('new_arrivals', 'adjustments'):
        assert abs(sum(r[k] for r in out[:3]) - n(ir[at[k]])) <= 30, (year, k)
    return out


def write(folder, name, data):
    with open(os.path.join(folder, name), 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(data[0]), lineterminator='\n'); w.writeheader(); w.writerows(data)
    print(f'{name}: {len(data)} rows')


if __name__ == '__main__':
    src, out = sys.argv[1:3]
    uk, rel = [], []
    for path in sorted(glob.glob(os.path.join(src, '*.xlsx'))):
        book = load(path)
        if any(re.match(r'Table 1B', k) for k in book): rel += by_relationship(book)
        elif any(re.match(r'Table 10\b', k) for k in book): uk.append(uk_born(book))
    uk.sort(key=lambda r: r['fiscal_year']); rel.sort(key=lambda r: r['fiscal_year'])
    assert len({r['fiscal_year'] for r in uk}) == len(uk) and len({r['fiscal_year'] for r in rel}) * 4 == len(rel), 'a year appears twice'
    write(out, 'ohss_route_uk_born.csv', uk)
    write(out, 'ohss_route_by_relationship.csv', rel)
