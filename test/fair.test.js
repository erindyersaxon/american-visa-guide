// FAIR publishing: the Zenodo export (scripts/fair/export-dataset.mjs) and
// the citation metadata written into the data pages (scripts/fair/build-fair.mjs).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const lib = () => import(path.join(ROOT, 'scripts/fair/lib.mjs'));
const META = JSON.parse(read('scripts/fair/metadata.json'));

// A trimmed /api/data response with a member's name in the parts that must not ship.
const API = {
  phases: [
    { key: 'approval_to_welcome', group: 'nvc', label: 'I-130 approval → NVC welcome letter', median: 5, p25: 4, p75: 6, n: 40, window_days: 365, suppressed: false, small_sample: false, still_waiting: 13 },
    { key: 'il_to_medical', group: 'interview', label: 'Interview letter → medical', median: 44, p25: 30, p75: 50, n: 6, window_days: null, suppressed: true, small_sample: true, still_waiting: 1 },
  ],
  intervals: { dq_to_il: { n: 74, median: 85, p25: 69, p75: 96, p90: 101, min: 18, max: 105, suppressed: false, small_sample: false, window_days: 90, window_end: '2026-04-14', censored: 12 } },
  trends: { dq_to_il: { all_time: { avg: 66, median: 68, n: 182 }, last_1m: { avg: null, median: null, n: 2 } } },
  outcomes: { approved: 173, cleared: 11, not_approved: 5, visa_pause: 2, denied: 2, public_charge: 1, travel_ban: 1, total: 195, approval_pct: 95 },
  stage_counts: { dq: 205 },
  il_schedule: { recent_drops: [{ date: '2026-07-14', time: '14:53', gap: 15, dq_from: '2026-04-03', dq_to: '2026-04-14', dq_days: 12, il_count: 5, median_wait: 96, iv_from: '2026-09-02', iv_to: '2026-09-16', iv_count: 5 }] },
  awaiting_il: { months: [{ month: '2026-08', count: 3, dq_from: '2026-08-06', dq_to: '2026-08-24' }] },
  il_to_interview_lookup: [{ il_month: '2026-07', interview_month: '2026-09' }],
  state_distribution: { California: 18, Wyoming: 1 },
  entry_airports: { 'Boston (BOS)': 8, 'Orlando (MCO)': 1 },
  meta: { total_members: 261, total_submissions: 261, last_updated: '2026-12-02T17:26:04.461Z' },
  expedited: { count: 5 },
  methods: { as_of: '2026-12-02', runs: 5000, seed: 20261219,
    backtest: { batches: 14, longer: 11, same: 3, shorter: 0, typical_miss_days: 12.5, members: 164, in_middle_half: 55, first_batch: '2025-07-21', last_batch: '2026-07-14' },
    margins: {
      approval_to_welcome: { groups: 40, low: 4.25, high: 6, approximate: false, drop_low: 5, drop_high: 5 },
      il_to_medical: { groups: 6, low: 30, high: 50, approximate: true, drop_low: 32, drop_high: 47 },
    } },
  latest_interview: '2026-10-13',
  this_week: { approved: [{ name: 'zz_member_handle', date: '2026-11-28' }], interviews: [] },
};

test('the export leaves out member names, single-member values and the weekly lists', async () => {
  const { buildTables, toCsv, TABLES } = await lib();
  const tables = buildTables(API, { exportedAt: '2026-12-02T00:00:00.000Z' });
  const all = Object.entries(tables).map(([f, rows]) => toCsv(TABLES[f].columns, rows)).join('\n');
  assert.doesNotMatch(all, /zz_member_handle/);
  assert.doesNotMatch(all, /2026-10-13/, 'latest_interview points to one member');
  assert.ok(!Object.keys(tables).some(f => /week/.test(f)));
  const cols = Object.values(TABLES).flatMap(t => t.columns.map(c => c.name));
  assert.ok(!cols.includes('min') && !cols.includes('max'), 'min and max each describe one member');
});

