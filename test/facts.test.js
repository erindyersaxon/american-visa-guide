// Fees are typed once, in data/facts.json. `npm run facts` writes them into
// the data-fact marks in the pages. See docs/shared-facts.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const values = () => import('../scripts/facts/values.mjs');
const fill = () => import('../scripts/facts/fill.mjs');
const facts = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/facts.json'), 'utf8'));

test('amounts read the way the site writes them', async () => {
  const { money } = await values();
  assert.equal(money(325, 'USD'), '$325');
  assert.equal(money(1440, 'USD'), '$1,440');
  assert.equal(money(52.5, 'USD'), '$52.50');
  assert.equal(money(70, 'GBP'), '£70');
  assert.throws(() => money(70, 'EUR'), /EUR/);
  assert.throws(() => money('70', 'GBP'), /70/);
});

test('a total is worked out from its parts', async () => {
  const { feeValues, money } = await values();
  const v = feeValues({
    'fee.a': { label: 'A fee', amount: 325, currency: 'USD' },
    'fee.b': { label: 'B fee', amount: 1120, currency: 'USD' },
    'fee.total': { label: 'total', sum: ['fee.a', 'fee.b'] },
  });
  assert.deepEqual(v.get('fee.total'), { text: '$1,445', label: 'total' });
  assert.throws(() => feeValues({ 'fee.total': { label: 'total', sum: ['fee.x'] } }), /fee\.x/);
  const f = facts(), parts = ['fee.nvc.visa', 'fee.nvc.support', 'fee.uscis.immigrant'];
  assert.deepEqual(f['fee.london.total'].sum, parts);
  assert.equal(feeValues(f).get('fee.london.total').text, money(parts.reduce((n, p) => n + f[p].amount, 0), 'USD'));
});

