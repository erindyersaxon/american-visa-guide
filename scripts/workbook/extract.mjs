// Reads the guide's stage pages for the master workbook's Tasks tab: each
// page's Action list, word for word, one row per piece of work. Tasks tagged
// "Domicile" or "Public charge" keep the tag as a prefix ("Domicile: ..."). An <li> with data-workbook="skip" still shows on
// the site but stays out of the workbook: a
// task a later stage repeats (the owning stage keeps the row), or a pointer to
// the next stage that is not a piece of work.
// Design: docs/superpowers/specs/2026-11-16-master-workbook-design.md
import fs from 'node:fs';
import path from 'node:path';

// Stage pages in guide order. The two branches of Stage 1 apply only to some cases.
export const STAGE_PAGES = [
  { file: 'guide/i130.html', url: '/guide/i130' },
  { file: 'guide/delayed-i130.html', url: '/guide/delayed-i130', optional: true },
  { file: 'guide/crba.html', url: '/guide/crba', optional: true },
  { file: 'guide/nvc.html', url: '/guide/nvc' },
  { file: 'guide/waiting.html', url: '/guide/waiting' },
  { file: 'guide/interview-letter.html', url: '/guide/interview-letter' },
  { file: 'guide/medical.html', url: '/guide/medical' },
  { file: 'guide/interview.html', url: '/guide/interview' },
  { file: 'guide/after-interview.html', url: '/guide/after-interview' },
  { file: 'guide/before-you-leave.html', url: '/guide/before-you-leave' },
  { file: 'guide/us-entry.html', url: '/guide/us-entry' },
];

// Every named entity the stage pages and checklist data use; numeric ones are decoded generally.
const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”',
  ndash: '–', mdash: '—', sect: '§', pound: '£', middot: '·', hellip: '…', ntilde: 'ñ', rarr: '→', larr: '←',
};

export function htmlToText(html) {
  const text = html
    .replace(/<span class="sr-only">[\s\S]*?<\/span>/g, '')
    // A footnote marker ("1") only works as a link on the page.
    .replace(/<sup class="fn">[\s\S]*?<\/sup>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, name) => {
      if (!(name in ENTITIES)) throw new Error(`Unknown HTML entity ${m}`);
      return ENTITIES[name];
    });
  return text.replace(/\s+/g, ' ').trim();
}

// A closing pointer sentence ("Why.", "See Stage 3.", "The steps are in Stage 4.")
// only makes sense as a link; the workbook row links to its stage instead.
// A closing link that is itself the instruction ("Build it now.", "Check your
// date.") is kept as text, or the row loses what to do.
const POINTER = /([.!?])\s+(?:(?:See|The steps are (?:in|under))\s+<a\b[^>]*>[\s\S]*?<\/a>|<a\b[^>]*>\s*Why\s*<\/a>)\s*\.\s*$/;

const ROLE = /^\s*<span class="role role--(petitioner|beneficiary|either)">[\s\S]*?<\/span><\/span>\s*/;
// A topic tag ("Domicile", "Public charge") follows the role tag (since
// 11 December 2026; before that it came first, which is still read).
const TOPIC = /^\s*<span class="topic">([\s\S]*?)<span class="sr-only">,<\/span><\/span>\s*/;

function itemsOf(listHtml, url) {
  const items = [...listHtml.matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li>/g)];
  return items.map(([, attrs, raw]) => {
    let rest = raw;
    let topicTag = rest.match(TOPIC);
    if (topicTag) rest = rest.slice(topicTag[0].length);
    const role = rest.match(ROLE);
    if (!role) throw new Error(`${url}: item without a role tag: ${htmlToText(rest).slice(0, 60)}`);
    rest = rest.slice(role[0].length);
    if (!topicTag) {
      topicTag = rest.match(TOPIC);
      if (topicTag) rest = rest.slice(topicTag[0].length);
    }
    const who = role[1][0].toUpperCase() + role[1].slice(1);
    // An expandable line reads as "Summary: detail" in the workbook.
    const body = rest.replace(/<\/summary>/g, ': </summary>');
    return {
      who,
      text: (topicTag ? `${htmlToText(topicTag[1])}: ` : '') + htmlToText(body.replace(POINTER, '$1')),
      skip: /\bdata-workbook="skip"/.test(attrs),
    };
  });
}

// Since 11 December 2026 a stage's Action list is split into one <ol> per role
// (Petitioner, Beneficiary, Either). Read every <ol> in the section, in page order.
function actionsIn(html, id, url) {
  const at = html.indexOf(`id="${id}"`);
  if (at < 0) throw new Error(`${url}: no #${id}`);
  const end = html.indexOf('</section>', at);
  const lists = [...html.slice(at, end < 0 ? undefined : end).matchAll(/<ol\b[^>]*>([\s\S]*?)<\/ol>/g)];
  if (!lists.length) throw new Error(`${url}: no list in the #${id} section`);
  const items = lists.flatMap(l => itemsOf(l[1], url));
  if (!items.length) throw new Error(`${url}: empty list after #${id}`);
  return items;
}

export function extractStage(source, url) {
  // Commented-out markup is invisible on the site, so it stays out of the workbook.
  const html = source.replace(/<!--[\s\S]*?-->/g, '');
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
  if (!h1) throw new Error(`${url}: no <h1>`);
  return {
    title: htmlToText(h1[1]),
    url,
    actions: actionsIn(html, 'action-list-title', url),
  };
}

export function loadStages(publicDir) {
  return STAGE_PAGES.map(p => ({
    ...extractStage(fs.readFileSync(path.join(publicDir, p.file), 'utf8'), p.url),
    optional: !!p.optional,
  }));
}