test('outcomes.csv combines the three smallest outcomes, and its rows add up to the total', async () => {
  const { buildTables, TABLES } = await lib();
  const rows = buildTables(API)['outcomes.csv'];
  assert.deepEqual(rows.map(r => r.outcome), ['approved', 'cleared', 'not_approved', 'paused_or_refused', 'total']);
  assert.equal(rows.find(r => r.outcome === 'paused_or_refused').count, 6);
  const parts = rows.filter(r => r.outcome !== 'total').reduce((sum, r) => sum + r.count, 0);
  assert.equal(parts, rows.find(r => r.outcome === 'total').count);
  const desc = TABLES['outcomes.csv'].columns.find(c => c.name === 'outcome').description;
  assert.match(desc, /paused_or_refused \(visa pause, denied, or refused as a public charge or under the travel ban/);
});

test('the export stops when the combined outcome is small enough to point to a family', async () => {
  const { checkOutcomes } = await lib();
  const few = { ...API.outcomes, visa_pause: 2, denied: 1, public_charge: 1, travel_ban: 0, total: 193 };
  assert.throws(() => checkOutcomes(few), /paused_or_refused.*fewer than 5/s);
  assert.doesNotThrow(() => checkOutcomes({ ...API.outcomes, visa_pause: 0, denied: 0, public_charge: 0, travel_ban: 0, total: 189 }));
});

test('checkOutcomes refuses outcomes that do not add up to the total', async () => {
  const { checkOutcomes } = await lib();
  assert.doesNotThrow(() => checkOutcomes(API.outcomes));
  assert.throws(
    () => checkOutcomes({ ...API.outcomes, total: 196 }),
    /add up to 195.*total.*196/s,
  );
});

test('checkOutcomes refuses an outcome the export does not know', async () => {
  const { checkOutcomes } = await lib();
  assert.throws(() => checkOutcomes({ ...API.outcomes, withdrawn: 1, total: 196 }), /withdrawn/);
});

test('the export stops and writes nothing when outcomes do not add up', () => {
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'avg-export-'));
  const input = path.join(tmp, 'api.json');
  fs.writeFileSync(input, JSON.stringify({ ...API, outcomes: { ...API.outcomes, total: 196 } }));
  const out = path.join(tmp, 'out');
  let err;
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/fair/export-dataset.mjs'),
      '--input', input, '--out', out, '--version', 'test', '--no-zip'], { stdio: 'pipe' });
  } catch (e) { err = e; }
  assert.ok(err, 'the export should exit with an error');
  assert.match(String(err.stderr), /outcomes\.csv/);
  assert.ok(!fs.existsSync(path.join(out, 'avg-data-test')), 'no files written');
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('statistics the site hides (n < 10) are blank in the export', async () => {
  const { buildTables } = await lib();
  const row = buildTables(API)['phases.csv'].find(r => r.phase === 'il_to_medical');
  assert.equal(row.n, 6);
  assert.equal(row.suppressed, true);
  assert.equal(row.median_days, null);
  assert.equal(row.p25_days, null);
});

test('geographic counts below 5 are withheld and flagged', async () => {
  const { buildTables, SMALL_CELL } = await lib();
  assert.equal(SMALL_CELL, 5);
  const t = buildTables(API);
  assert.deepEqual(t['us_state_distribution.csv'], [
    { us_state: 'California', members: 18, suppressed: false },
    { us_state: 'Wyoming', members: null, suppressed: true },
  ]);
  assert.equal(t['entry_airports.csv'].find(r => r.port_of_entry === 'Orlando (MCO)').members, null);
});

test('every exported column is documented in the data dictionary', async () => {
  const { buildTables, TABLES, dictionaryRows } = await lib();
  const t = buildTables(API);
  const documented = new Set(dictionaryRows().map(r => `${r.file}:${r.column}`));
  for (const [file, rows] of Object.entries(t)) {
    assert.ok(TABLES[file], `${file} has a schema`);
    for (const key of Object.keys(rows[0] || {})) assert.ok(documented.has(`${file}:${key}`), `${file}:${key}`);
    for (const c of TABLES[file].columns) assert.ok(c.description.length > 10, `${file}:${c.name} description`);
  }
});