test('every stored fee has a label, an official link and a checked date', () => {
  const today = new Date().toISOString().slice(0, 10);
  for (const [name, f] of Object.entries(facts())) {
    assert.ok(f.label, `${name} needs a label`);
    if (f.sum) continue;
    assert.match(f.source, /^https:\/\//, name);
    assert.match(f.checked, /^\d{4}-\d{2}-\d{2}$/, name);
    assert.ok(f.checked <= today, `${name} was checked in the future`);
  }
});

const A = new Map([['fee.a', { text: '$330', label: 'A fee' }], ['fee.p', { text: '£70', label: 'P fee' }]]);

test('only the marked figure changes', async () => {
  const { fillMarks } = await fill();
  const r = fillMarks('Pay <span data-fact="fee.a">$325</span> now, not $325.', A, 'x.html');
  assert.equal(r.source, 'Pay <span data-fact="fee.a">$330</span> now, not $325.');
  assert.deepEqual(r.changes, [{ name: 'fee.a', label: 'A fee', from: '$325', to: '$330' }]);
  assert.deepEqual(fillMarks(r.source, A, 'x.html').changes, []);
});

test('a figure used twice on a page is one change', async () => {
  const { fillMarks } = await fill();
  const one = '<span class="b" data-fact="fee.a">$325</span>';
  const r = fillMarks(one + one, A, 'x.html');
  assert.equal(r.changes.length, 1);
  assert.equal(r.source.match(/\$330/g).length, 2);
});

test('marks inside a script list keep their escaped quotes', async () => {
  const { fillMarks } = await fill();
  assert.equal(fillMarks('"<span data-fact=\\"fee.a\\">$325</span>"', A, 'x.js').source,
    '"<span data-fact=\\"fee.a\\">$330</span>"');
});

test('&pound; and £ are the same figure', async () => {
  const { fillMarks } = await fill();
  const s = '<span data-fact="fee.p">&pound;70</span>';
  assert.deepEqual(fillMarks(s, A, 'x.html'), { source: s, changes: [], review: [] });
});

test('a mark that cannot be filled stops with the page and the name', async () => {
  const { fillMarks } = await fill();
  assert.throws(() => fillMarks('<span data-fact="fee.b">$1</span>', A, 'x.html'), /x\.html.*fee\.b/);
  assert.throws(() => fillMarks('<i data-fact-review="fee.b">$1</i>', A, 'x.html'), /x\.html.*fee\.b/);
  // On a tag the filler does not read, or around another tag, a mark would be skipped without a word.
  assert.throws(() => fillMarks('<strong data-fact="fee.a">$1</strong>', A, 'x.html'), /x\.html.*fee\.a/);
  assert.throws(() => fillMarks('<span data-fact="fee.a"><b>$1</b></span>', A, 'x.html'), /x\.html.*fee\.a/);
});

test('a mark written another way stops the run instead of being skipped', async () => {
  const { fillMarks } = await fill();
  for (const s of ["<span data-fact='fee.a'>$325</span>", '<span data-fact=fee.a>$325</span>', '<span data-fact = "fee.a">$325</span>', "<i data-fact-review='fee.a'>x</i>"])
    assert.throws(() => fillMarks(s, A, 'x.html'), /x\.html.*double quotes/, s);
});

test('a sentence left to Erin is listed and not edited', async () => {
  const { fillMarks } = await fill();
  const s = 'Pay <span data-fact-review="fee.a fee.p">$325–530</span>.';
  const r = fillMarks(s, A, 'x.html');
  assert.equal(r.source, s);
  assert.deepEqual(r.review, [{ names: ['fee.a', 'fee.p'], text: '$325–530' }]);
});

const page = ({ body = '', history = '<p class="text-small text-muted">29 December 2026: first published.</p>', extra = '' } = {}) =>
  `<script type="application/ld+json">{"dateModified": "2026-12-29"}</script>
<p class="page-dates">Last reviewed <time datetime="2026-12-08">8 December 2026</time> · Last updated <time datetime="2026-12-29">29 December 2026</time></p>
${body}
<p>americanvisaguide.com/tools/x &middot; 29 December 2026 &middot; Not legal advice</p>${extra}
<details class="page-history" id="page-history">
  <summary>Page history</summary>
  ${history}
</details>
`;
const entries = (html) => [...html.slice(html.indexOf('</summary>')).matchAll(/<p[^>]*>(.*?)<\/p>/g)].map((m) => m[1]);

test('a change updates every date on the page but the review date', async () => {
  const { recordChange } = await fill();
  const out = recordChange(page(), 'update: the A fee is now $330 (was $325).', '2026-12-30', 'x.html');
  assert.match(out, /Last updated <time datetime="2026-12-30">30 December 2026<\/time>/);
  assert.match(out, /Last reviewed <time datetime="2026-12-08">8 December 2026<\/time>/);
  assert.match(out, /"dateModified": "2026-12-30"/);
  assert.match(out, /tools\/x &middot; 30 December 2026 &middot;/);
  assert.deepEqual(entries(out), ['30 December 2026, update: the A fee is now $330 (was $325).', '29 December 2026: first published.']);
});

test('a second change on the same day leaves the first entry alone', async () => {
  const { recordChange } = await fill();
  const once = recordChange(page(), 'update: one.', '2026-12-30', 'x.html');
  assert.deepEqual(entries(recordChange(once, 'update: two.', '2026-12-30', 'x.html')),
    ['Later on 30 December 2026, update: two.', '30 December 2026, update: one.', '29 December 2026: first published.']);
});

test('a page without a history or an updated date cannot be changed', async () => {
  const { recordChange } = await fill();
  assert.throws(() => recordChange('<p>Last updated <time datetime="2026-12-29">29 December 2026</time></p>', 'update: x.', '2026-12-30', 'x.html'), /x\.html.*history/);
  assert.throws(() => recordChange(page().replace('Last updated', 'Updated'), 'update: x.', '2026-12-30', 'x.html'), /x\.html.*Last updated/);
});

// A small site in a scratch folder
function site(files) {
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'facts-'));
  for (const [f, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), text);
  }
  return { root, read: (f) => fs.readFileSync(path.join(root, f), 'utf8'), done: () => fs.rmSync(root, { recursive: true }) };
}
const old = '<span data-fact="fee.a">$325</span>';
const map = `<url><loc>https://www.americanvisaguide.com/guide/x</loc>
<lastmod>2026-12-29</lastmod></url><url><loc>https://www.americanvisaguide.com/guide/x/y</loc>
<lastmod>2026-12-29</lastmod></url>`;

