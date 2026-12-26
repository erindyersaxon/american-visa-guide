// Compares a newly saved PDF of the State Department's embassy list with the
// last one compared. Needs a Mac. The routine is in docs/embassy-finder.md.
//
//   npm run finder:compare -- <list.pdf>                       prints what changed
//   npm run finder:compare -- <list.pdf> --accept 2027-01-26   also saves it as the last list
//
// It never edits public/js/embassy-data.js. A person does that, from what it prints.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const LAST = path.join(import.meta.dirname, '../../data/embassy-list.json');
const READER = path.join(import.meta.dirname, 'read-list.js');

export const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// One row for each country: "Angola - Luanda (LUA)". A second embassy follows a
// comma, and stays in its country's row: "Iran - See Turkey - Ankara (ANK),
// Armenia - Yerevan (YRV)". On its own it would look like Armenia's row.
export function entries(cols) {
  const rows = [];
  for (const [, text, code] of cols.join('\n').matchAll(/([\s\S]*?)\(([A-Z]{3})\)/g)) {
    const entry = `${plain(text).replace(/^.*\bembassy or consulate [a-z] /, '')} ${code}`;
    if (rows.length && /^\s*(?:[,;&]|(?:and|or)\b)/.test(text)) rows.push(`${rows.pop()} ${entry}`);
    else rows.push(entry);
  }
  return rows.sort();
}

export function pages(links) {
  return [...new Set(links.map((url) => url.match(/\/Supplements_by_Post\/([^/?#]+)/)?.[1]).filter(Boolean))].sort();
}

export function compare(last, next) {
  // Counts repeats: a row there twice, then once, is one row gone.
  const missing = (from, to) => {
    const left = [...to];
    return from.filter((x) => (left.includes(x) ? (left.splice(left.indexOf(x), 1), false) : true));
  };
  return {
    added: missing(next.entries, last.entries),
    removed: missing(last.entries, next.entries),
    pagesAdded: missing(next.pages, last.pages),
    pagesRemoved: missing(last.pages, next.pages),
  };
}

// A half-loaded page would look like many countries leaving the list.
export function assertWhole(last, next) {
  for (const key of ['entries', 'pages']) {
    if (next[key].length < last[key].length * 0.9) {
      throw new Error(`Only ${next[key].length} ${key} found, against ${last[key].length} last time. Save the whole page as a PDF again.`);
    }
  }
}

// 2027-02-31 parses as 3 March, so the date has to come back unchanged.
export function isPastDate(date, now) {
  const time = /^\d{4}-\d\d-\d\d$/.test(date) ? Date.parse(date) : NaN;
  return time <= now.getTime() && new Date(time).toISOString().startsWith(date);
}

function main([file, flag, date]) {
  if (!file || (flag && (flag !== '--accept' || !isPastDate(date, new Date())))) {
    throw new Error('Usage: npm run finder:compare -- <list.pdf> [--accept YYYY-MM-DD], a date up to today');
  }
  const { cols, links } = JSON.parse(execFileSync('osascript', ['-l', 'JavaScript', READER, path.resolve(file)], { encoding: 'utf8', maxBuffer: 1 << 26 }));
  const last = JSON.parse(fs.readFileSync(LAST, 'utf8'));
  const next = { entries: entries(cols), pages: pages(links) };
  assertWhole(last, next);

  console.log(`${next.entries.length} entries and ${next.pages.length} instruction pages. Last list compared: ${last.compared}.`);
  const changes = compare(last, next);
  for (const [key, title] of [['added', 'New or changed entries'], ['removed', 'Entries that went'], ['pagesAdded', 'New instruction pages'], ['pagesRemoved', 'Instruction pages that went']]) {
    if (changes[key].length) console.log(`\n${title}:\n${changes[key].map((x) => `  ${x}`).join('\n')}`);
  }
  if (!Object.values(changes).some((c) => c.length)) console.log('No changes.');

  if (flag) {
    fs.writeFileSync(LAST, `${JSON.stringify({ compared: date, ...next }, null, 2)}\n`);
    console.log(`\nSaved as the last list, ${date}.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
