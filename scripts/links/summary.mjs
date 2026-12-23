// Turns lychee's JSON report into the summary shown on the workflow run.
//
//   node scripts/links/summary.mjs <report.json> [lychee exit code]
//
// Prints Markdown. Exits 1 only when the check itself did not work; a dead
// link is a lead for a person to open, not a failure.
import { readFile } from 'node:fs/promises';
import { lookup } from 'node:dns/promises';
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

// Returns { dead, manual }: lists of { url, reason, pages }, one entry a link.
export async function sortLinks(report, exists = hostExists) {
  const links = new Map();
  const add = (kind, url, reason, page) => {
    const key = `${kind} ${url}`;
    if (!links.has(key)) links.set(key, { kind, url, reason, pages: new Set() });
    links.get(key).pages.add(page);
  };
  const each = (map) => Object.entries(map ?? {}).flatMap(([file, rows]) => rows.map((row) => ({ file, row })));

  const hosts = new Map();
  const known = (host) => {
    if (!hosts.has(host)) hosts.set(host, exists(host));
    return hosts.get(host);
  };

  for (const { file, row } of each(report.error_map)) {
    const { url, status, span } = row;
    const page = span?.line ? `${file}:${span.line}` : file;
    if (status.code === undefined && /^https?:/.test(url) && !(await known(new URL(url).hostname))) {
      add('dead', url, 'The site name no longer exists (DNS failure)', page);
      continue;
    }
    add(DEAD_CODES.has(status.code) ? 'dead' : 'manual', url, status.text, page);
  }
  for (const { file, row } of each(report.timeout_map)) {
    add('manual', row.url, 'Timed out', row.span?.line ? `${file}:${row.span.line}` : file);
  }
  const failed = new Set([...links.values()].map((l) => l.url));
  for (const { file, row } of each(report.redirect_map)) {
    const end = row.redirects.at(-1)?.url;
    const why = end && !failed.has(row.origin) && suspectRedirect(row.origin, end);
    if (why) add('manual', row.origin, `Works, but ${why}`, file);
  }

  const list = (kind) => [...links.values()]
    .filter((l) => l.kind === kind)
    .map(({ url, reason, pages }) => ({ url, reason, pages: [...pages].sort() }))
    .sort((a, b) => a.url.localeCompare(b.url));
  return { dead: list('dead'), manual: list('manual') };
}

const section = (links) => links
  .map(({ url, reason, pages }) => `- <${url}>\n  - ${reason}\n${pages.map((p) => `  - \`${p}\``).join('\n')}`)
  .join('\n');

export function toMarkdown(report, { dead, manual }) {
  const checked = new Set([report.success_map, report.error_map, report.timeout_map]
    .flatMap((map) => Object.values(map ?? {}).flat().map((row) => row.url)));
  const out = [
    '# External link check',
    '',
    `Checked ${checked.size} different addresses. `
      + `**${dead.length} likely dead**, **${manual.length} need a manual look**.`,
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
    'The site refused the check (403 or 429), was slow or had an error, or sent the link somewhere unexpected. Many government sites refuse automated checks, so most of these work in a browser.',
    '',
    manual.length ? section(manual) : 'None.',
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

async function main([file, code = '0']) {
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