test('one run updates each page that uses the figure and no other', async () => {
  const { run } = await fill();
  const files = {
    'public/guide/x.html': page({ body: old }),
    'public/guide/x/y.html': page({ body: 'No figure, $325' }),
    'public/review.html': page({ body: '<span data-fact-review="fee.a">about $325</span> <i data-fact-review="fee.p">x</i>' }),
    'public/news/z.html': old, 'public/about/corrections.html': old, 'public/js/news.js': old,
    'public/sitemap.xml': map,
  };
  const s = site(files);
  try {
    const opts = { root: s.root, today: '2026-12-30', values: A };
    const dry = await run({ ...opts, check: true });
    assert.deepEqual(dry.changed, ['public/guide/x.html']);
    for (const f of Object.keys(files)) assert.equal(s.read(f), files[f], `--check wrote ${f}`);

    const r = await run(opts);
    assert.deepEqual(r.changed, ['public/guide/x.html']);
    assert.deepEqual(r.review, [{ page: 'public/review.html', text: 'about $325' }]);
    assert.equal(entries(s.read('public/guide/x.html'))[0], '30 December 2026, update: the A fee is now $330 (was $325).');
    assert.equal(s.read('public/sitemap.xml'), map.replace('2026-12-29', '2026-12-30'));
    for (const f of Object.keys(files).slice(1, -1)) assert.equal(s.read(f), files[f], `${f} should not change`);

    const after = s.read('public/guide/x.html');
    assert.deepEqual(await run(opts), { changed: [], review: [] });
    assert.equal(s.read('public/guide/x.html'), after);
  } finally { s.done(); }
});

test('one bad mark means nothing is written', async () => {
  const { run } = await fill();
  const s = site({ 'public/a.html': page({ body: old }), 'public/b.html': page({ body: '<span data-fact="fee.typo">$1</span>' }) });
  try {
    await assert.rejects(run({ root: s.root, today: '2026-12-30', values: A }), /b\.html.*fee\.typo/);
    assert.equal(s.read('public/a.html'), page({ body: old }));
  } finally { s.done(); }
});

test('a changed list is rebuilt, and the pages that show it record the change', async () => {
  const { run } = await fill();
  const s = site({
    'public/js/list.js': `var L = ['Pay ${old}'];`,
    'public/loads.html': page({ extra: '<script src="/js/list.js?v=20261229x"></script>' }),
    'public/built.html': page({ body: 'Pay $325' }),
    'public/head.html': page({ body: `<h2 id="k">Fee (${old})</h2>` }),
  });
  const asked = [];
  const rebuild = (root, what) => {
    asked.push(what);
    if (what === 'lists') fs.writeFileSync(path.join(root, 'public/built.html'), s.read('public/built.html').replace('Pay $325', 'Pay $330'));
  };
  try {
    const r = await run({ root: s.root, today: '2026-12-30', values: A, rebuild });
    assert.deepEqual(r.changed, ['public/built.html', 'public/head.html', 'public/js/list.js', 'public/loads.html']);
    assert.deepEqual(asked, ['lists', 'contents']);
    assert.match(s.read('public/loads.html'), /list\.js\?v=20261230facts"/);
    for (const f of ['public/loads.html', 'public/built.html'])
      assert.equal(entries(s.read(f))[0], '30 December 2026, update: the A fee is now $330 (was $325).', f);
  } finally { s.done(); }
});

test('if a rebuild fails, every file goes back, so running it again does the whole job', async () => {
  const { run } = await fill();
  const files = {
    'public/head.html': page({ body: `<h2 id="k">Fee (${old})</h2>` }),
    'public/js/n400-checklist.js': `var L = ['Pay ${old}'];`,
    'public/downloads/naturalization-checklist.pdf': 'old pdf',
    'public/sitemap.xml': map,
  };
  for (const broken of ['lists', 'contents', 'printables']) {
    const s = site(files);
    const rebuild = (root, what) => {
      if (what === 'printables') fs.writeFileSync(path.join(root, 'public/downloads/naturalization-checklist.pdf'), 'half');
      if (what === broken) throw new Error('no browser');
    };
    try {
      await assert.rejects(run({ root: s.root, today: '2026-12-30', values: A, rebuild }), /Nothing was changed.*no browser/s, broken);
      for (const f of Object.keys(files)) assert.equal(s.read(f), files[f], `${broken}: ${f}`);
      const again = await run({ root: s.root, today: '2026-12-30', values: A, rebuild: () => {} });
      assert.deepEqual(again.changed, ['public/head.html', 'public/js/n400-checklist.js']);
    } finally { s.done(); }
  }
});

test('several changes on one page read as one sentence', async () => {
  const { feeSentence } = await fill();
  const c = (label, from, to) => ({ label, from, to });
  assert.equal(feeSentence([c('A fee', '$1', '$2'), c('B fee', '$3', '$4'), c('total', '$4', '$6')]),
    'update: the A fee is now $2 (was $1), the B fee is now $4 (was $3) and the total is now $6 (was $4).');
});

// A typed amount is taken for a stored fee only beside words like these, so
// the NEXUS fee, a vaccine price or what a member paid is left alone, whatever
// the fees change to.
const NEAR = {
  'fee.i130.online': /I-130/, 'fee.i130.paper': /I-130/,
  'fee.nvc.visa': /visa|applicant/i, 'fee.nvc.support': /affidavit|support|each case|owe/i,
  'fee.uscis.immigrant': /immigrant fee/i, 'fee.london.total': /total/i,
  'fee.n400.online': /N-400|online/i, 'fee.n400.paper': /N-400|paper/i, 'fee.n400.reduced': /reduced|N-400/i,
  'fee.acro': /acro|standard/i,
  'fee.medical.45plus': /\b45\b|adult/i, 'fee.medical.25to44': /\b4[45]\b|adult/i, 'fee.medical.18to24': /\b(?:24|4[45])\b|adult/i,
};
// For an amount those words still catch by mistake: { page, text, why }
const EXCEPTIONS = [];

// Stored fees typed in a page without a mark
function typedFees(f, source, stored) {
  const text = source.replace(/&pound;/g, '£')
    .replace(/<details class="page-history[\s\S]*?<\/details>/g, ' ')
    .replace(/<!-- contents box[\s\S]*?<!-- \/contents box -->/g, ' ')
    .replace(/<(\w+)\b[^>]*\sdata-fact(?:-review)?=[^>]*>[\s\S]*?<\/\1>/g, ' ');
  return text.split('\n').flatMap((line) => [...line.matchAll(/[$£][\d,]*\d(?:\.\d+)?/g)].flatMap((m) => {
    const around = line.slice(Math.max(0, m.index - 150), m.index + 150);
    const name = [...stored].find(([n, v]) => v.text === m[0] && NEAR[n].test(around))?.[0];
    const known = EXCEPTIONS.some((e) => `public/${e.page}` === f && around.includes(e.text));
    return name && !known ? [`${name} in ${f}: ${around.trim()}`] : [];
  }));
}

test('every page shows the stored fees', async () => {
  const { run } = await fill();
  const { siteValues } = await values();
  const r = await run({ root: ROOT, today: '2026-12-30', values: siteValues(ROOT), check: true });
  assert.deepEqual(r.changed, [], 'Run npm run facts');
});

test('every stored fee is marked somewhere, and never in a page history', async () => {
  const { sourceFiles } = await fill();
  const used = new Set();
  for (const f of sourceFiles(ROOT)) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of text.matchAll(/data-fact=\\?"([^"\\]+)/g)) used.add(m[1]);
    for (const [h] of text.matchAll(/<details class="page-history[\s\S]*?<\/details>/g)) assert.doesNotMatch(h, /data-fact/, f);
  }
  assert.deepEqual(Object.keys(facts()).filter((n) => !used.has(n)), []);
});

