const test = require('node:test');
const assert = require('node:assert');

// Wording taken from real entries on the dockets in scripts/news/sources.mjs.
// filter.mjs is an ES module, so it is loaded with import().
async function kept(title) {
  const { judge } = await import('../scripts/news/filter.mjs');
  return judge({ title, summary: '' }, { needs: 'docket' }).keep;
}

const KEEP = [
  'ORDER granting 167 Letter Motion for Extension of Time. The next weekly status report shall be submitted on January 4, 2027.',
  "MOTION ORDER, granting Government's motion for an extension of time to file brief by 12/28/2026, FILED.",
  'NOTICE of Notice of Supplemental Certified Administrative Record (Redacted) re: 63 Notice (Other).',
  'STATUS REPORT. Document filed by Marco Rubio, United States Department of State.',
  'EMERGENCY MOTION, to clarify and enforce previous order granting a stay, FILED.',
  'MOTION for Summary Judgment. Document filed by State of New York.',
];

const DROP = [
  'JOINT LETTER MOTION for Extension of Time of Reporting Deadline addressed to Judge Jeannette A. Vargas',
  'MOTION, for extension of time, on behalf of Appellant Marco Rubio, FILED.',
  'Order on Motion for Extension of Time',
  'File Amicus Brief',
  'CONSENT MOTION to File Amicus Brief. Document filed by American Public Health Association.',
  'ORDER granting 106 Motion to File Amicus Brief; granting 110 Motion to File Amicus Brief',
  'MEMORANDUM OF LAW in Support re: 101 MOTION for Summary Judgment. (Amicus Brief).',
  'BRIEF re: 101 MOTION for Summary Judgment. /Brief of Amici Curiae National Housing Law Project',
  'ORDER granting 108 Motion for Dylan Nicole de Kervor to Appear Pro Hac Vice',
];

for (const title of KEEP) test(`docket filter keeps: ${title.slice(0, 70)}`, async () => assert.strictEqual(await kept(title), true));
for (const title of DROP) test(`docket filter drops: ${title.slice(0, 70)}`, async () => assert.strictEqual(await kept(title), false));
