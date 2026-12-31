// Guard for the shared section sidebar (public/js/section-nav.js): one link
// list per section, rendered as a rail on wide screens and an "In this
// section" fold-out on phones. Replaces the sidebars that were copied by hand
// into every guide and naturalization page (SITE_REVIEW_HANDOFF.md, N2).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '..', 'public');
const { SECTIONS } = require('../public/js/section-nav.js');

function pages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ['pagefind', '_design-preview'].includes(e.name) ? [] : pages(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}
const urlOf = (file) => ('/' + path.relative(PUBLIC, file).split(path.sep).join('/'))
  .replace(/\.html$/, '').replace(/\/index$/, '') || '/';
const ALL = pages(PUBLIC).map((f) => ({ url: urlOf(f), html: fs.readFileSync(f, 'utf8') }));
const sectionOf = (html) => (html.match(/section-nav\.js\?v=[^"]*" data-section="([^"]+)"/) || [])[1];
const linksOf = (key) => SECTIONS[key].groups.flatMap((g) => g.links.filter((l) => l.href).map((l) => l.href));

// Pages in a section that are reached from a parent page, not the list.
const OFF_LIST = new Set(['/guide/delayed-i130/mandamus']);

// The Tools hub is itself the full list of tools, so it doesn't get the sidebar.
const NO_SIDEBAR = new Set(['/tools']);

test('every guide, naturalization, tool and data page uses the shared sidebar', () => {
  for (const { url, html } of ALL) {
    const top = url.split('/')[1];
    if (!['guide', 'naturalization', 'tools', 'data'].includes(top) || NO_SIDEBAR.has(url)) continue;
    assert.equal(sectionOf(html), top, `${url}: data-section="${top}"`);
    assert.match(html, /section-nav\.css\?v=/, `${url}: loads section-nav.css`);
    assert.match(html, /<body[^>]*class="[^"]*\bhas-snav\b/, `${url}: body.has-snav (no layout shift)`);
  }
});

test('no page keeps a hand-copied sidebar or floating section button', () => {
  for (const { url, html } of ALL) {
    assert.doesNotMatch(html, /<aside class="sidebar"/, `${url}: old sidebar`);
    assert.doesNotMatch(html, /id="mobileNavToggle"|id="mobileNavDrawer"/, `${url}: old phone drawer`);
  }
});

test('each section list includes every page that opts in to it', () => {
  for (const { url, html } of ALL) {
    const key = sectionOf(html);
    if (!key || OFF_LIST.has(url)) continue;
    assert.ok(SECTIONS[key], `${url}: unknown section "${key}"`);
    assert.ok(linksOf(key).includes(url), `${url}: missing from the ${key} list`);
  }
});

