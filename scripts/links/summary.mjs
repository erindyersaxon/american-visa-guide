// Turns lychee's JSON report into the summary shown on the workflow run.
//
//   node scripts/links/summary.mjs <report.json> [lychee exit code]
//
// Prints Markdown. Exits 1 only when the check itself did not work; a dead
// link is a lead for a person to open, not a failure.
import { readFile } from 'node:fs/promises';
import { lookup } from 'node:dns/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const DEAD_CODES = new Set([404, 410]);

async function hostExists(host) {
  try {
    await lookup(host);
    return true;
  } catch (e) {
    // Only "no such name" counts. A DNS server that did not answer says nothing.
    return e.code !== 'ENOTFOUND';
  }
}

// eCFR and the Federal Register send automated checks here instead of answering
// 403. It says nothing about the page.
const BLOCK_PAGES = new Set(['unblock.federalregister.gov']);

// A page that has gone often redirects to the site's homepage or an error
// page, which answers 200. Returns why the end point looks wrong, or null.
export function suspectRedirect(from, to) {
  const a = new URL(from);
  const b = new URL(to);
  const isHome = (u) => u.pathname.replace(/\/+$/, '') === '' && !u.search;
  if (isHome(b) && !isHome(a)) return `redirects to a homepage, ${to}`;
  if (/(^|[/_-])(404|error|not-?found|page-?not-?found)([/._-]|$)/i.test(b.pathname)) {
    return `redirects to an error page, ${to}`;
  }
  return null;
}

// Returns { dead, suspect, manual }: lists of { url, reason, pages }, one
// entry a link. "suspect" links look wrong but did not say they were gone.
export async function sortLinks(report, exists = hostExists) {
  const RANK = { dead: 0, suspect: 1, manual: 2 };
  const links = new Map();
  const add = (kind, url, reason, page) => {
    const link = links.get(url) ?? { kind, url, reason, pages: new Set() };
    // A link used twice is asked for once. The repeat says "(cached)" and can
    // lack the reason, so the fuller answer wins.
    const better = RANK[kind] < RANK[link.kind]
      || (RANK[kind] === RANK[link.kind] && /\(cached\)/.test(link.reason));
    if (better) Object.assign(link, { kind, reason });
    link.pages.add(page);
    links.set(url, link);
  };
  const each = (map) => Object.entries(map ?? {}).flatMap(([file, rows]) => rows.map((row) => ({ file, row })));
  const at = (file, span) => (span?.line ? `${file}:${span.line}` : file);

  // How many different pages each site served, to spot the one it refused.
  const served = new Map();
  for (const url of new Set(each(report.success_map).map(({ row }) => row.url))) {
    const { hostname } = new URL(url);
    served.set(hostname, (served.get(hostname) ?? 0) + 1);
  }

  const hosts = new Map();
  const known = (host) => {
    if (!hosts.has(host)) hosts.set(host, exists(host));
    return hosts.get(host);
  };

  for (const { file, row: { url, status, span } } of each(report.error_map)) {
    const page = at(file, span);
    const reason = status.text.replace(/^Rejected status code: /, '');
    const host = /^https?:/.test(url) ? new URL(url).hostname : null;
    if (DEAD_CODES.has(status.code)) {
      add('dead', url, reason, page);
    } else if (status.code === undefined && host && !/\(cached\)/.test(reason) && !(await known(host))) {
      add('dead', url, 'The site name no longer exists (DNS failure)', page);
    } else if (status.code === 403 && served.get(host) >= 5) {
      // USCIS answers 403, not 404, for pages it has taken down.
      add('suspect', url, `403 Forbidden, but ${served.get(host)} other pages on this site worked`, page);
    } else {
      add('manual', url, reason, page);
    }
  }
  for (const { file, row } of each(report.timeout_map)) {
    add('manual', row.url, 'Timed out', at(file, row.span));
  }
  const failed = new Set(links.keys());
  for (const { file, row } of each(report.redirect_map)) {
    const end = row.redirects.at(-1)?.url;
    if (!end || failed.has(row.origin)) continue;
    if (BLOCK_PAGES.has(new URL(end).hostname)) {
      add('manual', row.origin, `The site refused the check (sent it to ${end})`, file);
      continue;
    }
    const why = suspectRedirect(row.origin, end);
    if (why) add('suspect', row.origin, `Works, but ${why}`, file);
  }

  const list = (kind) => [...links.values()]
    .filter((l) => l.kind === kind)
    .map(({ url, reason, pages }) => ({ url, reason, pages: [...pages].sort() }))
    .sort((a, b) => a.url.localeCompare(b.url));
  return { dead: list('dead'), suspect: list('suspect'), manual: list('manual') };
}