test('CSV output quotes commas, quotes and newlines', async () => {
  const { toCsv } = await lib();
  const csv = toCsv([{ name: 'a' }, { name: 'b' }], [{ a: 'x, y', b: 'say "hi"' }, { a: null, b: 'line\nbreak' }]);
  assert.equal(csv, 'a,b\r\n"x, y","say ""hi"""\r\n,"line\nbreak"\r\n');
});

test('every official CSV has a source in metadata.json', () => {
  const files = fs.readdirSync(path.join(ROOT, 'data/official-stats')).filter(f => f.endsWith('.csv'));
  const listed = new Set(META.official_sources.map(s => s.file));
  for (const f of files) assert.ok(listed.has(f), `${f} needs an official_sources entry`);
  for (const s of META.official_sources) assert.match(s.url, /^https:\/\/[a-z.]*(uscis|state|dhs)\.gov\//, s.file);
  for (const s of META.official_sources) assert.match(s.updated || '', /^\d{4}-\d{2}-\d{2}$/, `${s.file}: updated date`);
});

test('the citation follows APA and names the license', async () => {
  const { citationText } = await lib();
  assert.equal(
    citationText(META, { year: 2026, version: '2026.12.02' }),
    `Saxon, E. D. (2026). ${META.title} (Version 2026.12.02) [Data set]. American Visa Guide. ${(META.concept_doi || META.doi) ? `https://doi.org/${META.concept_doi || META.doi}` : 'https://www.americanvisaguide.com/data'}`,
  );
  assert.equal(META.license.id, 'CC-BY-4.0');
});

// The year is when the cited dataset was published, not the year the site is built.
test('the citation year is the year of the latest dataset release', async () => {
  const { citationText } = await lib();
  assert.match(META.published || '', /^\d{4}-\d{2}-\d{2}$/, 'metadata.json published date');
  assert.match(citationText({ ...META, published: '2019-12-30' }), /^Saxon, E\. D\. \(2019\)\. /);
  assert.throws(() => citationText({ ...META, published: undefined }), /published/);
});

test('with a DOI, JSON-LD carries identifier and a download', async () => {
  const { jsonLdFor } = await lib();
  const ld = jsonLdFor({ ...META, concept_doi: '10.5281/zenodo.1' }, '/data/wait-times');
  assert.equal(ld.identifier, 'https://doi.org/10.5281/zenodo.1');
  assert.equal(ld.distribution[0].contentUrl, 'https://doi.org/10.5281/zenodo.1');
});

test('generated pages and CITATION.cff match metadata.json', () => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/fair/build-fair.mjs'), '--check'], { stdio: 'pipe' });
});

const pageFile = (url) => `public/${url.slice(1)}.html`;

test('each data page has valid Dataset or catalog JSON-LD and a cite note', () => {
  for (const [url, page] of Object.entries(META.pages)) {
    const html = read(pageFile(url));
    const m = html.match(/<script type="application\/ld\+json">\n([\s\S]*?)\n<\/script>/);
    assert.ok(m, `${url}: JSON-LD`);
    const ld = JSON.parse(m[1]);
    assert.equal(ld['@context'], 'https://schema.org');
    const type = { catalog: 'DataCatalog', methodology: 'TechArticle' }[page.kind] || 'Dataset';
    assert.equal(ld['@type'], type, url);
    assert.equal(ld.license, 'https://creativecommons.org/licenses/by/4.0/');
    if (type === 'Dataset') {
      assert.ok(ld.description.length >= 50, `${url}: Google needs 50+ characters`);
      assert.ok(ld.variableMeasured.length > 0, `${url}: variableMeasured`);
    }
    assert.match(html, /<!-- fair:cite -->[\s\S]*Cite and reuse this data[\s\S]*rel="license"[\s\S]*<!-- \/fair:cite -->\s*<\/main>/, `${url}: cite note`);
  }
});