test('no stored fee is typed without a mark', async () => {
  const { sourceFiles } = await fill();
  const { feeValues } = await values();
  const stored = feeValues(facts());
  assert.deepEqual(Object.keys(NEAR), [...stored.keys()], 'NEAR needs a line for each stored fee');
  const missed = [];
  for (const f of sourceFiles(ROOT)) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    missed.push(...typedFees(f, text, stored));
    // Take each mark off in turn: the check has to notice every one.
    for (const m of text.matchAll(/<span data-fact=\\?"(fee\.[^"\\]+)\\?">([^<]*)<\/span>/g)) {
      const bare = text.slice(0, m.index) + m[2] + text.slice(m.index + m[0].length);
      if (!/<!-- contents box/.test(text.slice(0, m.index).split('<!-- /contents box -->').at(-1))) assert.equal(typedFees(f, bare, stored).length, 1, `${f}: an unmarked ${m[1]} would be missed`);
    }
  }
  assert.deepEqual(missed, [], 'Mark each figure with data-fact, or add it to EXCEPTIONS with a reason');
});

test('a contents box repeats its marked headings word for word', async () => {
  const { sourceFiles } = await fill();
  const words = (s) => s.split(/<[^>]*>/).join('').replace(/&pound;/g, '£').trim();
  let seen = 0;
  for (const f of sourceFiles(ROOT).filter((n) => n.endsWith('.html'))) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const box = (text.match(/<!-- contents box[\s\S]*?<!-- \/contents box -->/) || [''])[0];
    for (const [, id, inner] of text.matchAll(/<h[23]\b[^>]*id="([^"]+)"[^>]*>((?:(?!<\/h[23]>)[\s\S])*data-fact=[\s\S]*?)<\/h[23]>/g)) {
      const link = box.match(new RegExp(`href="#${id}"[^>]*>([\\s\\S]*?)</a>`));
      if (!link) continue;
      seen += 1;
      assert.equal(words(link[1]), words(inner), `${f}: run npm run build:contents`);
    }
  }
  assert.ok(seen, 'no marked heading was checked');
});

