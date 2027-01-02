#!/usr/bin/env node
/*
   Review the news queue and publish approved items to public/js/news.js.

     npm run news:review                                list pending items
     npm run news:review -- approve <id> [--note "..."] [--title "..."]
     npm run news:review -- reject <id> [<id> ...]
     npm run news:review -- reject --all                reject everything pending
     npm run news:review -- add --type community --source "..." \
         --title "..." --url "https://..." --date YYYY-MM-DD [--note "..."]
     npm run news:review -- apply <decisions.json>      publish one set of decisions

   "apply" is for the Friday session (docs/friday-email.md). It checks every
   decision before it changes a file, then also bumps ?v= on news.js and adds
   an entry to the history of /news. The file:
     { approve: [{ id, title, note }], reject: [id],
       items: [the queue entries kept with the email, for any not in the queue yet],
       roundup: { period: { from, to }, title, note, points, sources, sourceName } }

   Approving or adding rewrites the ITEMS block in news.js, the lists in
   news.html, index.html and the month's page in public/news/, the feed in news.xml
   and the sitemap. Commit and push them all to publish (push = deploy).
*/
import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localToday, recordChange, touchSitemap } from '../facts/fill.mjs';
import { longDate } from '../facts/values.mjs';
import { writePages } from './fill.mjs';
import { personalDetail } from './personal.mjs';
import { roundupId } from './roundup-id.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const QUEUE_PATH = join(ROOT, 'data', 'news-queue.json');
const NEWS_PATH = join(ROOT, 'public', 'js', 'news.js');
const BLOCK = /(\/\/ BEGIN NEWS ITEMS\n\s*const ITEMS = )([\s\S]*?)(;\n\s*\/\/ END NEWS ITEMS)/;
const PAGES_WITH_VERSION = ['news.html', 'index.html'].map((f) => join(ROOT, 'public', f));
const TYPES = ['official', 'press', 'community', 'guide'];

function parseArgs(argv) {
  const pos = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const next = argv[i + 1];
      opts[key] = next === undefined || next.startsWith('--') ? true : (i++, next);
    } else {
      pos.push(argv[i]);
    }
  }
  return { cmd: pos[0] || 'list', ids: pos.slice(1), opts };
}

// The time a story goes on the site, which dates it in the feed.
const stamp = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');

const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

