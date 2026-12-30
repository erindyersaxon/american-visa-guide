// /tools/tax-planner is the download page for the generated tax and FBAR planner.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const pageFile = path.join(PUBLIC, 'tools/tax-planner.html');
const page = () => fs.readFileSync(pageFile, 'utf8');

test('the deploy builds the planner before the search index', () => {
  const cmd = JSON.parse(read('vercel.json')).buildCommand;
  const [master, planner, search] = ['build-workbook', 'build-tax-planner', 'build-search'].map((s) => cmd.indexOf(`node scripts/${s}.mjs`));
  assert.ok(master >= 0 && master < planner && planner < search, cmd);
  assert.equal(JSON.parse(read('package.json')).scripts['build:tax-planner'], 'node scripts/build-tax-planner.mjs');
});

test('the generated file is git-ignored and linked from the page', async () => {
  const { OUTPUT } = await import('../scripts/build-tax-planner.mjs');
  assert.ok(read('.gitignore').split('\n').includes(path.relative(ROOT, OUTPUT)));
  assert.ok(page().includes(`href="/${path.relative(PUBLIC, OUTPUT)}" download`));
  assert.ok(!/tax-planner-20\d\d\.xlsx/.test(page()));
});

test('the page says what stays private and what is left out', () => {
  assert.match(page(), /nothing you type reaches this site/i);
  assert.match(page(), /rough estimate/i);
  assert.match(page(), /not tax advice/i);
  assert.match(page(), /id="left-out"/);
  assert.match(page(), /https:\/\/www\.irs\.gov\/publications\/p519/);
  assert.match(page(), /https:\/\/www\.irs\.gov\/publications\/p501/);
  assert.match(page(), /https:\/\/taxfoundation\.org\//);
});

test('the page lists everything the spreadsheet leaves out', async () => {
  const { LEFT_OUT } = await import('../scripts/tax-planner/sheets.mjs');
  const text = page().replace(/&rsquo;/g, '’');
  for (const item of LEFT_OUT) assert.ok(text.includes(item), item);
});

test('Tools, Tax after you move, and Stages 8 and 9 link to the planner', () => {
  for (const f of ['tools.html', 'life/tax.html', 'guide/before-you-leave.html', 'guide/us-entry.html'])
    assert.ok(read(`public/${f}`).includes('href="/tools/tax-planner"'), f);
});

test('the Tools list and the sitemap include the planner', () => {
  const { SECTIONS, TOOLS, RELATED_TOOLS } = require('../public/js/section-nav.js');
  assert.ok(SECTIONS.tools.groups.flatMap((g) => g.links).some((l) => l.href === '/tools/tax-planner'));
  assert.equal(TOOLS['/tools/tax-planner'].title, 'Tax and FBAR planner');
  for (const p of ['/life/tax', '/guide/before-you-leave', '/guide/us-entry']) assert.ok(RELATED_TOOLS[p].includes('/tools/tax-planner'), p);
  assert.ok(read('public/sitemap.xml').includes('https://www.americanvisaguide.com/tools/tax-planner<'));
});

test('the master workbook gains exactly one planner task', async () => {
  const { loadStages } = await import('../scripts/workbook/extract.mjs');
  const found = JSON.stringify(loadStages(PUBLIC)).match(/in the tax planner/gi) || [];
  assert.equal(found.length, 1);
});

test('the page answers the first questions before it describes the spreadsheet, then links Excel1040', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public/tools/tax-planner.html'), 'utf8');
  const at = (id) => html.indexOf(`id="${id}"`);
  assert.ok(at('questions') > 0 && at('questions') < at('tabs'), 'questions come first');
  const answers = html.slice(at('questions'), at('tabs'));
  assert.ok((answers.match(/<h3/g) || []).length >= 6);
  assert.ok(at('full-return') > at('left-out'), 'the full return comes after what the planner leaves out');
  assert.match(html.slice(at('full-return')), /https:\/\/sites\.google\.com\/view\/incometaxspreadsheet\/home/);
});

test('the help section says who free help cannot take before it lists the links', () => {
  const html = page();
  const help = html.slice(html.indexOf('id="help"'), html.indexOf('id="sources"'));
  assert.ok(help.indexOf('$10,000') > 0 && help.indexOf('$10,000') < help.indexOf('sitelocator'), 'the FBAR limit comes first');
  assert.match(help, /dual-status/);
  for (const url of ['freetaxassistance.for.irs.gov/s/sitelocator', 'taxaide.aarpfoundation.org', 'myfreetaxes.com', 'irs.gov/file-your-taxes-for-free',
    'irs.treasury.gov/rpo/rpo.jsf', 'taxadmin.org/fta-members', 'boston.gov', 'bostonabcd.org', 'bpl.bibliocommons.com', 'mass.gov/info-details/find-a-tax-professional'])
    assert.ok(help.includes(url), url);
  assert.ok(!help.includes('apps.irs.gov/app/vita'), 'that page trains volunteers');
});

test('the page explains hard cases itself, and says the section is incomplete', () => {
  const html = page();
  const hard = html.slice(html.indexOf('id="hard-cases"'), html.indexOf('id="full-return"'));
  assert.match(hard, /incomplete/);
  for (const word of ['Self-employment', 'Pensions', 'Non-US funds', 'UK employer', 'two states', 'Rental', 'earlier years', 'Form 8621', 'Form 5471', 'Form 3520']) assert.ok(hard.includes(word), word);
  assert.ok(!/hides the figures/.test(html));
});

test('the page says how to avoid a penalty for paying too little', () => {
  const html = page();
  assert.match(html, /What if we have tax left to pay\?/);
  for (const part of ['90%', '$1,000', '15 January 2027', 'irs.gov/publications/p505']) assert.ok(html.includes(part), part);
});

test('the page explains why it needs exchange rates and where to find both', () => {
  const start = page().indexOf('exchange rate do we need');
  assert.ok(start > 0);
  const answer = page().slice(start, page().indexOf('<h3', start));
  for (const url of ['yearly-average-currency-exchange-rates', 'currency-exchange-rates-converter', 'p5569.pdf', 'instructions/i8938']) assert.ok(answer.includes(url), url);
});

const FIRMS = ['https://www.greenbacktaxservices.com/', 'https://universaltaxprofessionals.com/', 'https://brighttax.com/', 'https://www.myexpattaxes.com/', 'https://expatfile.tax/'];

test('the page and the spreadsheet both say this is not tax advice and suggest a professional for the first year', async () => {
  const { ADVICE } = await import('../scripts/tax-planner/sheets.mjs');
  const html = page();
  const top = html.slice(html.indexOf('class="disclaimer"'), html.indexOf('id="questions"'));
  assert.match(ADVICE, /not tax advice.*not a tax professional.*at least their first year/);
  const [notice, suggestion] = ADVICE.split(/(?<=\.) /);
  const link = 'professional tax preparation';
  assert.ok(top.includes(`<strong>${notice}</strong> ${suggestion.replace(link, `<a href="#tax-preparation">${link}</a>`)}`));
});

test('the planner page lists the same tax firms and tools as Tax after you move', () => {
  const html = page();
  const section = html.slice(html.indexOf('id="tax-preparation"'), html.indexOf('id="questions"'));
  assert.match(section, /do not support clients after relocation/);
  for (const url of FIRMS) {
    assert.ok(section.includes(`href="${url}"`), url);
    assert.ok(read('public/life/tax.html').includes(`href="${url}"`), url);
  }
});
