// Chooses the pages to check against their sources this week: the ones with the
// oldest "Last reviewed" dates. See "Page checks" in docs/friday-email.md.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const REVIEW_EVERY = 60; // days, from docs/style-guide.md
const WAIT = 28; // days before a page with a blocked source is tried again
// One has its own monthly review. The other is rebuilt at every deploy.
const OWN_REVIEW = new Set(['/guide/how-long', '/about/up-to-date']);

export const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

// The name Erin saves a blocked source under. The last six characters keep two
// addresses that end the same way apart.
export function saveName(url) {
  const u = new URL(url);
  const last = u.pathname.split('/').filter(Boolean).at(-1)?.replace(/\.\w+$/, '') ?? 'home';
  const words = `${u.hostname.replace(/^www\./, '').split('.')[0]}-${last}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 55);
  return `${words}-${createHash('sha256').update(url).digest('hex').slice(0, 6)}.pdf`;
}

// The copies recent enough to use, by the day each file was saved
export function savedCopies(dir, today) {
  if (!dir || !existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.pdf')
    && statSync(join(dir, f)).mtime.toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) >= addDays(today, -REVIEW_EVERY));
}

// 15, or 20 when 15 a week would leave a page past its date before its turn
export function weeklyCount(dates, today) {
  const late = [...dates].sort().some((d, i) => {
    const week = Math.floor(i / 15);
    return week > 0 && addDays(d, REVIEW_EVERY) < addDays(today, 7 * week);
  });
  return late ? 20 : 15;
}

export function pickPages({ pages, tried, saved, today }) {
  const ready = pages.filter((p) => {
    if (OWN_REVIEW.has(p.href)) return false;
    const last = tried[p.href];
    return !last || addDays(last.tried, WAIT) <= today || (last.waiting.length > 0 && last.waiting.every((url) => saved.includes(saveName(url))));
  }).sort((a, b) => a.date.localeCompare(b.date) || a.href.localeCompare(b.href));
  return ready.slice(0, weeklyCount(ready.map((p) => p.date), today));
}