async function loadQueue() {
  try {
    return JSON.parse(await readFile(QUEUE_PATH, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return { items: [] };
    throw e;
  }
}

const saveQueue = (q) => writeFile(QUEUE_PATH, JSON.stringify(q, null, 2) + '\n');

async function loadNews() {
  const src = await readFile(NEWS_PATH, 'utf8');
  const m = src.match(BLOCK);
  if (!m) fail('Could not find the BEGIN/END NEWS ITEMS block in public/js/news.js.');
  let items;
  try {
    items = JSON.parse(m[2]);
  } catch (e) {
    fail(`The ITEMS block in news.js is not valid JSON (${e.message}). Fix the hand edit and retry.`);
  }
  return { src, items };
}

async function saveNews({ src }, items) {
  items.sort((a, b) => b.date.localeCompare(a.date));
  const json = JSON.stringify(items, null, 2).replace(/\n/g, '\n  ');
  await writeFile(NEWS_PATH, src.replace(BLOCK, (_, a, __, c) => a + json + c));
  writePages(); // every page that lists news, the feed and the sitemap
}

function list(queue) {
  const pending = queue.items.filter((i) => i.status === 'pending');
  if (!pending.length) return console.log('Nothing pending review.');
  for (const i of pending) {
    console.log(`[${i.id}] ${i.date}  ${i.type.toUpperCase()}  ${i.sourceName}`);
    console.log(`    ${i.title}`);
    console.log(`    ${i.url}`);
    if (i.summary) console.log(`    ${i.summary.slice(0, 200)}`);
    if (i.note) console.log(`    proposed note: ${i.note}`);
    for (const pt of i.points ?? []) console.log(`    • ${pt.label}: ${pt.text}`);
    if (i.sources?.length) console.log(`    sources: ${i.sources.length} thread(s)`);
    console.log(`    matched: ${i.matched.join(', ')} (score ${i.score})\n`);
  }
  console.log(`${pending.length} pending.`);
}

// Every reason a set of decisions can't be published as it stands.
function problems({ approve, reject, roundup }, find, published) {
  const out = [];
  const text = (v) => typeof v === 'string' && v.trim() !== '';
  const ids = [...approve.map((a) => a.id), ...reject];
  if (!ids.length && !roundup) out.push('There is nothing to approve or reject.');
  if (new Set(ids).size < ids.length) out.push('An item is listed twice.');
  for (const id of ids) {
    const q = find(id);
    if (q?.status !== 'pending') out.push(`${id} is not pending in the queue.`);
    else if (![q.title, q.sourceName].every(text) || !TYPES.includes(q.type) || !/^\d{4}-\d{2}-\d{2}$/.test(q.date) || !/^https:\/\//.test(q.url)) out.push(`The queue entry for ${id} is incomplete.`);
  }
  for (const a of approve) {
    if (!text(a.title) || !text(a.note)) out.push(`${a.id} needs a title and a note.`);
    if (published.some((n) => n.id === a.id)) out.push(`${a.id} is already on the news page.`);
  }

  if (roundup) {
    const { period, title, note, sourceName, points = [], sources = [] } = roundup;
    const day = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
    const lastTo = published.filter((n) => n.period).map((n) => n.period.to).sort().at(-1) ?? '';
    if (!day(period?.from) || !day(period?.to) || period.from >= period.to) out.push('The roundup needs a from and a to date.');
    else if (period.from < lastTo) out.push(`A published roundup already covers up to ${lastTo}.`);
    if (!text(title) || !text(sourceName)) out.push('The roundup needs a title and a source name.');
    if (!/member reports/i.test(note ?? '')) out.push('The roundup\'s note must say these are member reports.');
    if (!points.length || !points.every((p) => text(p.label) && text(p.text))) out.push('The roundup needs points, each with a label and text.');
    if (points.some((p) => /DRAFT:/.test(p.text))) out.push('The roundup still has DRAFT points.');
    if (!sources.length || sources.length > 6) out.push('The roundup needs 1 to 6 source threads.');
    if (!sources.every((s) => text(s.label) && /^https:\/\/www\.reddit\.com\/r\//.test(s.url))) out.push('Every source must be a Reddit thread with a label.');
  }

  const person = personalDetail(JSON.stringify({ approve, roundup }));
  if (person) out.push(`A username or private email address is in the text: ${person}`);
  return out;
}

// 20270115, then 20270115b, 20270115c: always newer than any page has used.
function nextVersion(pages) {
  const today = localToday().replaceAll('-', '');
  const newest = pages.map((html) => html.match(/news\.js\?v=([0-9a-z]+)/)[1]).sort().at(-1);
  if (newest < today) return today;
  const [, day, letter] = newest.match(/^(\d+)([a-y]?)$/);
  return day + (letter ? String.fromCharCode(letter.charCodeAt(0) + 1) : 'b');
}

// Adds the items to every page that shows news, and records it on /news.
async function publish(news, items, roundup) {
  const paths = [NEWS_PATH, join(ROOT, 'public', 'sitemap.xml'), ...PAGES_WITH_VERSION];
  const before = await Promise.all(paths.map((p) => readFile(p, 'utf8')));
  const [, sitemap, newsPage, home] = before;
  const today = localToday();
  const version = nextVersion([newsPage, home]);
  const bump = (html) => html.replace(/news\.js\?v=[0-9a-z]+/g, `news.js?v=${version}`);
  const n = items.length - (roundup ? 1 : 0);
  const added = [
    ...(n ? [`${n} news item${n === 1 ? '' : 's'}`] : []),
    ...(roundup ? [`the London roundup for ${longDate(roundup.period.from)} to ${longDate(roundup.period.to)}`] : []),
  ].join(' and ');
  try {
    // These go first, because the month pages copy their version from news.html.
    await writeFile(paths[1], touchSitemap(sitemap, ['public/news.html'], today));
    await writeFile(paths[2], recordChange(bump(newsPage), `update: added ${added}.`, today, 'public/news.html'));
    await writeFile(paths[3], bump(home));
    await saveNews(news, [...news.items, ...items]);
  } catch (e) {
    await Promise.all(paths.map((p, i) => writeFile(p, before[i])));
    throw e;
  }
}

async function apply(file, queue) {
  const { approve = [], reject = [], items: kept = [], roundup } = JSON.parse(await readFile(file, 'utf8'));
  // Collected items that nobody has decided must not be committed with these.
  if (spawnSync('git', ['status', '--porcelain', '--', 'data/news-queue.json'], { cwd: ROOT, encoding: 'utf8' }).stdout) {
    fail('Nothing was changed.\n- The queue has changes that are not committed. Run: git restore data/news-queue.json');
  }
  // The daily job may not have committed an item the Friday session found.
  const find = (id) => queue.items.find((i) => i.id === id) ?? kept.find((i) => i.id === id);
  const news = await loadNews();
  const wrong = problems({ approve, reject, roundup }, find, news.items);
  if (wrong.length) fail(`Nothing was changed.\n- ${wrong.join('\n- ')}`);

  const items = approve.map(({ id, title, note }) => {
    const q = find(id);
    return { id, date: q.date, added: stamp(), type: q.type, source: q.sourceName, title, url: q.url, note };
  });
  const decidedAt = new Date().toISOString();
  const decide = (id, status) => {
    const q = find(id);
    if (!queue.items.includes(q)) queue.items.push(q);
    Object.assign(q, { status, decidedAt });
  };
  approve.forEach(({ id }) => decide(id, 'approved'));
  reject.forEach((id) => decide(id, 'rejected'));
  if (roundup) {
    const { period, title, note, points, sources, sourceName } = roundup;
    const id = roundupId(period.from, period.to);
    const shared = { id, date: period.to, type: 'community', title, period };
    items.push({ ...shared, added: stamp(), source: sourceName, url: '', note, points, sources });
    queue.items.push({ ...shared, status: 'approved', source: 'reddit-london-week', sourceName, foundAt: decidedAt, decidedAt });
  }

  if (items.length) await publish(news, items, roundup);
  await saveQueue(queue);
  console.log(`Approved ${items.length}, rejected ${reject.length}. Read the diff, then commit public/ and data/news-queue.json.`);
}

async function main() {
  const { cmd, ids, opts } = parseArgs(process.argv.slice(2));
  const queue = await loadQueue();

  if (cmd === 'list') return list(queue);

  if (cmd === 'reject') {
    const targets = opts.all
      ? queue.items.filter((i) => i.status === 'pending')
      : ids.map((id) => queue.items.find((i) => i.id === id) || fail(`No queue item ${id}.`));
    targets.forEach((i) => { i.status = 'rejected'; i.decidedAt = new Date().toISOString(); });
    await saveQueue(queue);
    return console.log(`Rejected ${targets.length} item(s).`);
  }

  if (cmd === 'approve') {
    if (ids.length !== 1) fail('Approve one item at a time: approve <id> --note "..."');
    const q = queue.items.find((i) => i.id === ids[0]) || fail(`No queue item ${ids[0]}.`);
    const news = await loadNews();
    if (news.items.some((n) => n.id === q.id)) fail(`${q.id} is already on the news page.`);
    const item = {
      id: q.id,
      date: q.date,
      added: stamp(),
      type: q.type,
      source: q.sourceName,
      title: typeof opts.title === 'string' ? opts.title : q.title,
      url: q.url,
    };
    if (typeof opts.note === 'string') item.note = opts.note;
    else if (q.note) item.note = q.note; // proposed by a digest; --note overrides
    // Weekly roundups carry a period, topic points and source threads.
    if (q.period) item.period = q.period;
    if (q.points?.length) item.points = q.points;
    if (q.sources?.length) item.sources = q.sources;
    if (item.points?.some((pt) => /^DRAFT:/.test(pt.text))) fail(`${q.id} still has DRAFT points; rewrite them in data/news-queue.json first.`);
    await saveNews(news, [...news.items, item]);
    q.status = 'approved';
    q.decidedAt = new Date().toISOString();
    await saveQueue(queue);
    return console.log(`Approved ${q.id}. Bump ?v= on news.js in news.html and index.html, run npm run build:news, then commit public/ and push to publish.`);
  }

  if (cmd === 'apply') {
    if (ids.length !== 1) fail('Give one decisions file: apply <decisions.json>');
    return apply(ids[0], queue);
  }

  if (cmd === 'add') {
    const { type, source, title, url, date, note } = opts;
    if (!TYPES.includes(type)) fail(`--type must be one of: ${TYPES.join(', ')}`);
    if (typeof source !== 'string' || typeof title !== 'string') fail('--source and --title are required.');
    if (typeof url !== 'string' || !/^https?:\/\//.test(url)) fail('--url must start with http:// or https://');
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('--date must be YYYY-MM-DD');
    const news = await loadNews();
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/-$/, '');
    const item = { id: `${type}-${date}-${slug}`, date, added: stamp(), type, source, title, url };
    if (typeof note === 'string') item.note = note;
    await saveNews(news, [...news.items, item]);
    return console.log(`Added ${item.id}. Bump ?v= on news.js in news.html and index.html, run npm run build:news, then commit public/ and push to publish.`);
  }

  fail(`Unknown command "${cmd}". Use list, approve, reject, add or apply.`);
}

main().catch((e) => fail(e.stack || String(e)));