const section = (links) => links
  .map(({ url, reason, pages }) => `- <${url}>\n  - ${reason}\n${pages.map((p) => `  - \`${p}\``).join('\n')}`)
  .join('\n');

// The long list, one heading a site, the site with most links first.
function bySite(links) {
  const sites = Map.groupBy(links, ({ url }) => (URL.canParse(url) ? new URL(url).hostname : 'Other'));
  return [...sites].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([site, rows]) => `### ${site} (${rows.length})\n\n${section(rows)}`)
    .join('\n\n');
}

export function toMarkdown(report, { dead, suspect, manual }) {
  const checked = new Set([report.success_map, report.error_map, report.timeout_map]
    .flatMap((map) => Object.values(map ?? {}).flat().map((row) => row.url)));
  const out = [
    '# External link check',
    '',
    `Checked ${checked.size} different addresses. `
      + `**${dead.length} likely dead**, **${suspect.length + manual.length} need a manual look**.`,
    '',
    'These are leads. Open each link in a browser before you change a page.',
    '',
    '## Likely dead',
    '',
    'The site said the page is gone (404 or 410), or the site name no longer exists.',
    '',
    dead.length ? section(dead) : 'None.',
    '',
    '## Needs a manual look',
    '',
    'The site refused the check (403 or 429), was slow or had an error, or sent the link somewhere unexpected.',
    '',
    '### Look at these first',
    '',
    suspect.length ? section(suspect) : 'None.',
    '',
    'Many government sites refuse every automated check, so most of the rest work in a browser. The check cannot see a dead page on those sites.',
    '',
    manual.length ? bySite(manual) : 'None.',
    '',
  ];
  if (report.cached) {
    out.push(`${report.cached} results came from a run in the last three days and were not checked again. Their redirects are not listed.`, '');
  }
  return out.join('\n');
}

// Exit codes: 0 all links worked, 2 some did not. Anything else is a fault in
// the check. So is a report with no links in it.
export function faultIn(report, exitCode) {
  if (![0, 2].includes(exitCode)) return `lychee stopped with exit code ${exitCode}.`;
  if (!report) return 'lychee wrote no report.';
  if (!(report.successful + report.errors + report.timeouts > 0)) return 'lychee checked no links.';
  return null;
}

// The embassy finder on /guide/other-embassies hides itself 60 days after its
// oldest check. This asks for a new check from day 31; before that it is empty.
export function finderReminder(checked, now) {
  // The three dates the finder itself needs. One missing or unreadable hides it.
  const dates = ['list', 'ban', 'notices'].map((k) => checked[k]);
  const oldest = dates.some((d) => Number.isNaN(Date.parse(d))) ? '' : dates.sort()[0];
  const days = Math.floor(now.getTime() / 864e5) - Date.parse(oldest) / 864e5;
  if (days <= 30) return '';
  const date = Number.isNaN(days) ? 'on a date that is missing or unreadable' : `on ${new Date(oldest).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}, ${days} days ago`;
  return `> **The embassy finder needs its monthly check.** It was last checked ${date}, and hides itself after 60 days. Follow \`docs/embassy-finder.md\`.\n`;
}

async function main([file, code = '0']) {
  const { checked } = createRequire(import.meta.url)('../../public/js/embassy-data.js');
  const reminder = finderReminder(checked, new Date());
  if (reminder) console.log(reminder);

  let report = null;
  try {
    report = JSON.parse(await readFile(file, 'utf8'));
  } catch { /* faultIn reports it */ }
  const fault = faultIn(report, code === '' ? NaN : Number(code));
  if (fault) {
    console.log(`# External link check\n\n**The check did not work, so this says nothing about the links.** ${fault}\n`);
    process.exitCode = 1;
    return;
  }
  console.log(toMarkdown(report, await sortLinks(report)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