// Google Search Console flags any Dataset without a description, license or
// creator, including the ones listed inside the /data catalog.
test('every Dataset, including those inside the catalog, has a description, license and creator', () => {
  const datasets = (node) => {
    if (!node || typeof node !== 'object') return [];
    const inside = Object.values(node).flatMap(datasets);
    return node['@type'] === 'Dataset' ? [node, ...inside] : inside;
  };
  const datasetPages = Object.values(META.pages).filter((p) => !['catalog', 'methodology'].includes(p.kind)).length;
  for (const [url, page] of Object.entries(META.pages)) {
    const m = read(pageFile(url)).match(/<script type="application\/ld\+json">\n([\s\S]*?)\n<\/script>/);
    const found = datasets(JSON.parse(m[1]));
    if (page.kind === 'catalog') assert.equal(found.length, datasetPages, `${url}: one entry for each dataset page`);
    else if (page.kind !== 'methodology') assert.ok(found.length > 0, `${url}: no Dataset found`);
    for (const d of found) {
      const label = `${url}: ${d.name}`;
      assert.ok(d.description?.length >= 50 && d.description.length <= 5000, `${label}: description of 50 to 5,000 characters`);
      assert.equal(d.license, 'https://creativecommons.org/licenses/by/4.0/', `${label}: license`);
      // schema.org allows one creator or a list.
      const creators = [d.creator].flat();
      assert.ok(creators.length > 0 && creators.every((c) => c?.name), `${label}: creator`);
    }
  }
});

test('the methodology page is in the sitemap, the data sidebar and the footer', () => {
  assert.match(read('public/sitemap.xml'), /<loc>https:\/\/www\.americanvisaguide\.com\/data\/methodology<\/loc>/);
  assert.match(read('public/js/section-nav.js'), /href: '\/data\/methodology'/);
  assert.match(read('public/js/nav.js'), /rel="license">CC BY 4\.0<\/a>[\s\S]*\/data\/methodology/);
  assert.match(read('public/data.html'), /href="\/data\/methodology"/);
});

test('page structured data credits the publisher and names no person', () => {
  const c = META.creators[0];
  for (const p of Object.keys(META.pages)) {
    const html = fs.readFileSync(path.join(ROOT, 'public', `${p.slice(1)}.html`), 'utf8');
    const block = html.match(/<!-- fair:jsonld -->[\s\S]*?<!-- \/fair:jsonld -->/)[0];
    for (const word of [c.family, c.given, c.orcid, c.affiliation, '"Person"']) assert.ok(!block.includes(word), `${p}: ${word}`);
    assert.ok(block.includes('American Visa Guide'), p);
  }
});

test('the creator carries a valid ORCID iD', () => {
  const orcid = META.creators[0].orcid;
  assert.match(orcid, /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/);
  const d = orcid.replace(/-/g, '');
  let t = 0; for (const c of d.slice(0, 15)) t = (t + +c) * 2;
  const r = (12 - (t % 11)) % 11;
  assert.equal(d[15], r === 10 ? 'X' : String(r));
});

test('the Zenodo collected period ends when the figures were computed, not at the newest case date', async () => {
  const { buildTables, dateRange, collectedRange } = await lib();
  const tables = buildTables(API, { exportedAt: '2026-12-03T09:00:00.000Z' });
  const cases = dateRange(tables);
  const collected = collectedRange(tables);
  assert.ok(cases.end < '2026-12-02', `newest case date ${cases.end} sits before the snapshot`);
  assert.equal(collected.start, cases.start);
  assert.equal(collected.end, '2026-12-02'); // API meta.last_updated

  // No computed time from the API: fall back to the export time.
  const noStamp = buildTables({ ...API, meta: { ...API.meta, last_updated: null } }, { exportedAt: '2026-12-03T09:00:00.000Z' });
  assert.equal(collectedRange(noStamp).end, '2026-12-03');
});

test('the collected period ends on the snapshot day even when a table holds a later scheduled date', async () => {
  const { collectedRange } = await lib();
  const tables = {
    'snapshot.csv': [{ exported_at: '2026-12-15T18:06:28.934Z', source_computed_at: '2026-12-15T17:59:01.716Z' }],
    'interview_letter_drops.csv': [{ drop_date: '2026-12-07', dq_from: '2025-02-04', interviews_to: '2027-01-13' }],
  };
  assert.deepEqual(collectedRange(tables), { start: '2025-02-04', end: '2026-12-15' });
});