test('every internal link in a section list points at a real page', () => {
  const urls = new Set(ALL.map((p) => p.url));
  for (const key of Object.keys(SECTIONS)) {
    for (const href of linksOf(key)) {
      if (!href.startsWith('/')) continue;
      const bare = href.split(/[#?]/)[0];
      assert.ok(urls.has(bare), `${key}: ${href} has no page`);
    }
  }
});

test('group labels sort the evidence examples, and every label has links under it', () => {
  for (const key of Object.keys(SECTIONS)) {
    for (const g of SECTIONS[key].groups) {
      g.links.forEach((l, i) => {
        if (!l.group) return;
        assert.ok(!l.href, `${key}: a group label is not a link`);
        const next = g.links[i + 1];
        assert.ok(next && next.href && next.sub, `${key}: "${l.group}" has an indented link under it`);
      });
    }
  }
  const ex = SECTIONS.tools.groups.find((g) => g.heading === 'Stage 1: Evidence examples');
  assert.ok(ex, 'examples have their own heading');
  assert.deepEqual(ex.links.filter((l) => l.group).map((l) => l.group), ['Spouses', 'Children', 'Parents and siblings']);
  assert.equal(ex.links.filter((l) => l.href).length, 9);
  assert.ok(ex.links.filter((l) => l.href).every((l) => !/Example$/.test(l.text)), 'no repeated "Example"');
});

test('the data section lists its pages in the agreed groups', () => {
  const s = SECTIONS.data;
  assert.ok(s, 'SECTIONS.data exists');
  assert.equal(s.label, 'Data');
  assert.deepEqual(s.groups.map((g) => g.heading || null), [null, 'From members', 'From official reports', null]);
  assert.deepEqual(linksOf('data').slice(0, 12), ['/data', '/data/dashboard', '/data/how-long', '/data/2026-review', '/data/interview-letters', '/data/wait-times', '/data/interviews', '/data/escalations', '/data/i130-us', '/data/family-visas', '/data/tracker-vs-uscis', '/data/uk-born']);
  assert.deepEqual(s.groups[2].links.map((l) => l.text), ['I-130s across the US', 'London and worldwide family visa data', "Do members' waits match USCIS?", 'UK-born green card holders and new citizens']);
  assert.equal(linksOf('data')[12], 'https://forms.fillout.com/t/dTRqnkx9uxus');
});

// Article sections: text on the left, "On this page" and "Related tools" in
// a rail on the right (section-nav.js, mountPageRail); the section list stays
// in the "In this section" fold-out. The /guide overview lists every stage and
// child page in its body, so it takes the rail too (GUIDE_HUB_REVIEW.md, G3).
// SITE_CONSISTENCY_TASKS.md, D1: interview, public charge and naturalization
// join as each moves (T3, T4, T5); tools and data keep the left sidebar.
const RAIL_SECTIONS = ['guide', 'public-charge', 'naturalization'];

test('every page in a rail section uses the right-hand rail', () => {
  for (const { url, html } of ALL) {
    if (!RAIL_SECTIONS.includes(url.split('/')[1])) continue;
    const body = (html.match(/<body[^>]*class="([^"]*)"/) || [])[1] || '';
    assert.match(body, /\bhas-snav\b/, `${url}: body.has-snav (no layout shift)`);
    assert.match(body, /\bhas-srail\b/, `${url}: body.has-srail`);
  }
});

// D1: tools and data keep the left sidebar, so readers can switch between
// sibling pages. The five interview tools moved off the rail in T7.
const SIDEBAR_SECTIONS = ['tools', 'data'];

test('tool and data pages use the left sidebar, not the rail', () => {
  for (const { url, html } of ALL) {
    if (!SIDEBAR_SECTIONS.includes(url.split('/')[1])) continue;
    const body = (html.match(/<body[^>]*class="([^"]*)"/) || [])[1] || '';
    // The /tools hub has its own layout; the pages inside each section carry the sidebar.
    if (url.split('/').length > 2) assert.match(body, /\bhas-snav\b/, `${url}: body.has-snav`);
    assert.doesNotMatch(body, /\bhas-srail\b/, `${url}: no rail (D1)`);
  }
});

// T18: long tool and data pages keep the left sidebar (D1) and carry an
// "On this page" box under the intro instead. Every link in it lands on one id.
const OTP_PAGES = ['/data/escalations', '/tools/checklist-i130', '/tools/worksheet-i864',
  '/tools/relationship-evidence', '/privacy',
  ...ALL.filter(({ url }) => url.startsWith('/tools/relationship-evidence/')).map(({ url }) => url)];

test('long tool and data pages carry an On this page box whose links resolve', () => {
  for (const url of OTP_PAGES) {
    const page = ALL.find((p) => p.url === url);
    assert.ok(page, url);
    const box = (page.html.match(/<nav class="toc otp[^"]*"[\s\S]*?<\/nav>/) || [])[0];
    assert.ok(box, `${url}: On this page box`);
    const ids = [...box.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    assert.ok(ids.length >= 2, `${url}: at least two entries`);
    for (const id of ids) {
      assert.equal(page.html.split(`id="${id}"`).length - 1, 1, `${url}: #${id} exists once`);
    }
  }
});

// The hub's outline is the full map of the guide: when a stage gains a child
// page in the sidebar list, the hub must list it too.
test('the /guide outline lists every page in the guide sidebar', () => {
  const hub = ALL.find((p) => p.url === '/guide').html;
  const main = hub.slice(hub.indexOf('<main'), hub.indexOf('</main>'));
  const stages = SECTIONS.guide.groups.find((g) => g.heading === 'Stages').links;
  for (const { href } of stages) assert.ok(main.includes(`href="${href}"`), `/guide body links ${href}`);
});

// One notice above the content at most (EDITORIAL_STANDARDS_REVIEW.md, H1): the
// hub leaves the weekly London update to / and /news.
test('the /guide hub carries no live notice', () => {
  const hub = ALL.find((p) => p.url === '/guide').html;
  assert.doesNotMatch(hub, /data-live-notice|live-notice\.js/);
});
