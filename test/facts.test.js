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
  const { feeValues } = await values();
  const r = await run({ root: ROOT, today: '2026-12-30', values: feeValues(facts()), check: true });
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
    for (const m of text.matchAll(/<span data-fact=\\?"([^"\\]+)\\?">([^<]*)<\/span>/g)) {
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
  const { feeValues } = await values();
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
    const { review } = fillMarks(fs.readFileSync(path.join(ROOT, 'public', file), 'utf8'), feeValues(facts()), file);
    const hits = review.filter((r) => phrase.test(r.text));
    assert.equal(hits.length, times, `${file} ${phrase}`);
    for (const h of hits) assert.deepEqual(h.names, names, `${file} ${h.text}`);
  }
});