// The fees each dated or worked-out phrase covers. When one changes, npm run
// facts lists the phrase for Erin.
test('a date or range beside a fee is listed when any fee it covers changes', async () => {
  const { fillMarks } = await fill();
  const { siteValues } = await values();
  const nvc = ['fee.nvc.visa', 'fee.nvc.support'], medical = ['fee.medical.45plus', 'fee.medical.25to44', 'fee.medical.18to24'];
  const want = [
    ['guide/nvc.html', /^checked \d+ \w+ \d{4}$/, nvc],
    ['guide/after-interview.html', /edition/, ['fee.uscis.immigrant']],
    ['guide/i130/before-you-file.html', /^at fees as of/, [...nvc, 'fee.uscis.immigrant']],
    ['guide/i130/before-you-file.html', /edition/, ['fee.i130.online', 'fee.i130.paper', 'fee.uscis.immigrant']],
    ['guide/medical.html', /^listed on/, medical], ['guide/medical.html', /^fees from/, medical], ['guide/medical.html', /^Read/, medical],
    ['tools/checklist-medical.html', /£400–530/, medical, 2], ['tools/checklist-medical.html', /from 1 December 2025/, medical, 2],
  ];
  for (const [file, phrase, names, times = 1] of want) {
    const { review } = fillMarks(fs.readFileSync(path.join(ROOT, 'public', file), 'utf8'), siteValues(ROOT), file);
    const hits = review.filter((r) => phrase.test(r.text));
    assert.equal(hits.length, times, `${file} ${phrase}`);
    for (const h of hits) assert.deepEqual(h.names, names, `${file} ${h.text}`);
  }
});

// NVC's weekly dates. data/official-stats/nvc_timeframes.csv is the record.
const CSV = 'data/official-stats/nvc_timeframes.csv';
const reading = (asOf, creation, review, inquiry) => {
  const row = (stage, on) => `${stage},${asOf},${on},${(Date.parse(asOf) - Date.parse(on)) / 864e5}`;
  return [row('Case creation', creation), row('Document review', review), row('Public Inquiry Form reply', inquiry)];
};
const csv = (...readings) => ['stage,as_of,working_on,days_behind', ...readings.flat()].join('\r\n') + '\r\n';
const DEC = reading('2026-12-28', '2026-12-14', '2026-10-10', '2026-12-16');
const JAN = reading('2027-01-04', '2026-12-22', '2026-10-15', '2026-12-30');
const newestAsOf = () => fs.readFileSync(path.join(ROOT, CSV), 'utf8').trim().split(/\r?\n/).at(-1).split(',')[1];

test('NVC dates and waits read the way the site writes them', async () => {
  const { nvcValues } = await values();
  const text = (v) => Object.fromEntries([...v].map(([k, x]) => [k, x.text]));
  assert.deepEqual(text(nvcValues(csv(DEC))), {
    'nvc.asof': '28 December 2026',
    'nvc.creation.date': '14 December', 'nvc.creation.days': '14 days',
    'nvc.review.date': '10 October', 'nvc.review.days': '79 days',
    'nvc.inquiry.date': '16 December', 'nvc.inquiry.days': '12 days',
    'nvc.review.short': '10 Oct 2026', 'nvc.review.wait': 'a 79-day', 'nvc.review.weeks': '11',
  });
  // Once the year turns, a date from last year says so.
  const jan = nvcValues(csv(JAN, DEC));
  assert.equal(jan.get('nvc.asof').text, '4 January 2027');
  assert.equal(jan.get('nvc.asof').datetime, '2027-01-04');
  assert.equal(jan.get('nvc.review.date').text, '15 October 2026');
  assert.equal(jan.get('nvc.review.date').datetime, '2026-10-15');
  assert.equal(jan.get('nvc.review.wait').text, 'an 81-day');
  assert.equal(nvcValues(csv(reading('2026-12-28', '2026-12-27', '2026-12-10', '2026-12-28'))).get('nvc.creation.days').text, '1 day');
  assert.equal(nvcValues(csv(reading('2026-12-28', '2026-12-27', '2026-12-10', '2026-12-28'))).get('nvc.review.wait').text, 'an 18-day');
  assert.throws(() => nvcValues(csv(DEC.slice(1))), /Case creation/);
});

