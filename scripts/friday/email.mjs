#!/usr/bin/env node
// Lays out the Friday email from the drafted items, and refuses anything that
// should not be sent. See docs/friday-email.md.
//
//   npm run friday:email -- <input.json> --out <folder>   writes subject.txt and body.txt
//
// If it refuses, fix the input file, not this script.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { longDate } from '../facts/values.mjs';
import { personalDetail } from '../news/personal.mjs';

const IN_FULL = 5; // the rest are listed by title, so the email stays short

// One line stays on the label's line; more become a list under it.
const listed = (label, lines) => (lines.length > 1 ? `${label}:\n${lines.map((l) => `- ${l}`).join('\n')}` : `${label}: ${lines[0] ?? 'nothing'}`);

function refuse(why) {
  throw new Error(`The email was not written: ${why}`);
}

export function buildEmail({ date, sessionUrl, decisions, comingUp, published, status, couldNotCheck }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) refuse('the date must be YYYY-MM-DD');
  if (!/^https:\/\/claude\.ai\/code(\/|$)/.test(sessionUrl)) refuse('the link must be to claude.ai/code');
  for (const d of decisions) if (!d.title?.trim() || !d.text?.trim()) refuse(`a decision has no title or text: ${d.title}`);
  if (!Array.isArray(comingUp)) refuse('the list of what is coming up is missing; use [] when there is nothing');
  for (const key of ['pages', 'uscis', 'zenodo']) if (!status?.[key]) refuse(`the "${key}" line is missing`);
  for (const c of couldNotCheck) if (!c.what || !c.why) refuse('everything that could not be checked needs a reason');

  const n = decisions.length;
  const more = decisions.slice(IN_FULL).map((d, i) => `${IN_FULL + i + 1}. ${d.title}`);
  const body = [
    `Reply here: ${sessionUrl}\nReplying to this email does nothing.`,
    ...(n ? decisions.slice(0, IN_FULL).map((d, i) => `${i + 1}. ${d.title}\n${d.text}`) : ['Nothing needs a decision this week.']),
    ...(more.length ? [`Also waiting, ask for the details:\n${more.join('\n')}`] : []),
    ...(comingUp.length ? [listed('Coming up, nothing to answer', comingUp)] : []),
    [
      listed('Published without you', published),
      `Page checks: ${status.pages}`,
      `USCIS: ${status.uscis}`,
      `Zenodo: ${status.zenodo}`,
      listed('Could not check', couldNotCheck.map((c) => `${c.what}: ${c.why}`)),
    ].join('\n'),
  ].join('\n\n') + '\n';

  // All decisions are checked, not only the five shown in full.
  const all = [body, ...decisions.map((d) => d.text)].join('\n');
  const person = personalDetail(all);
  if (person) refuse(`a username or private email address is in the text: ${person}`);
  if (/DRAFT:/.test(all)) refuse('a draft is unfinished');
  if (all.includes('\u2014')) refuse('the text has an em dash');
  if (/(?<!\[)Track My Visa|Track My Visa(?!\]\(https:\/\/(www\.)?trackmyvisa\.com)/.test(all)) refuse('a mention of Track My Visa is not written as [Track My Visa](https://trackmyvisa.com)');

  const count = n ? `${n} decision${n === 1 ? '' : 's'}` : 'nothing to decide';
  return { subject: `AVG this week, ${longDate(date)}: ${count}`, body };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [input, flag, out] = process.argv.slice(2);
  if (!input || flag !== '--out' || !out) throw new Error('Usage: npm run friday:email -- <input.json> --out <folder>');
  const { subject, body } = buildEmail(JSON.parse(readFileSync(input, 'utf8')));
  writeFileSync(join(out, 'subject.txt'), subject);
  writeFileSync(join(out, 'body.txt'), body);
  console.log(`${subject}\n\n${body}`);
}
