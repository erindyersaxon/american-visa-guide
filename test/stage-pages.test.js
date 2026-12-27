// Guard for the guide stage pages and the /guide hub: they stay on the shared
// guide-article components, carry no stray inline styles, and keep every anchor
// ID that Discord links depend on.
// Spec: docs/superpowers/specs/2026-10-25-stage-pages-migration-design.md
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = process.env.STAGE_PAGES_ROOT || path.join(__dirname, '..', 'public');
const snapshot = require('./fixtures/stage-ids.json');
const allowlist = require('./fixtures/stage-inline-allowlist.json');

const PAGES = ['guide.html', ...['after-interview', 'before-you-leave', 'crba', 'delayed-i130', 'i130',
  'interview-letter', 'interview', 'medical', 'nvc', 'us-entry', 'waiting',
  // Child pages split from Stage 1 and Stage 2 on 8 December 2026
  'i130/before-you-file', 'i130/evidence', 'i130/filing', 'i130/while-you-wait', 'i130/rfe', 'i130/petitioner-interview', 'i130/mistakes-and-denials',
  'nvc/financial', 'nvc/documents', 'nvc/dq',
  // Child pages split from Stage 6 on 9 December 2026
  'interview/prepare', 'interview/questions', 'interview/on-the-day', 'interview/experiences',
  // Moved into the guide from /interview on 9 December 2026
  'interview/reinterview', 'after-interview/221g', 'after-interview/administrative-processing', 'domicile', 'other-embassies'].map(p => `guide/${p}.html`)];
const OLD = ['info-card', 'info-card-head', 'stage-h1', 'stage-meta', 'stage-bottomline', 'stage-actions',
  'warning', 'tip']; // old .info-card modifiers: callouts use callout-warn / callout-good

// Attribute values in any quoting: "x", 'x' or bare x
const attrValues = (html, name) => [...html.matchAll(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'gi'))]
  .map(m => m[1] ?? m[2] ?? m[3]);
const version = (html, file) => (html.match(new RegExp(`/css/${file}\\?v=([0-9a-z]+)`)) || [])[1];

for (const page of PAGES) {
  test(`stage page ${page}`, () => {
    const html = fs.readFileSync(path.join(PUBLIC, page), 'utf8');

    const allowed = new Set(allowlist.filter(a => a.page === page).map(a => a.style));
    const styles = attrValues(html, 'style');
    assert.deepEqual(styles.filter(s => !allowed.has(s)), [], `${page}: inline styles`);

    const classTokens = attrValues(html, 'class').flatMap(v => v.split(/\s+/));
    assert.deepEqual(classTokens.filter(t => OLD.includes(t)), [], `${page}: old classes`);

    const main = html.match(/<main\b[^>]*\sclass="([^"]*)"/);
    assert.ok(main && main[1].split(/\s+/).includes('guide-article'), `${page}: main opt-in`);

    const idx = name => html.indexOf(`/css/${name}`);
    assert.ok(idx('guide-article.css') !== -1 && idx('guide-article.css') < idx('readability.css'),
      `${page}: css order`);

    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(ids, snapshot[page], `${page}: ids`);
  });
}

// Browsers keep /css files by address: every page must ask for the same build of each stylesheet.
test('stage pages share one version of each stylesheet', () => {
  for (const file of ['guide-article.css', 'stage.css']) {
    const versions = new Set(PAGES.map(p => version(fs.readFileSync(path.join(PUBLIC, p), 'utf8'), file)));
    assert.equal(versions.size, 1, `${file}: ${[...versions].join(', ')}`);
    assert.ok([...versions][0], `${file}: missing ?v=`);
  }
});

// One list per stage page (11 December 2026): the "Before you move on" checks
// close the Action list, inside its section, and never repeat at the foot of the page.
test('stage pages keep their checks inside the action list', () => {
  const STAGES = ['i130', 'delayed-i130', 'crba', 'nvc', 'waiting', 'interview-letter', 'medical', 'interview',
    'after-interview', 'before-you-leave', 'us-entry'];
  for (const s of STAGES) {
    const html = fs.readFileSync(path.join(PUBLIC, `guide/${s}.html`), 'utf8');
    assert.doesNotMatch(html, /<section class="stage-verify"/, `${s}: separate Before you move on section`);
    assert.doesNotMatch(html, /href="#before-you-move-on-title"/, `${s}: contents link to the old section`);
    const at = html.indexOf('id="before-you-move-on-title"');
    if (at < 0) continue;
    const start = html.indexOf('id="action-list-title"');
    assert.ok(start > 0 && start < at && at < html.indexOf('</section>', start), `${s}: checks outside the action list`);
  }
});

// Action lists (11 December 2026): one line near the top counts the tasks and
// links to the list, which sits after the page text in one <ol> per role.
// No "Do this first", and items stay short.
test('stage pages end with a short action list grouped by role', async () => {
  const { loadStages, STAGE_PAGES } = await import('../scripts/workbook/extract.mjs');
  const stages = loadStages(PUBLIC);
  STAGE_PAGES.forEach((p, i) => {
    const html = fs.readFileSync(path.join(PUBLIC, p.file), 'utf8');
    assert.doesNotMatch(html, /Do this first:/, `${p.url}: Do this first`);
    const after = html.slice(html.indexOf('</header>'));
    assert.match(after, /^<\/header>\s*<p class="action-jump"><a href="#action-list-title">Your action list<\/a>: (\d+) tasks/, `${p.url}: jump line`);
    assert.equal(Number(after.match(/: (\d+) tasks/)[1]), stages[i].actions.length, `${p.url}: task count`);
    const at = html.indexOf('class="article-actions-section"');
    assert.ok(at > html.indexOf('id="stage-tools-title"'), `${p.url}: action list before the page text`);
    const section = html.slice(at, html.indexOf('</section>', at));
    for (const [, list] of section.matchAll(/<ol class="article-actions">([\s\S]*?)<\/ol>/g)) {
      const roles = new Set([...list.matchAll(/class="role role--[a-z]+">([^<]+)</g)].map(m => m[1]));
      assert.equal(roles.size, 1, `${p.url}: one role per group, got ${[...roles]}`);
    }
    const words = stages[i].actions.reduce((n, t) => n + t.text.split(/\s+/).length, 0) / stages[i].actions.length;
    assert.ok(words <= 25, `${p.url}: ${words.toFixed(1)} words an item`);
  });
});

// Erin, 26 December 2026: a UK filer can find how to ask for an expedite at
// every stage where an office still holds the case.
test('each stage with a pending case says how to ask for an expedite', () => {
  const read = (p) => fs.readFileSync(path.join(__dirname, '..', 'public', 'guide', `${p}.html`), 'utf8');
  for (const p of ['i130', 'delayed-i130', 'nvc', 'nvc/dq', 'waiting', 'interview-letter', 'after-interview']) {
    assert.match(read(p), /id="expedite"/, `${p} has no expedite section`);
  }
  for (const p of ['medical', 'interview']) {
    assert.match(read(p), /href="\/guide\/interview-letter#expedite"/, `${p} does not link to London's route`);
  }
});
