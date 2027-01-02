#!/usr/bin/env node
// Records the page checks Erin approved: the dates, page histories, sitemap and
// the list of pages still waiting for a source. Make approved edits to the
// pages first. See "Page checks" in docs/friday-email.md.
//
//   npm run friday:reviewed -- <approved.json>
//
// The file: { matches: [{ href, sha, claims }],
//   changed: [{ href, sha, full, entry, changes: [{ old, new }] }],
//   waiting: [{ href, waiting: [address] }], fees: [name] }
// "sha", "claims" and "full" come from the folder friday:results wrote. Everything is
// checked before any file is written.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localToday, recordChange, touchSitemap } from '../facts/fill.mjs';
import { longDate } from '../facts/values.mjs';
import { even, flat } from './results.mjs';
import { pageText } from './sources.mjs';

const MATCHES = 'source review: Claude compared this page with its sources, and I approved the result. No facts changed.';
const NOTHING = 'source review: Claude read this page and found no claims to compare with a source, and I approved the result. No facts changed.';
const PRINTED = new Set(['/naturalization/checklist', '/naturalization/test', '/naturalization/english-test']);

export function reviewed({ root, today, approved, base }) {
  const read = (f) => readFileSync(join(root, f), 'utf8');
  const fileOf = (href) => {
    const file = [`public${href}.html`, `public${href.replace(/\/$/, '')}/index.html`].find((f) => existsSync(join(root, f)));
    if (!file) throw new Error(`${href}: no such page`);
    return file;
  };
  const { matches = [], changed = [], waiting = [], fees = [] } = approved;
  const once = new Set();
  for (const { href } of [...matches, ...changed, ...waiting.filter((w) => !changed.some((c) => c.href === w.href && !c.full))]) {
    if (once.has(href)) throw new Error(`${href}: listed twice. A page either matches, changes or waits.`);
    once.add(href);
  }
  const write = new Map();
  for (const p of [...matches.map((m) => ({ ...m, entry: m.claims === 0 ? NOTHING : MATCHES, full: true, matches: true })), ...changed]) {
    const file = fileOf(p.href);
    if (createHash('sha256').update(base(file)).digest('hex') !== p.sha) throw new Error(`${p.href}: the page changed since it was checked. Compare it again before its date moves.`);
    if (!p.entry?.trim()) throw new Error(`${p.href}: no page history entry`);
    if (!p.matches && !p.changes?.length) throw new Error(`${p.href}: no changes are listed`);
    let html = read(file);
    const text = pageText(html);
    // Words that carry a link are compared with the address
    const norm = (s) => (/\[https?:/.test(s) ? flat : even);
    for (const c of p.changes ?? []) {
      const as = norm(c.new), was = norm(c.old);
      if (!as(text).includes(as(c.new))) throw new Error(`${p.href}: the new wording is not on the page yet: "${c.new}"`);
      if (!was(c.new).includes(was(c.old)) && was(text).includes(was(c.old))) throw new Error(`${p.href}: the old wording is still on the page, so the new wording is not everywhere: "${c.old}"`);
    }
    html = recordChange(html, p.entry, today, p.href);
    if (p.full) html = html.replace(/(Last reviewed )<time datetime="[^"]*">[^<]*<\/time>/, `$1<time datetime="${today}">${longDate(today)}</time>`);
    write.set(file, html);
  }
  if (write.size) write.set('public/sitemap.xml', touchSitemap(read('public/sitemap.xml'), [...write.keys()], today));

  const checks = JSON.parse(read('data/page-checks.json'));
  for (const p of [...matches, ...changed.filter((c) => c.full)]) delete checks[p.href];
  for (const w of waiting) { fileOf(w.href); checks[w.href] = { tried: today, waiting: w.waiting }; }
  write.set('data/page-checks.json', `${JSON.stringify(checks, null, 2)}\n`);

  if (fees.length) {
    const facts = JSON.parse(read('data/facts.json'));
    for (const name of fees) {
      if (!facts[name]?.checked) throw new Error(`no stored fee is called ${name}`);
      facts[name].checked = today;
    }
    write.set('data/facts.json', `${JSON.stringify(facts, null, 2)}\n`);
  }
  for (const [f, text] of write) writeFileSync(join(root, f), text);
  return [...write.keys()];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('Usage: npm run friday:reviewed -- <approved.json>');
  const root = resolve(fileURLToPath(import.meta.url), '../../..');
  const approved = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const base = (f) => execFileSync('git', ['show', `origin/main:${f}`], { cwd: root, maxBuffer: 2 ** 26 });
  console.log(reviewed({ root, today: localToday(), approved, base }).join('\n'));
  const printed = [...(approved.matches ?? []), ...(approved.changed ?? [])].filter((p) => PRINTED.has(p.href));
  if (printed.length) console.log(`\nThe PDFs of ${printed.map((p) => p.href).join(' and ')} show the same dates. Run scripts/build-naturalization-printables.js now.`);
}
