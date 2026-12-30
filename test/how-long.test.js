const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const html = read('public/data/how-long.html');
// A shared-fact mark holds only a figure, so it adds no space.
const text = (s) => s.replace(/<(span|time) data-fact(?:-review)?="[^"]*"[^>]*>([^<]*)<\/\1>/g, '$2').replace(/<[^>]+>/g, ' ').replace(/&ndash;/g, '–').replace(/&rsquo;/g, '’')
  .replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/’/g, "'");
const [head, ...rows] = read('data/timeline-lines.csv').trim().split('\n').map((l) => l.split(','));
const last = Object.fromEntries(head.map((h, i) => [h, rows.at(-1)[i]]));

test('the log has the agreed columns', () => {
  assert.deepEqual(head, ['checked_on', 'i130_front_pd', 'nvc_review_days', 'london_last_dq',
    'london_last_letter', 'range_low', 'range_high']);
});

test('the page matches the newest row of the log', () => {
  const t = text(html);
  assert.match(html, new RegExp(`<time datetime="${last.checked_on}">`));
  assert.ok(t.includes(`plan for about ${last.range_low} to ${last.range_high} months`));
  assert.ok(t.includes(`about ${last.nvc_review_days} days behind`));
});

test('the phases add up to the total', () => {
  const section = html.slice(html.indexOf('id="phases"'), html.indexOf('id="scenarios"'));
  const trs = section.match(/<tr>[\s\S]*?<\/tr>/g).slice(1).map((tr) =>
    [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]).match(/\d+(\.\d+)?/g).map(Number)));
  assert.equal(trs.length, 4);
  const total = trs.pop();
  total.forEach((want, col) => want.forEach((n, i) =>
    assert.equal(Math.round(trs.reduce((sum, r) => sum + (r[col][i] ?? r[col][0]), 0)), n,
      `column ${col}, value ${i}`)));
});

test('every table header says what it heads', () => {
  for (const th of html.match(/<th\b[^>]*>/g)) assert.match(th, /scope="(col|row)"/, th);
});

test('Track My Visa is always a link', () => {
  const outside = html.replace(/<a\b[\s\S]*?<\/a>/g, '').replace(/<head>[\s\S]*?<\/head>/, '');
  assert.doesNotMatch(outside, /Track My Visa/);
  assert.match(html, /href="https:\/\/trackmyvisa\.com/);
});

test('the page labels its estimates and says when to distrust them', () => {
  const t = text(html);
  for (const s of ['my planning estimate, not a measurement', 'nobody can give you a date',
    'This is my weakest estimate', 'moved again to January 2027',
    'These are scenarios, not probabilities', 'more than six weeks old']) assert.ok(t.includes(s), s);
});

test('every page loads the same build of the sidebar', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    return e.isDirectory() ? (e.name === 'pagefind' ? [] : walk(p)) : p.endsWith('.html') ? [p] : [];
  });
  const builds = new Set(walk(path.join(ROOT, 'public')).flatMap((f) =>
    [...fs.readFileSync(f, 'utf8').matchAll(/section-nav\.js(?:\?v=([0-9a-z]+))?"/g)].map((m) => m[1] || `none: ${f}`)));
  assert.equal(builds.size, 1, [...builds].join(', '));
});

test('newcomers can find the page', () => {
  for (const p of ['guide.html', 'index.html', 'data/wait-times.html', 'guide/i130.html'])
    assert.match(read(`public/${p}`), /href="\/data\/how-long"/, p);
  assert.match(read('public/sitemap.xml'), /<loc>https:\/\/www\.americanvisaguide\.com\/data\/how-long<\/loc>/);
  const { redirects } = JSON.parse(read('vercel.json'));
  for (const source of ['/guide/how-long.html', '/guide/how-long', '/data/how-long.html'])
    assert.deepEqual(redirects.find((r) => r.source === source),
      { source, destination: '/data/how-long', permanent: true }, source);
});

// The Guide Hub links here for timings and carries none of its own: one
// wording per figure, kept on / and /data/how-long (GUIDE_HUB_REVIEW.md, G1).
test('the hub links here and repeats no wait figures', () => {
  const hub = read('public/guide.html');
  const main = hub.slice(hub.indexOf('<main'), hub.indexOf('</main>'));
  assert.match(main, /href="\/data\/how-long"/);
  assert.doesNotMatch(main, /Typical wait|days behind|\d+-day average/);
});

// stage.css turns every row of a plain table into its own table at 600px and
// below, so columns stop lining up. These tables opt out.
test('tables keep their columns aligned on a phone', () => {
  for (const t of html.match(/<table\b[^>]*>/g)) assert.match(t, /\bwrap-table\b/, t);
  const css = read('public/css/stage.css');
  for (const rule of [/table\.wrap-table \{[^}]*display: table;[^}]*white-space: normal/,
    /table\.wrap-table thead \{[^}]*table-header-group/, /table\.wrap-table tbody \{[^}]*table-row-group/,
    /table\.wrap-table tr \{[^}]*table-row/]) assert.match(css, rule);
});

// Monthly-review guards: each of these once let a half-finished update through.
const cells = (() => {
  const section = html.slice(html.indexOf('id="phases"'), html.indexOf('id="scenarios"'));
  return section.match(/<tr>[\s\S]*?<\/tr>/g).slice(1).map((tr) =>
    [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => text(m[1]).trim()));
})();
const nums = (s) => s.match(/\d+(\.\d+)?/g).map(Number);
// Day, full month, year: 14 July 2026.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

test('the total row matches the range in the log', () => {
  assert.deepEqual(nums(cells[3][1]), [Number(last.range_low), Number(last.range_high)]);
});

test('in every row, added is plan minus before', () => {
  for (const [before, plan, added] of cells) {
    const [b] = nums(before);
    assert.deepEqual(nums(added), nums(plan).map((n) => n - b), `${before} | ${plan} | ${added}`);
  }
});

test('the dates in the log are the dates on the page', () => {
  const t = text(html);
  for (const k of ['i130_front_pd', 'london_last_dq', 'london_last_letter'])
    assert.ok(t.includes(longDate(last[k])), `${k}: ${longDate(last[k])}`);
});

test('the review date readers see is the machine-readable one', () => {
  const [, iso, shown] = html.match(/<time datetime="([^"]+)">([^<]+)<\/time>/);
  assert.equal(shown, longDate(iso));
});