test('exact dates are withheld when fewer than 5 members stand behind them', async () => {
  const { buildTables } = await lib();
  const api = { ...API,
    il_schedule: { recent_drops: [...API.il_schedule.recent_drops,
      { date: '2026-04-24', time: '15:45', gap: 7, dq_from: '2026-01-14', dq_to: '2026-01-14', dq_days: 1, il_count: 1, iv_from: '2026-07-23', iv_to: '2026-07-23', iv_count: 1 }] },
    awaiting_il: { months: [{ month: '2026-08', count: 5, dq_from: '2026-08-06', dq_to: '2026-08-24' }, { month: '2026-11', count: 1, dq_from: '2026-11-18', dq_to: '2026-11-18' }] } };
  const t = buildTables(api);
  const [big, small] = t['interview_letter_drops.csv'];
  assert.equal(big.dq_from, '2026-04-03');
  assert.equal(big.dates_suppressed, false);
  for (const k of ['dq_from', 'dq_to', 'dq_span_days', 'interviews_from', 'interviews_to']) assert.equal(small[k], null, k);
  assert.equal(small.letters_reported, 1);
  assert.equal(small.dates_suppressed, true);
  const [aug, nov] = t['awaiting_interview_letter.csv'];
  assert.equal(aug.dq_to, '2026-08-24');
  assert.deepEqual([nov.dq_from, nov.dq_to, nov.members_waiting, nov.dates_suppressed], [null, null, 1, true]);
});

test('the export leaves out the trends and hand-kept lookup, and places already withheld by the API stay withheld', async () => {
  const { buildTables, TABLES } = await lib();
  const t = buildTables({ ...API, state_distribution: { California: 18, Ohio: null } });
  for (const f of ['trends.csv', 'il_to_interview_lookup.csv']) {
    assert.ok(!(f in t), `${f} is built`);
    assert.ok(!(f in TABLES), `${f} is documented`);
  }
  assert.deepEqual(t['us_state_distribution.csv'][1], { us_state: 'Ohio', members: null, suppressed: true });
});

test('every official column has a type, a unit where it is a quantity, and its own description', async () => {
  const { dictionaryRows } = await lib();
  const dir = path.join(ROOT, 'data/official-stats');
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.csv'))) {
    const [head, first] = fs.readFileSync(path.join(dir, file), 'utf8').split(/\r?\n/);
    const rows = dictionaryRows({ [file]: { columns: head.split(','), source: 'S' } }).filter(r => r.file === `official/${file}`);
    for (const r of rows) {
      assert.match(r.type, /^(integer|number|date|string)$/, `${file} ${r.column}`);
      if (/integer|number/.test(r.type)) assert.ok(r.unit, `${file} ${r.column}: unit`);
      assert.ok(!r.description.startsWith('As published in'), `${file} ${r.column}: description`);
    }
    if (!first.includes('"')) first.split(',').forEach((v, i) => {
      if (/integer|number/.test(rows[i].type) && v !== '') assert.ok(!Number.isNaN(Number(v)), `${file} ${rows[i].column}: ${v}`);
      if (rows[i].type === 'integer' && v !== '') assert.ok(Number.isInteger(Number(v)), `${file} ${rows[i].column}: ${v}`);
    });
  }
});

// ---------- One set of rules: the site and Zenodo state the same ones ----------
const methods = () => import(path.join(ROOT, 'scripts/fair/methods.mjs'));
const unescape = (s) => s.replace(/&(rsquo|#39);/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('the methodology page lists every live rule, in order, and no planned rule', async () => {
  const { RULES, liveRules, METHODS_VERSION } = await methods();
  const html = read('public/data/methodology.html');
  const block = html.match(/<!-- fair:rules -->([\s\S]*?)<!-- \/fair:rules -->/)[1];
  assert.deepEqual([...block.matchAll(/<li>(.*?)<\/li>/g)].map(m => unescape(m[1])), liveRules('site').map(r => r.plain));
  assert.ok(block.includes(`Methods version ${METHODS_VERSION.site}.`));
  for (const r of RULES.filter(r => !r.live.site)) assert.ok(!unescape(html).includes(r.plain), r.id);
});

