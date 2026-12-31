// The 2026 roundup (/data/2026-review): one data file feeds the page and the
// share images, so the two can't show different figures. Where the site already
// holds an official figure, these tests compare the roundup with it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const csv = (p) => {
  const [head, ...rows] = read(p).trim().split(/\r?\n/).map((l) => l.split(','));
  return rows.map((r) => Object.fromEntries(head.map((k, i) => [k, r[i]])));
};
const snapshot = (p) => JSON.parse(read(p).match(/id="av-snapshot"[^>]*>([\s\S]*?)<\/script>/)[1]);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const figure = (html, name) => html.match(new RegExp(`<figure[^>]*id="chart-${name}"[\\s\\S]*?</figure>`))[0];
const section = (html, id) => html.match(new RegExp(`<section[^>]*id="${id}"[\\s\\S]*?</section>`))[0];

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

let data, page, images, css, CHARTS, chart, words, fillPage, cardHtml, cardCss, fingerprint, nextVersion, publishedRecord, changedInPlace;
test.before(async () => {
  data = JSON.parse(read('data/roundup-2026.json'));
  page = read('public/data/2026-review.html');
  ({ CHARTS, chart, words } = await import('../scripts/roundup/charts.mjs'));
  ({ fillPage } = await import('../scripts/roundup/fill-page.mjs'));
  ({ cardHtml, cardCss, fingerprint, nextVersion, publishedRecord, changedInPlace } = await import('../scripts/roundup/make-images.mjs'));
  css = cardCss();
  images = JSON.parse(read('data/roundup-2026-images.json'));
});