test('the method section uses the ranges in the table', () => {
  const t = text(html);
  ['I-130', 'NVC', 'London'].forEach((name, i) =>
    assert.ok(t.includes(`${name}, ${cells[i][1]}`), `${name}, ${cells[i][1]}`));
  assert.ok(t.includes(`The low end of my ${cells[0][1]} assumes`));
});

test('the wording does not contradict the numbers', () => {
  const t = text(html);
  assert.doesNotMatch(t, /don't combine the best case/); // the low total adds every low figure
  assert.doesNotMatch(t, /At half speed/);               // half of what?
  assert.ok(t.includes('it needs every phase to go at its faster figure'));
  assert.doesNotMatch(t, /filings ahead/);
  // Erin chose the 28 to 42 month headline on 2026-12-19. The 42 is not a ceiling.
  assert.doesNotMatch(t.slice(0, t.lastIndexOf('Page history')), /up to about 42/);
  assert.ok(t.includes('NVC, then London. No one can estimate London until drops are regular again.'));
  assert.ok(t.includes('27.5 months for 8 in 10 cases'));
});

// Moved from the Guide menu to the Data section on 2026-12-02.
test('the page lives in the Data section, not the Guide menu', () => {
  const nav = read('public/js/nav.js');
  const start = nav.indexOf('id="nav-guide-menu"');
  const menu = nav.slice(start, nav.indexOf('</ul>', start));
  assert.deepEqual([...menu.matchAll(/href="([^"]+)"/g)].map((m) => m[1]),
    ['/guide', '/life', '/naturalization']);
  assert.doesNotMatch(nav, /how-long/);
  const snav = read('public/js/section-nav.js');
  const start2 = snav.indexOf('data: {');
  const data = snav.slice(start2, snav.indexOf('\n    },\n', start2));
  assert.match(data, /href: '\/data\/how-long'/);
  assert.match(html, /section-nav\.js\?v=[^"]*" data-section="data"/);
  assert.match(html, /class="avg-crumbs"[\s\S]*?href="\/data">Data</);
});

// The scenarios are sums on USCIS's published counts. Recalculate them, so a new
// quarter in ir_quarterly.csv fails here until the page is updated.
const quarters = (() => {
  const [h, ...ls] = read('data/official-stats/ir_quarterly.csv').trim().split('\n').map((l) => l.split(','));
  return ls.map((l) => Object.fromEntries(h.map((k, i) => [k, l[i]])));
})();
const decided = (q) => Number(q.ir_approved) + Number(q.ir_denied);

test('each USCIS pace scenario follows from the USCIS counts and the phase table', () => {
  const start = html.indexOf('id="scenarios"');
  assert.ok(start > 0, 'no scenarios section');
  const section = html.slice(start, html.indexOf('</section>', start));
  // The scenario table is the first table; the drop-down's USCIS table comes later.
  const table = section.slice(0, section.indexOf('</table>'));
  const shown = table.match(/<tr>[\s\S]*?<\/tr>/g).slice(1).map((tr) =>
    [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => nums(text(m[1]).replace(/,/g, ''))));
  // The site uses medians: the first pace is the median of the last four quarters.
  const four = quarters.slice(-4).map(decided).sort((p, q) => p - q);
  const median = (four[1] + four[2]) / 2;
  const paces = [median, decided(quarters.at(-2)), decided(quarters.at(-1))];
  const [nvc, london] = [nums(cells[1][1]), nums(cells[2][1])];
  assert.deepEqual(shown, paces.map((pace) => {
    const months = Math.round(Number(quarters.at(-1).ir_pending) / pace * 3);
    return [[Math.round(pace / 1000) * 1000], [months], [months + nvc[0] + london[0], months + nvc[1] + london[1]]];
  }));
  // The headline's high end is the latest pace continuing.
  assert.equal(shown.at(-1)[2][1], Number(last.range_high));
});

test('the quarter chart and the USCIS yearly-rate drop-down follow from the USCIS counts', () => {
  const start = html.indexOf('id="scenarios"');
  const section = html.slice(start, html.indexOf('</section>', start));
  const last4 = quarters.slice(-4), dec = last4.map(decided), sorted = dec.slice().sort((p, q) => p - q);
  const median = (sorted[1] + sorted[2]) / 2, total = dec.reduce((a, b) => a + b, 0);
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const chart = section.slice(section.indexOf('class="pace-chart"'), section.indexOf('</figure>'));
  assert.deepEqual([...chart.matchAll(/class="pace-chart__n">([\d,]+)</g)].map((m) => m[1]), dec.map(fmt));
  assert.ok(text(chart).includes(`the median quarter, ${fmt(median)}, the pace I plan with`));
  const rate = section.slice(section.indexOf('<details class="pace-rate">'), section.indexOf('</details>'));
  const months = Math.round(Number(quarters.at(-1).ir_pending) / (total / 4) * 3);
  assert.ok(text(rate).includes(`USCIS decided ${fmt(total)} immediate-relative petitions`));
  assert.ok(text(rate).includes(`about ${fmt(Math.round(total / 4 / 1000) * 1000)} a quarter`));
  assert.ok(text(rate).includes(`about ${months} months`));
  assert.doesNotMatch(text(section), /\(average\)/);
});

test('the page says how far out the pending-to-decisions sum has been', () => {
  const misses = quarters.flatMap((q, i) => {
    const months = Number(q.ir_pending) / decided(q) * 3;
    const later = quarters[i + Math.round(months / 3)];
    return later?.ir_median_months ? [Math.abs(Number(later.ir_median_months) - months)] : [];
  });
  // Medians only, never averages.
  const sorted = misses.slice().sort((a, b) => a - b), mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  assert.ok(text(html).includes(`Across ${misses.length} quarters, the median miss was about ${Math.round(median)} months and the largest was ${Math.round(Math.max(...misses))}.`));
});

test('the homepage and the filing guide repeat the same range', () => {
  const home = read('public/index.html');
  const fig = home.slice(home.indexOf('<figure class="phase-fig">'), home.indexOf('</figure>', home.indexOf('<figure class="phase-fig">')));
  const t = text(fig);
  assert.ok(t.includes(`plan for ${last.range_low}–${last.range_high} months`));
  for (const i of [0, 1, 2]) assert.ok(t.includes(cells[i][1]), cells[i][1]);
  assert.ok(text(read('public/guide/i130/before-you-file.html')).includes(`plan for about ${last.range_low} to ${last.range_high} months`));
  // Every bar is drawn to the scale the key states.
  const scale = Number(t.match(/Scale: 0 to (\d+) months/)[1]);
  const bars = [...fig.matchAll(/--lo: ([\d.]+)%; --hi: ([\d.]+)%;"><\/span><span class="phase-bar__before" style="--at: ([\d.]+)%/g)];
  assert.equal(bars.length, 3);
  bars.forEach(([, lo, hi, at], i) => {
    const want = [...nums(cells[i][1]), nums(cells[i][0])[0]].map((n) => (n / scale * 100).toFixed(2));
    assert.deepEqual([lo, hi, at], want, `bar ${i}`);
  });
});

// State's tool says which cases NVC can schedule "upon appointment and visa
// availability". It does not say that letters are going out.
test('the State Department scheduling month is never shown as letters going out', () => {
  for (const p of ['data/how-long', 'data/dashboard', 'data/interview-letters']) {
    const t = text(read(`public/${p}.html`));
    assert.ok(t.includes('NVC will schedule London immediate-relative cases that were documentarily complete as of June 2026, when appointments are available.'), p);
    assert.ok(t.includes('This does not mean letters are going out.'), p);
    // The letters page gives the last drop once, in the line at the top.
    assert.match(t, p === 'data/interview-letters' ? /drop in these charts was on 14 Jul 2026, for cases DQ'd up to 14 Apr 2026\. London sent another drop on 7 Dec 2026/
      : /London sent a drop on 7 December 2026.*The drop before it was on 14 July 2026, for cases DQ'd up to 14 April 2026/, p);
    assert.doesNotMatch(t, /dates London is scheduling/, p);
  }
  assert.doesNotMatch(text(read('public/guide/waiting.html')), /London sent no interview letters/);
});

// NVC posts new figures every week. Every page that repeats them must match the
// newest reading in data/official-stats/nvc_timeframes.csv.
test('the NVC figures agree with the newest reading on every page', () => {
  const rows = read('data/official-stats/nvc_timeframes.csv').trim().split(/\r?\n/).map((l) => l.split(','));
  const review = rows.filter((r) => r[0] === 'Document review').at(-1), [, asOf, reviewing, days] = review;
  assert.equal(last.nvc_review_days, days);
  const t = text(html);
  assert.ok(t.includes(`On ${longDate(asOf)}, NVC's document review was about ${days} days behind`));
  assert.ok(t.includes(`About ${days} days for review`));
  assert.ok(t.includes(`NVC timeframes , ${longDate(asOf)}`));
  const short = longDate(reviewing).replace(/ \d{4}$/, '');
  for (const p of ['data/wait-times', 'guide/nvc/dq'])
    assert.match(text(read(`public/${p}.html`)), new RegExp(`${longDate(asOf)}, NVC (is|was) reviewing documents submitted on ${short}( \\d{4})?, an? ${days}-day`), p);
  assert.match(text(read('public/guide/nvc.html')), new RegExp(`: ${days} days \\(as of ${longDate(asOf)} ?\\)`));
});

test('the low end needs the stated speed-up over the latest quarter', () => {
  const four = quarters.slice(-4).map(decided).sort((p, q) => p - q);
  const more = Math.round(((four[1] + four[2]) / 2 / decided(quarters.at(-1)) - 1) * 10) * 10;
  assert.ok(text(html).includes(`about ${more}% more petitions a quarter`));
});

test('the one-page summary repeats the same ranges', () => {
  const t = text(read('public/tools/process-summary.html'));
  assert.ok(t.includes(`${last.range_low}–${last.range_high} months from filing to interview`));
  for (const i of [0, 1, 2]) assert.ok(t.includes(cells[i][1]), cells[i][1]);
});

test('the quarter chart uses the same blue as the other data charts', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public/css/readability.css'), 'utf8');
  const blue = fs.readFileSync(path.join(__dirname, '..', 'public/css/data-section.css'), 'utf8').match(/--chart-1: (#[0-9a-f]{6})/)[1];
  for (const part of ['bar', 'swatch']) assert.match(css, new RegExp(`\\.pace-chart__${part} \\{[^}]*background: var\\(--chart-1, ${blue}\\)`), part);
});