test('a marked date also gets its datetime', async () => {
  const { fillMarks } = await fill();
  const v = new Map([['nvc.asof', { text: '4 January 2027', datetime: '2027-01-04', label: 'x' }]]);
  const r = fillMarks('<time data-fact="nvc.asof" datetime="2026-12-28">28 December 2026</time> <time datetime="2026-12-28" data-fact="nvc.asof">28 December 2026</time> <span data-fact="nvc.asof">28 December 2026</span>', v, 'x.html');
  assert.equal(r.source, '<time data-fact="nvc.asof" datetime="2027-01-04">4 January 2027</time> <time datetime="2027-01-04" data-fact="nvc.asof">4 January 2027</time> <span data-fact="nvc.asof">4 January 2027</span>');
  assert.equal(r.changes.length, 1);
  assert.equal(fillMarks('<time data-fact="nvc.asof" datetime="2026-01-04">4 January 2027</time>', v, 'x.html').changes.length, 1);
});

test('the history entry gives only the waits the page shows', async () => {
  const { nvcSentence } = await fill();
  const m = (o) => new Map(Object.entries(o));
  assert.equal(nvcSentence(m({ 'nvc.asof': '28 December 2026', 'nvc.review.days': '79 days' }), m({ 'nvc.asof': '4 January 2027', 'nvc.review.days': '81 days' })),
    'data update: NVC figures are now as of 4 January 2027. Document review went from 79 days to 81.');
  // The page shows a date and no wait, so the wait is counted from the two dates.
  assert.equal(nvcSentence(m({ 'nvc.asof': '28 December 2026', 'nvc.review.wait': 'a 79-day', 'nvc.creation.days': '14 days', 'nvc.inquiry.date': '16 December' }),
    m({ 'nvc.asof': '4 January 2027', 'nvc.review.wait': 'an 81-day', 'nvc.creation.days': '14 days', 'nvc.inquiry.date': '30 December 2026' })),
  'data update: NVC figures are now as of 4 January 2027. Document review went from 79 days to 81, and replies to Public Inquiry Forms went from 12 days to 5.');
  assert.equal(nvcSentence(m({ 'nvc.asof': '21 December 2026', 'nvc.review.days': '74 days' }), m({ 'nvc.asof': '28 December 2026', 'nvc.review.days': '74 days' })),
    'data update: NVC figures are now as of 28 December 2026. The waits did not change.');
  assert.equal(nvcSentence(m({ 'nvc.asof': '28 December 2026', 'nvc.review.days': '79 days' }), m({ 'nvc.asof': '28 December 2026', 'nvc.review.days': '78 days' })),
    'data update: changed the NVC figures as of 28 December 2026. Document review went from 79 days to 78.');
  assert.throws(() => nvcSentence(m({ 'nvc.review.days': '79 days' }), m({ 'nvc.review.days': '81 days' })), /nvc\.asof/);
});

test('a page with a new fee and new NVC dates gets an entry for each', async () => {
  const { run } = await fill();
  const { nvcValues } = await values();
  const s = site({ 'public/n.html': page({ body: `${old} as of <time data-fact="nvc.asof" datetime="2026-12-28">28 December 2026</time>, <span data-fact="nvc.review.days">79 days</span> or <span data-fact="nvc.review.weeks">11</span> weeks <span data-fact-review="nvc.asof">x</span> <span data-fact-review="nvc.asof">x</span>` }) });
  try {
    const r = await run({ root: s.root, today: '2027-01-05', values: new Map([...A, ...nvcValues(csv(DEC, JAN))]) });
    assert.deepEqual(entries(s.read('public/n.html')).slice(0, 2), [
      'Later on 5 January 2027, data update: NVC figures are now as of 4 January 2027. Document review went from 79 days to 81.',
      '5 January 2027, update: the A fee is now $330 (was $325).']);
    assert.equal(r.review.length, 1, 'the same words on one page are listed once');
  } finally { s.done(); }
});

const NVC_PAGES = ['data/dashboard', 'data/wait-times', 'data/how-long', 'guide/nvc', 'guide/nvc/dq'].map((p) => `public/${p}.html`);