test('the approvals match the collected USCIS file', () => {
  const q = csv('data/official-stats/ir_quarterly.csv');
  const got = data.approvals.quarters.map((r) => [r.y2025, r.y2026]);
  const want = [2, 3, 4].map((n) => [`FY25Q${n}`, `FY26Q${n}`].map((k) => Number(q.find((r) => r.quarter === k).ir_approved)));
  assert.deepEqual(got, want);
});
test('the queue figures match the collected USCIS file', () => {
  const q = csv('data/official-stats/ir_quarterly.csv');
  for (const [key, id] of [['y2025', 'FY25Q4'], ['y2026', 'FY26Q4']]) {
    const r = q.find((x) => x.quarter === id);
    assert.deepEqual(data.approvals.queue[key], { received: +r.ir_received, decided: +r.ir_approved + +r.ir_denied, pending: +r.ir_pending });
  }
  const months = (x) => Math.round(x.pending / x.decided * 3);
  assert.deepEqual([months(data.approvals.queue.y2025), months(data.approvals.queue.y2026)], [10, 28]);
});
test('the visas match the State Department figures on /data/family-visas', () => {
  const rows = snapshot('public/data/family-visas.html').data.worldwide;
  const at = (m, k) => Number(rows.find((r) => r.month === m)[k]);
  assert.deepEqual(data.visas.pause, ['2025-02', '2026-02'].map((m) => at(m, 'pause_countries')));
  assert.deepEqual(data.visas.other, ['2025-02', '2026-02'].map((m) => at(m, 'other_countries')));
});
test('the green card figures match the totals file', () => {
  const rows = csv('data/gc-ssn-2026-totals.csv').filter((r) => r.measure === 'days_entry_to_card_received');
  for (const [key, group] of [['before', 'entered before Apr 2026'], ['since', 'entered from Apr 2026']]) {
    const r = rows.find((x) => x.group === group);
    assert.deepEqual(data.greencards[key], { days: Number(r.median), members: Number(r.n) });
  }
});
test('the pause counts add up, and the squares come to 100', () => {
  const p = data.pause;
  assert.equal(p.approved + p.refused_again, p.redecided);
  const html = chart('pause', data);
  assert.match(html, /About 36,775/);
  assert.equal((html.match(/class="rd-sq/g) || []).length, 100);
  assert.equal((html.match(/rd-sq--wait/g) || []).length, 83);
});
test('the London gap is counted from its dates', () => {
  assert.match(chart('london', data), /146 days/);
  assert.equal(data.london.drops.reduce((n, d) => n + d.letters, 0), 109);
});
test('every chart names its source and date, and only a share image carries the credit', () => {
  for (const name of CHARTS) {
    for (const k of ['title', 'caption', 'label', 'source', 'as_of', 'alt']) assert.ok(data[name][k], `${name}: ${k}`);
    assert.doesNotMatch(chart(name, data), /americanvisaguide\.com/, name);
    const shared = chart(name, data, { credit: true });
    assert.equal(shared.split('<p class="cr">Chart: americanvisaguide.com</p>').length, 2, name);
    assert.equal(shared.split('americanvisaguide.com').length, 2, `${name}: the address appears once, under the chart`);
  }
});
test('headlines take their figures from the data, so they change with it', () => {
  assert.match(words('approvals', data).title, /68% fewer/);
  assert.match(words('pause', data).title, /^83 of every 100/);
  assert.match(words('visas', data).title, /98% fewer/);
  assert.match(words('london', data).title, /146 days/);
  assert.match(words('greencards', data).title, /within 18 days/);
  const changed = structuredClone(data);
  changed.greencards.since.days = 21;
  assert.match(words('greencards', changed).title, /within 21 days/);
  for (const name of CHARTS) for (const v of Object.values(words(name, data))) assert.doesNotMatch(v, /[{}]|undefined|NaN/, name);
});
test('each chart describes itself to screen readers with its figures', () => {
  const label = (name) => chart(name, data).match(/role="img" aria-label="([^"]+)"/)[1];
  assert.match(label('approvals'), /232,609[\s\S]*74,626/);
  assert.match(label('visas'), /16,663[\s\S]*372/);
  assert.match(label('london'), /24 on 29 May/);
  assert.match(label('greencards'), /40 days[\s\S]*18 days/);
});

test('the page holds the charts the data file makes', () => {
  assert.equal(fillPage(page, data, images), page, 'run npm run build:roundup');
  for (const name of CHARTS) assert.match(page, new RegExp(`<figure[^>]*id="chart-${name}"`));
});
test('each chart says where its figures come from, beside it', () => {
  for (const name of CHARTS) {
    const fig = figure(page, name);
    assert.ok(fig.includes(data[name].label), name);
    assert.ok(text(fig).includes(longDate(data[name].as_of)), `${name}: as-of date`);
  }
});
test('readers can find the page', () => {
  assert.match(read('public/data.html'), /href="\/data\/2026-review"/);
  assert.match(read('public/2026-timeline.html'), /href="\/data\/2026-review"/);
  assert.match(page, /href="\/2026-timeline"/);
  assert.match(read('public/llms.txt'), /\/data\/2026-review/);
  assert.match(read('public/sitemap.xml'), /<loc>https:\/\/www\.americanvisaguide\.com\/data\/2026-review<\/loc>/);
});
test('the text uses the same figures as the charts', () => {
  const n = (v) => v.toLocaleString('en-US');
  const has = (id, list) => { const t = text(section(page, id)); for (const v of list) assert.ok(t.includes(v), `${id}: ${v}`); };
  const { y2025: a, y2026: b } = data.approvals.queue, last = data.approvals.quarters.at(-1);
  const down = (x, y) => Math.round(100 * (1 - y / x));
  const denied = (q, approved) => (100 * (q.decided - approved) / q.decided).toFixed(1) + '%';
  has('uscis', [n(last.y2025), n(last.y2026), n(a.pending), n(b.pending), n(a.decided), n(b.decided),
    `${down(last.y2025, last.y2026)}% fewer`, `${down(a.received, b.received)}% fewer`, `${down(a.decided, b.decided)}% fewer`,
    `only ${Math.round(100 * (b.pending / a.pending - 1))}% more`, denied(a, last.y2025), denied(b, last.y2026), 'about 10 months', 'about 28 months']);
  has('pause', ['About 44,000']);
  has('london', ['146 days']);
  has('better', [`${data.greencards.since.days} days`, `${data.greencards.before.days} days`]);
});
test('the planning range is the one on /data/how-long', () => {
  const range = (html) => html.match(/(\d+)(?:–| to )(\d+) months/).slice(1);
  assert.deepEqual(range(section(page, 'plan')), range(read('public/data/how-long.html')));
});
test('every link to this site from the page lands on a page and, if named, a spot on it', () => {
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  for (const [, href] of main.matchAll(/href="(\/[^"]*|#[^"]*)"/g)) {
    const [url, id] = href.split('#');
    const file = url === '' ? 'data/2026-review.html' : url === '/' ? 'index.html' : /\.\w+$/.test(url) ? url : `${url}.html`;
    assert.ok(fs.existsSync(path.join(ROOT, 'public', file)), href);
    if (id) assert.match(read(`public/${file}`), new RegExp(`id="${id}"`), href);
  }
});
test('the timeline says what its colors mean', () => {
  const html = chart('timeline', data);
  for (const who of ['USCIS and State Department', 'London', 'Good news']) assert.match(html, new RegExp(`rd-key__item[^\\n]*?<span>${who}</span>`));
});
test('the images were made from the figures on the page', () => {
  for (const name of [...CHARTS, 'preview'])
    assert.equal(images[name].fingerprint, fingerprint(cardHtml(name, data), css), `${name}: run npm run build:roundup-images`);
});
test('each image names the site in its address, and is the file that was made', () => {
  for (const name of [...CHARTS, 'preview']) {
    const { file, version, width, height, sha256 } = images[name];
    assert.equal(file, `/images/roundup-2026/americanvisaguide-com-2026-${name}-v${version}.png`);
    const png = fs.readFileSync(path.join(ROOT, 'public', file));
    assert.equal(sha(png), sha256);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height]);
    assert.deepEqual([width, height], name === 'preview' ? [1200, 630] : [1080, 1350]);
    const info = png.toString('latin1');
    for (const s of ['American Visa Guide', 'https://www.americanvisaguide.com/data/2026-review', 'CC BY 4.0']) assert.ok(info.includes(s), `${name}: ${s}`);
  }
});
test('each image carries the credit at the top, under the chart and at the bottom', () => {
  for (const name of CHARTS) {
    const card = cardHtml(name, data);
    assert.match(card, /<div class="banner">[\s\S]*2026 roundup[\s\S]*<header>/);
    assert.match(card.match(/<main>[\s\S]*<\/main>/)[0], /americanvisaguide\.com/);
    assert.match(card.match(/<footer>[\s\S]*<\/footer>/)[0], /americanvisaguide\.com[\s\S]*CC BY 4\.0/);
  }
});
test('every image, the link preview too, opens with THE GUIDE banner, drawn as in the site header', () => {
  const art = (html) => [...html.matchAll(/(?: d|points)="([^"]+)"/g)].map((m) => m[1]);
  const mark = read('public/js/nav.js').match(/<span class="wordmark"[\s\S]*?wm-last">Guide<\/span>/)[0];
  assert.equal(art(mark).length, 4);
  for (const name of [...CHARTS, 'preview']) {
    const banner = cardHtml(name, data).match(/<body[^>]*>\s*<div class="banner">[\s\S]*?<\/div>/)[0];
    assert.deepEqual(art(banner), art(mark), name);
    assert.equal(text(banner).replace(/\s+/g, ' ').trim(), 'The American Visa Guide 2026 roundup', name);
    assert.equal((banner.match(/<b><\/b>/g) || []).length, 9, `${name}: a mark for each of the nine stages`);
  }
});
test('each image says where its figures come from and their date', () => {
  for (const name of CHARTS) {
    const card = text(cardHtml(name, data));
    assert.ok(card.includes(data[name].label), name);
    assert.ok(card.includes(longDate(data[name].as_of)), name);
  }
});
test('a published image that is remade gets a new address', () => {
  const old = { version: 1, fingerprint: 'a' };
  assert.equal(nextVersion(old, 'a', true), 1, 'nothing changed');
  assert.equal(nextVersion(old, 'b', true), 2, 'changed after it was published');
  assert.equal(nextVersion(old, 'b', false), 1, 'changed while still a draft');
  assert.equal(nextVersion(undefined, 'a', false), 1);
});
const CREDIT = 'Chart: American Visa Guide, https://www.americanvisaguide.com/data/2026-review (CC BY 4.0)';
test('each chart offers its image and its credit', () => {
  for (const name of CHARTS) {
    const fig = figure(page, name);
    assert.match(fig, new RegExp(`<a[^>]*href="${images[name].file}"[^>]*\\bdownload\\b`), name);
    assert.ok(fig.includes(`data-credit="${CREDIT}"`), name);
  }
});
test('the page states the license to readers and to search engines', () => {
  assert.match(section(page, 'share'), /<a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/" rel="license">/);
  const ld = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const pics = ld['@graph'].filter((x) => x['@type'] === 'ImageObject');
  assert.equal(pics.length, 6);
  for (const p of pics) {
    assert.equal(p.license, 'https://creativecommons.org/licenses/by/4.0/');
    assert.equal(p.creditText, 'American Visa Guide');
    assert.equal(p.creator.name, 'American Visa Guide');
    assert.equal(p.acquireLicensePage, 'https://www.americanvisaguide.com/data/2026-review#share');
  }
  assert.deepEqual(pics.map((p) => p.contentUrl), CHARTS.map((n) => `https://www.americanvisaguide.com${images[n].file}`));
  for (const tag of ['property="og:image"', 'name="twitter:image"'])
    assert.ok(page.includes(`<meta ${tag} content="https://www.americanvisaguide.com${images.preview.file}">`), tag);
});
// Browsers keep an image for a year, so a published file may never change in place.
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
test('no image on the live site was changed without a new address', (t) => {
  let live;
  try { live = publishedRecord(git); } catch (e) {
    if (process.env.CI) throw e;
    return t.skip('no origin/main here to compare with');
  }
  assert.deepEqual(changedInPlace(live, images), []);
});
test('a published image remade at its old address is caught', () => {
  const live = { london: { file: '/a-v1.png', sha256: 'old' } };
  assert.deepEqual(changedInPlace(live, { london: { file: '/a-v1.png', sha256: 'new' } }), ['london']);
  assert.deepEqual(changedInPlace(live, { london: { file: '/a-v2.png', sha256: 'new' } }), []);
  assert.deepEqual(changedInPlace(live, { london: { file: '/a-v1.png', sha256: 'old' } }), []);
});
test('not knowing what is published is an error, not a no', () => {
  assert.throws(() => publishedRecord(() => { throw new Error('no such ref'); }), /no such ref/);
  assert.deepEqual(publishedRecord(() => ''), {}, 'main has no images yet');
});
test('the checks on GitHub can see what is published', () => {
  assert.match(read('.github/workflows/test.yml'), /git fetch [^\n]*origin main:refs\/remotes\/origin\/main/);
});
test('the charts claim no more than their data shows', () => {
  const card = data.timeline.bars.find((b) => /green cards/.test(b.text));
  assert.ok(card.to && card.to <= data.greencards.as_of, 'the green card bar ends with its data');
  assert.match(words('timeline', data).source, /USCIS hasn’t confirmed/);
  assert.match(words('greencards', data).source, /once the card arrives/);
  assert.match(words('greencards', data).title, /reported a green card/);
  assert.match(words('pause', data).source, /3 December 2026[\s\S]*“Refused again” includes/);
  assert.match(words('visas', data).title, /than a year before/);
  assert.doesNotMatch(page, /Every step is dated|If you made it to the US this year/);
});
test('the guide section says how it grew, with dated figures', () => {
  const s = section(page, 'guide-year'); const t = text(s);
  for (const v of ['Google Docs', 'spreadsheet', 'by hand', 'May 2026', 'As of 31 December 2026']) assert.ok(t.includes(v), v);
  const steps = ['added members’ dates myself', 'Google form', 'worked with others', 'In May 2026'].map((v) => t.indexOf(v));
  assert.ok(steps.every((n, i) => n > (i ? steps[i - 1] : 0)), `the steps are in order: ${steps}`);
  assert.match(t, /add formulas\. They estimated when [^.]*\(IL\) drops [^.]*passports/);
  const stat = (n) => Number(s.match(new RegExp(`data-stat="${n}">([\\d,]+)<`))[1].replace(',', ''));
  // From the live tracker (/api/data) on 31 December 2026.
  assert.equal(stat('members'), 303);
  assert.ok(text(read('public/data/methodology.html')).includes(`${stat('moved')} of the `));
  // Both keep growing, so the dated figures may fall behind but never run ahead.
  assert.ok(stat('pages') > 0 && stat('pages') <= (read('public/sitemap.xml').match(/<loc>/g) || []).length);
  assert.ok(stat('corrections') > 0 && stat('corrections') <= (read('public/about/corrections.html').match(/What the site said/g) || []).length);
});
test('the page closes with thanks and a happy New Year', () => {
  const t = text(section(page, 'thanks'));
  assert.match(t, /Thank you/); assert.match(t, /timeline/); assert.match(t, /feedback/); assert.match(t, /Happy New Year/);
  assert.ok(page.indexOf('id="thanks"') > page.indexOf('id="guide-year"'));
  assert.ok(page.indexOf('id="guide-year"') > page.indexOf('id="next"'));
  assert.ok(page.indexOf('id="thanks"') < page.indexOf('id="notes"'));
});
test('the headline is the one Erin chose', () => {
  assert.match(page, /<h1>2026: The year that consular processing for families came to a near halt<\/h1>/);
});
test('the escalation comparison matches the escalations page and claims no time saved', () => {
  const plan = section(page, 'plan'); const t = text(plan);
  const rows = (html) => Object.fromEntries([...html.matchAll(/<tr><t[hd][^>]*>([^<]+)<\/t[hd]><td[^>]*>([^<]+)<\/td><td[^>]*>([^<]+)<\/td><td[^>]*>([^<]+)<\/td><\/tr>/g)].map((m) => [m[1], m.slice(2).join('|')]));
  const source = rows(read('public/data/escalations.html').match(/<table[^>]*id="table-same">[\s\S]*?<\/table>/)[0]);
  assert.equal(Object.keys(source).length, 4);
  assert.deepEqual(rows(plan.match(/<table[\s\S]*?<\/table>/)[0]), source);
  // The fair match is the USCIS part of the range, not filing to interview.
  const uscis = text(read('public/data/how-long.html')).match(/I-130 \(USCIS\) about 13 months (\d+–\d+) months/)[1];
  assert.ok(t.includes(`${uscis} months`), uscis);
  for (const v of ['30 December 2026', 'still waiting', 'doesn’t show that escalating saves time', 'spouse', 'before May 2025', 'rough check']) assert.ok(t.includes(v), v);
  // The link to the detail comes straight after the table, before the cautions.
  const link = plan.indexOf('<a href="/data/escalations">I-130 escalations and outcomes</a>');
  assert.ok(link > plan.indexOf('</table>') && link < plan.indexOf('Only approvals are here'));
});