test('the methodology page discloses the imported records', async () => {
  const { importNote } = await methods();
  assert.ok(unescape(read('public/data/methodology.html')).includes(importNote(META)));
});

test('the methodology page does not call every long gap an error, or credit our 30-case rule to NCHS', () => {
  assert.doesNotMatch(read('public/data/methodology.html'), /cap as entry errors|The 30-case mark comes from/);
});

test('the Zenodo README states the live rules, the import and the methods version', async () => {
  const { RULES, liveRules, importNote, METHODS_VERSION } = await methods();
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'avg-readme-'));
  try {
    const input = path.join(tmp, 'api.json');
    fs.writeFileSync(input, JSON.stringify(API));
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/fair/export-dataset.mjs'),
      '--input', input, '--out', tmp, '--version', 'test', '--no-zip'], { stdio: 'pipe' });
    const readme = fs.readFileSync(path.join(tmp, 'avg-data-test/README.md'), 'utf8');
    for (const r of liveRules('dataset')) assert.ok(readme.includes(r.technical), r.id);
    for (const r of RULES.filter(r => !r.live.dataset)) assert.ok(!readme.includes(r.technical), r.id);
    assert.ok(readme.includes(importNote(META)));
    assert.ok(fs.readFileSync(path.join(tmp, 'avg-data-test/METHODS.md'), 'utf8').includes('## Margins'));
    assert.ok(readme.includes(`Methods version ${METHODS_VERSION.dataset}`));
    assert.ok(readme.includes('The site counts each of them separately: https://www.americanvisaguide.com/data/interviews.'));
    // Most members counted as censored for passport return stopped logging: they are not waiting.
    assert.ok(readme.includes('For `interview_to_passport`, `censored` counts members who reported no passport date, most of whom did not come back to log it.'));
    assert.ok(readme.includes('The tables still show how many members were waiting by DQ month and how many letters each IL drop had, even when the count is below 5.'));
    assert.match(readme, /Department of Homeland Security/);
    assert.doesNotMatch(readme, /plausibility cap, as entry errors|flag follows the minimum sample size/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('the export stops if the API does not report unaccounted members yet', async () => {
  const { checkPhases } = await lib();
  const row = (extra) => [{ key: 'dq_to_il', ...extra }];
  assert.throws(() => checkPhases(row({})), /unaccounted/);
  assert.doesNotThrow(() => checkPhases(row({ unaccounted: 0 })));
});

test('the methodology page does not guess why a letter is missing, or say most long gaps are mistakes', () => {
  assert.doesNotMatch(read('public/data/methodology.html'), /probably not updated|because most are typing mistakes|Each step shows how many members are still waiting/);
});

// ---------- Margins and the checks ----------
test('phases.csv gives each margin, and none where the median is withheld', async () => {
  const { buildTables } = await lib();
  const [a, b] = buildTables(API)['phases.csv'];
  const pick = (r) => [r.margin_low_days, r.margin_high_days, r.groups, r.group_type, r.margin_approximate];
  assert.deepEqual(pick(a), [4.3, 6, 40, 'member', false]);
  assert.deepEqual(pick(b), [null, null, 6, 'IL drop', null]);
});

test('method_checks.csv gives the group check for published medians only, and names no batch or date', async () => {
  const { buildTables } = await lib();
  assert.deepEqual(buildTables(API)['method_checks.csv'], [
    { figure: 'approval_to_welcome', value: 5, n: 40, groups: 40, group_type: 'member', margin_low: 4.3, margin_high: 6, drop_one_low: 5, drop_one_high: 5, runs: 5000, seed: 20261219 },
  ]);
});

test('the export stops if the API does not report margins or the wait at each drop yet', async () => {
  const { checkMethods } = await lib();
  assert.doesNotThrow(() => checkMethods(API));
  assert.throws(() => checkMethods({ ...API, methods: undefined }), /Deploy the current api\/ code, then export/);
  assert.throws(() => checkMethods({ ...API, methods: { ...API.methods, margins: {} } }), /approval_to_welcome/);
  const [{ median_wait, ...old }] = API.il_schedule.recent_drops;
  assert.throws(() => checkMethods({ ...API, il_schedule: { recent_drops: [old] } }), /Deploy the current/);
});

test('the export asks the API for the margins, whatever address it is given', async () => {
  const { methodsUrl } = await lib();
  assert.equal(methodsUrl('https://x.test/api/data'), 'https://x.test/api/data?methods=1');
  assert.equal(methodsUrl('http://localhost:3000/api/data?cb=2'), 'http://localhost:3000/api/data?cb=2&methods=1');
});

test('backtest.csv gives the result in one row, and an API without it stops the export', async () => {
  const { buildTables, checkMethods } = await lib();
  assert.deepEqual(buildTables(API)['backtest.csv'], [{ figure: 'dq_to_il', il_drops: 14, longer: 11, same: 3, shorter: 0,
    typical_miss_days: 12.5, members: 164, in_middle_half: 55, first_il_drop: '2025-07-21', last_il_drop: '2026-07-14' }]);
  assert.deepEqual(buildTables({ ...API, methods: { ...API.methods, backtest: null } })['backtest.csv'], []);
  assert.throws(() => checkMethods({ ...API, methods: { ...API.methods, backtest: undefined } }), /Deploy the current/);
  assert.doesNotThrow(() => checkMethods({ ...API, methods: { ...API.methods, backtest: null } }));
});

test('interview_letter_drops.csv gives the middle wait from 10 members or more, and no share with a letter by day', async () => {
  const { buildTables, TABLES } = await lib();
  const drop = (il_count, median_wait) => ({ ...API.il_schedule.recent_drops[0], il_count, median_wait });
  const t = buildTables({ ...API, il_schedule: { recent_drops: [drop(10, 70.5), drop(9, 96), drop(3, null)] } });
  assert.deepEqual(t['interview_letter_drops.csv'].map(r => r.median_wait_days), [70.5, null, null]);
  assert.ok(!('letter_wait_curve.csv' in TABLES) && !('letter_wait_curve.csv' in t));
});

test('dq_quarters.csv carries the API quarters with their fiscal labels', async () => {
  const { buildTables } = await lib();
  const row = { quarter: 'Oct–Dec 2025', quarter_start: '2025-10-01', fiscal_year: 2026, fiscal_quarter: 1, members: 55,
    letters: 54, no_letter: 1, complete: true, median_days: 70.5, p25_days: 64, p75_days: 76 };
  const t = buildTables({ dq_quarters: [row, { ...row, quarter: 'Apr–Jun 2026', quarter_start: '2026-04-01', fiscal_quarter: 3, complete: false, median_days: null, p25_days: null, p75_days: null }] });
  assert.deepEqual(t['dq_quarters.csv'][0], { ...row, small_sample: false });
  assert.equal(t['dq_quarters.csv'][1].median_days, null);
  assert.equal(t['dq_quarters.csv'][1].small_sample, null, 'no median, no flag');
});

// Rule 7: a median from fewer than 30 cases is flagged, as in phases.csv.
test('dq_quarters.csv flags a median from fewer than 30 letters', async () => {
  const { buildTables } = await lib();
  const row = { quarter: 'Apr–Jun 2025', quarter_start: '2025-04-01', fiscal_year: 2025, fiscal_quarter: 3, members: 28,
    letters: 28, no_letter: 0, complete: true, median_days: 42, p25_days: 16, p75_days: 47 };
  const t = buildTables({ dq_quarters: [row, { ...row, members: 30, letters: 30 }] });
  assert.equal(t['dq_quarters.csv'][0].small_sample, true);
  assert.equal(t['dq_quarters.csv'][1].small_sample, false);
});