test('the newest NVC date is marked wherever a page gives it', async () => {
  const { sourceFiles } = await fill();
  for (const f of NVC_PAGES) assert.match(fs.readFileSync(path.join(ROOT, f), 'utf8'), /data-fact="nvc\.asof"/, f);
  const day = new Date(newestAsOf()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const missed = sourceFiles(ROOT).filter((f) => f.endsWith('.html')).flatMap((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
    .replace(/<details class="page-history[\s\S]*?<\/details>/g, ' ')
    .replace(/<(\w+)\b[^>]*\sdata-fact(?:-review)?=[^>]*>[\s\S]*?<\/\1>/g, ' * ')
    .split(/<\/(?:p|li|td|div)>/).flatMap((block) => block.split(/<[^>]*>/).join('').split(/(?<=[.!?])\s+/))
    // Dates in member-reported sentences say when AVG read the posts.
    .filter((s) => /NVC/.test(s) && !/Member-reported/i.test(s) && new RegExp(`\\b${day}`).test(s)).map((s) => `${f}: ${s.trim().slice(0, 200)}`));
  assert.deepEqual(missed, [], 'Mark each NVC date with data-fact, or data-fact-review if the sentence compares updates');
});

// A copy of the site where an update can be recorded on any day
function siteCopy() {
  const { execFileSync, spawnSync } = require('node:child_process');
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'nvc-'));
  for (const d of ['scripts', 'api/_lib', 'public', 'test', 'data', 'package.json', 'vercel.json'])
    fs.cpSync(path.join(ROOT, d), path.join(root, d), { recursive: true, filter: (f) => !/\/(downloads|pagefind|images|fonts|test\/pages|data\/private)(\/|$)/.test(f) });
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  return {
    root, read,
    all: () => Object.fromEntries([...NVC_PAGES, 'public/index.html', 'public/sitemap.xml', 'data/timeline-lines.csv', CSV].map((f) => [f, read(f)])),
    record: (today, asOf, c, r, i, ...more) => spawnSync(process.execPath, [path.join(root, 'scripts/official-stats/record-nvc.mjs'), '--as-of', asOf, '--case-creation', c, '--document-review', r, '--inquiry', i, ...more], { encoding: 'utf8', env: { ...env, AVG_TODAY: today } }),
    pageTests: () => {
      const got = spawnSync(process.execPath, ['--test', ...['homepage', 'how-long', 'page-dates'].map((n) => `test/${n}.test.js`)], { cwd: root, env, encoding: 'utf8' });
      assert.equal(got.status, 0, got.stdout.split('failing tests:').at(-1).slice(0, 1500));
    },
    done: () => fs.rmSync(root, { recursive: true }),
  };
}
const daysFrom = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
// The day after the update, or after the newest date on a page if that is later:
// a new history entry has to go above the ones already there.
const dayAfter = (asOf) => daysFrom([asOf, ...NVC_PAGES.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').match(/Last updated <time datetime="([^"]*)"/)?.[1] ?? '')].sort().at(-1), 1);
const newestWaits = () => fs.readFileSync(path.join(ROOT, CSV), 'utf8').trim().split(/\r?\n/).slice(-3).map((l) => Number(l.split(',')[3]));

test('recording an NVC update on a later day finishes every page, and the page tests pass', async () => {
  const { nvcValues } = await values();
  const s = siteCopy(), asOf = daysFrom(newestAsOf(), 7), today = dayAfter(asOf), [c, r, i] = newestWaits();
  const dates = [daysFrom(asOf, -(c + 1)), daysFrom(asOf, -(r + 2)), daysFrom(asOf, -(i + 1))];
  try {
    const { stdout: out, status, stderr } = s.record(today, asOf, ...dates);
    assert.equal(status, 0, stderr);
    const now = nvcValues(s.read(CSV));
    assert.equal(now.get('nvc.asof').datetime, asOf);
    for (const f of NVC_PAGES) {
      const html = s.read(f);
      for (const [name, v] of now) for (const m of html.matchAll(new RegExp(`data-fact="${name.replaceAll('.', '\\.')}"[^>]*>([^<]*)<`, 'g'))) assert.equal(m[1], v.text, `${f} ${name}`);
      assert.match(html.match(/<details class="page-history[\s\S]*?<\/details>/)[0], new RegExp(`data update: NVC figures are now as of ${now.get('nvc.asof').text}\\.`), f);
      assert.ok(out.includes(f), `${f} is not listed`);
    }
    const waits = s.read('public/data/wait-times.html');
    assert.ok(waits.includes(`data-nvc-asof="${asOf}" data-nvc-creation="${c + 1}" data-nvc-review="${r + 2}"`));
    assert.match(out, /INSERT INTO public\.national_stats/);
    assert.match(out, /3–4 months/);
    // The estimate at today's pace changes too, and the history says so.
    const pace = (h) => h.match(/data-draw="nvc-pace"[^>]*>([^<]*)</)[1], was = pace(fs.readFileSync(path.join(ROOT, 'public/data/wait-times.html'), 'utf8'));
    assert.notEqual(pace(waits), was);
    assert.ok(waits.includes(`My estimate for all the steps at today&#8217;s pace is now ${pace(waits)} (was ${was}).</p>`));
    s.pageTests();

    // The same dates again, on another day, change nothing.
    const once = s.all();
    assert.equal(s.record(daysFrom(today, 1), asOf, ...dates).status, 0);
    assert.deepEqual(s.all(), once);
    // An older reading goes in the record and leaves the pages alone.
    const old = daysFrom(asOf, -400);
    assert.equal(s.record(today, old, daysFrom(old, -10), daysFrom(old, -50), daysFrom(old, -5)).status, 0);
    assert.ok(s.read(CSV).includes(`Document review,${old},${daysFrom(old, -50)},50`));
    assert.deepEqual({ ...s.all(), [CSV]: '' }, { ...once, [CSV]: '' });
  } finally { s.done(); }
});

test('an NVC update that leaves the waits alone still passes the page tests', () => {
  const s = siteCopy(), asOf = daysFrom(newestAsOf(), 7), [c, r, i] = newestWaits();
  try {
    const { status, stderr } = s.record(dayAfter(asOf), asOf, daysFrom(asOf, -c), daysFrom(asOf, -r), daysFrom(asOf, -i));
    assert.equal(status, 0, stderr);
    assert.match(s.read('public/data/how-long.html'), /The waits did not change\./);
    s.pageTests();
  } finally { s.done(); }
});

test('a mistyped NVC date is refused, or can be put right', () => {
  const s = siteCopy(), asOf = daysFrom(newestAsOf(), 7), today = daysFrom(asOf, 2), [c, r, i] = newestWaits();
  const on = (n) => daysFrom(asOf, -n), before = s.all();
  try {
    for (const [args, why] of [
      [[daysFrom(today, 1), on(c), on(r), on(i)], /in the future/],
      [[asOf, `${asOf.slice(0, 4)}-13-15`, on(r), on(i)], /not a real date/],
      [[asOf, `${asOf.slice(0, 4)}-02-30`, on(r), on(i)], /not a real date/],
      [[asOf, on(c + 365), on(r), on(i)], /--sure/],
    ]) {
      const got = s.record(today, ...args);
      assert.equal(got.status, 1, String(why));
      assert.match(got.stderr, why);
      assert.deepEqual(s.all(), before, String(why));
    }
    assert.equal(s.record(today, asOf, on(c + 100), on(r), on(i), '--sure').status, 0);
    // Wrong "As of" date, then the right one
    const wrong = daysFrom(asOf, 1);
    assert.equal(s.record(today, wrong, on(c), on(r), on(i), '--sure').status, 0);
    const fixed = s.record(today, asOf, on(c), on(r), on(i), '--instead-of', wrong);
    assert.equal(fixed.status, 0, fixed.stderr);
    assert.ok(!s.read(CSV).includes(`,${wrong},`));
    assert.match(fixed.stdout, new RegExp(`DELETE FROM public\\.national_stats[^;]*'${wrong}'`));
    assert.ok(s.read('public/data/wait-times.html').includes(`data-nvc-asof="${asOf}"`));
    s.pageTests();
  } finally { s.done(); }
});

test('if an NVC update fails partway, every file goes back', () => {
  const s = siteCopy(), asOf = daysFrom(newestAsOf(), 7), [c, r, i] = newestWaits();
  try {
    const dq = 'public/guide/nvc/dq.html';
    fs.writeFileSync(path.join(s.root, dq), s.read(dq).replace('data-fact="nvc.review.weeks"', 'data-fact="nvc.typo"'));
    const before = s.all(), got = s.record(asOf, asOf, daysFrom(asOf, -c), daysFrom(asOf, -(r + 2)), daysFrom(asOf, -i));
    assert.equal(got.status, 1);
    assert.match(got.stderr, /nvc\.typo[\s\S]*Nothing was changed/);
    assert.deepEqual(s.all(), before);
  } finally { s.done(); }
});

test('today is the date in Massachusetts, whatever time zone the machine keeps', async (t) => {
  const { localToday } = await import('../scripts/facts/fill.mjs');
  const { TZ, AVG_TODAY } = process.env;
  t.after(() => { for (const [k, v] of Object.entries({ TZ, AVG_TODAY })) if (v === undefined) delete process.env[k]; else process.env[k] = v; });
  delete process.env.AVG_TODAY;
  for (const zone of ['UTC', 'Europe/London', 'America/New_York']) {
    process.env.TZ = zone;
    assert.equal(localToday(new Date('2027-01-16T02:00:00Z')), '2027-01-15', zone);
  }
});
