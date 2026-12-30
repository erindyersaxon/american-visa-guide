// Writes the figures in data/facts.json into the pages. A figure is marked
// where it stands in a sentence:
//   <span data-fact="fee.nvc.visa">$325</span>
// and a sentence only Erin can reword is marked data-fact-review instead.
// See docs/shared-facts.md.
//
//   npm run facts             fill every page, and record what changed
//   npm run facts -- --check  say what would change, and write nothing
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { feeValues } from './values.mjs';

const MARK = /<(span|time)\b[^>]*\sdata-fact=\\?"([^"\\]+)\\?"[^>]*>([^<]*)<\/\1>/g;
const REVIEW = /<(\w+)\b[^>]*\sdata-fact-review=\\?"([^"\\]+)\\?"[^>]*>([\s\S]*?)<\/\1>/g;
const plain = (s) => s.replace(/&pound;/g, '£');

export function fillMarks(source, values, where) {
  const lookUp = (name) => {
    if (!values.has(name)) throw new Error(`${where}: no stored figure is called ${name}`);
    return values.get(name);
  };
  const changes = new Map();
  let filled = 0;
  const out = source.replace(MARK, (all, tag, name, old) => {
    filled += 1;
    const { text, label } = lookUp(name);
    if (plain(old) === text) return all;
    if (!changes.has(name)) changes.set(name, { name, label, from: plain(old), to: text });
    return all.slice(0, all.lastIndexOf(old + '</')) + text + `</${tag}>`;
  });
  const review = [...source.matchAll(REVIEW)].map(([, , names, text]) => ({ names: names.split(/\s+/), text: text.split(/<[^>]*>/).join('') }));
  review.forEach((r) => r.names.forEach(lookUp));
  // Any mark not read by now would be skipped without a word.
  const marks = [...source.matchAll(/<\w+\b[^>]*\sdata-fact(?:-review)?\s*=[^>]*>/g)].map((m) => m[0]);
  if (marks.length !== filled + review.length) {
    throw new Error(`${where}: a mark cannot be read. Use double quotes, and put data-fact on a span or time that holds only the figure. The marks on this page: ${[...new Set(marks)].join(' ')}`);
  }
  return { source: out, changes: [...changes.values()], review };
}

const longDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Moves the page's dates to today and adds an entry to its history. The
// "Last reviewed" date stays: a new figure is not a review of the page.
export function recordChange(html, sentence, today, where) {
  const date = longDate(today);
  const updated = /(Last updated )<time datetime="[^"]*">[^<]*<\/time>/;
  const history = /(<details class="page-history[^>]*>\s*<summary>[\s\S]*?<\/summary>)(\s*)(<p[^>]*>)([^<]*)/;
  if (!history.test(html)) throw new Error(`${where}: no page history to add the change to`);
  if (!updated.test(html)) throw new Error(`${where}: no "Last updated" date`);
  return html
    .replace(updated, `$1<time datetime="${today}">${date}</time>`)
    .replace(/("dateModified": ?")[^"]*/g, `$1${today}`)
    // The address and date printed at the foot of a one-page summary
    .replace(/(americanvisaguide\.com\/[\w/-]+ &middot; )\d{1,2} \w+ \d{4}/, `$1${date}`)
    .replace(history, (all, head, gap, p, first) =>
      `${head}${gap}${p}${first.slice(0, 60).includes(date) ? 'Later on ' : ''}${date}, ${sentence}</p>${gap}${p}${first}`);
}

export function feeSentence(changes) {
  const parts = changes.map((c) => `the ${c.label} is now ${c.to} (was ${c.from})`);
  return `update: ${[parts.slice(0, -1).join(', '), parts.at(-1)].filter(Boolean).join(' and ')}.`;
}

// News and corrections say what was true on their day.
const SKIP = /^public\/(news\/|news\.html$|about\/corrections\.html$|js\/news\.js$|pagefind\/|downloads\/)/;

export function sourceFiles(root) {
  const all = readdirSync(join(root, 'public'), { recursive: true }).map((f) => `public/${f.replaceAll('\\', '/')}`);
  return all.filter((f) => !SKIP.test(f) && (f.endsWith('.html') || /^public\/js\/[^/]+\.js$/.test(f))).sort();
}

// Lists and contents boxes repeat words from elsewhere, so the scripts that
// write them run again.
const BUILDERS = {
  lists: ['scripts/fill-lists.mjs', 'scripts/fill-checklists.mjs'],
  contents: ['scripts/fill-contents.mjs'],
  printables: ['scripts/build-naturalization-printables.js'],
};
const PDFS = ['checklist', 'civics-flashcards', 'english-flashcards'].map((n) => `public/downloads/naturalization-${n}.pdf`);
const rebuildWith = (root, what) => BUILDERS[what].forEach((script) => execFileSync(process.execPath, [join(root, script)], { cwd: root, stdio: 'inherit' }));

export async function run({ root, today, values, check = false, rebuild = rebuildWith }) {
  const files = sourceFiles(root);
  const read = (f) => readFileSync(join(root, f), 'utf8');
  const before = new Map(files.map((f) => [f, read(f)]));

  // Work everything out before writing anything, so a bad mark changes nothing.
  const filled = new Map(files.map((f) => [f, fillMarks(before.get(f), values, f)]));
  const after = new Map(files.map((f) => [f, filled.get(f).source]));
  const lists = files.filter((f) => f.endsWith('.js') && filled.get(f).changes.length);
  const recorded = new Set();
  const record = (f, changes) => {
    const unique = [...new Map(changes.map((c) => [c.name, c])).values()];
    after.set(f, recordChange(after.get(f), feeSentence(unique), today, f));
    recorded.add(f);
  };
  for (const f of files.filter((name) => name.endsWith('.html'))) {
    const changes = [...filled.get(f).changes];
    for (const list of lists) {
      const loads = new RegExp(`(${list.slice('public'.length).replaceAll('.', '\\.')}\\?v=)[^"]*`, 'g');
      if (!loads.test(after.get(f))) continue;
      after.set(f, after.get(f).replace(loads, `$1${today.replaceAll('-', '')}facts`));
      changes.push(...filled.get(list).changes);
    }
    if (changes.length) record(f, changes);
  }
  const names = new Set([...filled.values()].flatMap((r) => r.changes.map((c) => c.name)));
  const review = files.flatMap((f) => filled.get(f).review
    .filter((r) => r.names.some((n) => names.has(n))).map((r) => ({ page: f, text: r.text })));
  const changed = () => files.filter((f) => after.get(f) !== before.get(f));
  if (check || !names.size) return { changed: changed(), review };

  const sitemap = 'public/sitemap.xml';
  const kept = [sitemap, ...PDFS].filter((f) => existsSync(join(root, f))).map((f) => [f, readFileSync(join(root, f))]);
  const write = (f) => writeFileSync(join(root, f), after.get(f));
  try {
    changed().forEach(write);
    if (lists.length) {
      rebuild(root, 'lists');
      const all = lists.flatMap((list) => filled.get(list).changes);
      for (const f of files.filter((name) => name.endsWith('.html'))) {
        const now = read(f);
        if (now === after.get(f)) continue;
        after.set(f, now);
        if (!recorded.has(f)) record(f, all);
        write(f);
      }
    }
    if (kept[0]?.[0] === sitemap) {
      let xml = kept[0][1].toString();
      for (const f of recorded) {
        const url = f.replace(/^public/, '').replace(/(index)?\.html$/, '');
        xml = xml.replace(new RegExp(`(<loc>https://www\\.americanvisaguide\\.com${url}</loc>\\s*<lastmod>)[^<]*`), `$1${today}`);
      }
      writeFileSync(join(root, sitemap), xml);
    }
    const heading = (f) => [...after.get(f).matchAll(/<h[23]\b[^>]*>[\s\S]*?<\/h[23]>/g)]
      .some(([h]) => filled.get(f).changes.some((c) => h.includes(`data-fact="${c.name}"`)));
    if (files.some(heading)) rebuild(root, 'contents');
    // The printed checklist shows the N-400 fees and its page's dates.
    if (lists.includes('public/js/n400-checklist.js')) rebuild(root, 'printables');
  } catch (err) {
    // Put every file back. A half-finished run would look finished next time.
    for (const f of files) if (read(f) !== before.get(f)) writeFileSync(join(root, f), before.get(f));
    for (const [f, data] of kept) writeFileSync(join(root, f), data);
    throw new Error(`Nothing was changed, because a step failed. Fix it and run npm run facts again.\n${err.message}`);
  }
  return { changed: changed(), review };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const check = process.argv.includes('--check');
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  const values = feeValues(JSON.parse(readFileSync(join(root, 'data/facts.json'), 'utf8')));
  const { changed, review } = await run({ root, today, values, check }).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
  if (!changed.length) console.log('Every page already matches the stored figures.');
  else console.log(`${check ? 'Would change' : 'Changed'}:\n${changed.map((f) => `  ${f}`).join('\n')}`);
  if (review.length) console.log(`\nRead these yourself. They depend on a figure that changed:\n${review.map((r) => `  ${r.page}: ${r.text}`).join('\n')}`);
  if (changed.includes('public/js/n400-checklist.js')) console.log('\nThe Google Docs copy of the naturalization checklist is separate. Replace it by hand.');
}
