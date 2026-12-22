#!/usr/bin/env node
// Build a Zenodo-ready deposit of the site's data.
//
//   npm run export:data                          # fetch live /api/data
//   npm run export:data -- --input saved.json    # use a saved API response
//   npm run export:data -- --version 2026.12.02 --out dist/zenodo
//
// Writes dist/zenodo/avg-data-<version>/ (gitignored) and a .zip beside it:
//   *.csv                 member statistics (aggregates only, no individual timelines)
//   official/*.csv        official USCIS and State Department figures, with sources
//   data-dictionary.csv   every column: type, unit, meaning
//   METHODS.md            how each figure and margin is calculated, and its weaknesses
//   README.md             scope, methods, privacy rules, citation, license
//   LICENSE.txt           CC BY 4.0 notice
//   zenodo-metadata.json  the fields to enter on Zenodo (or send to its API)
//
// The script reads only the public /api/data endpoint, which already returns
// aggregates, so it needs no database keys. It drops the parts of that
// response that name or point to individual members.

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  TABLES, SMALL_CELL, buildTables, toCsv, dictionaryRows, DICTIONARY_COLUMNS,
  citationText, dateRange, collectedRange, checkOutcomes, checkPhases, checkMethods, methodsUrl,
} from './lib.mjs'
import { PHASES } from '../../api/_lib/phases.js'
import { RULES, liveRules, importNote, METHODS_VERSION } from './methods.mjs'
import { methodsDoc } from './methods-doc.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fair/metadata.json'), 'utf8'))
const OFFICIAL_DIR = path.join(ROOT, 'data/official-stats')

function args(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) continue
    const key = a.slice(2)
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) out[key] = true
    else { out[key] = next; i++ }
  }
  return out
}

async function loadApi(opts) {
  if (opts.input) return JSON.parse(fs.readFileSync(path.resolve(opts.input), 'utf8'))
  const url = methodsUrl(opts.url || `${META.site}/api/data`)
  const res = await fetch(url, { headers: { accept: 'application/json' } })
  if (!res.ok) throw new Error(`${url} answered ${res.status}`)
  return res.json()
}

function officialHeaders() {
  const bySource = Object.fromEntries(META.official_sources.map(s => [s.file, s]))
  const out = {}
  for (const file of fs.readdirSync(OFFICIAL_DIR).filter(f => f.endsWith('.csv')).sort()) {
    const src = bySource[file]
    if (!src) throw new Error(`data/official-stats/${file} has no entry in metadata.json official_sources`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(src.updated || '')) throw new Error(`metadata.json official_sources: ${file} needs an updated date (YYYY-MM-DD)`)
    const header = fs.readFileSync(path.join(OFFICIAL_DIR, file), 'utf8').split(/\r?\n/)[0]
    out[file] = { columns: header.split(','), source: `${src.publisher}, ${src.title} (${src.url})` }
  }
  return out
}

const longDay = (iso) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function readme({ version, exportedAt, range, official }) {
  const cite = citationText(META, { year: exportedAt.slice(0, 4), version })
  const memberFiles = Object.entries(TABLES)
    .map(([f, t]) => `| \`${f}\` | ${t.title} |`).join('\n')
  const officialFiles = META.official_sources
    .filter(s => official[s.file])
    .map(s => `| \`official/${s.file}\` | ${s.description} Source: ${s.publisher}, [${s.title}](${s.url}). Last updated from the source: ${longDay(s.updated)}. |`)
    .join('\n')

  return `# ${META.title}

Version ${version}. Exported ${exportedAt} (UTC).

${META.description}

- Website: ${META.site}/data
- Methodology: ${META.methodology_url}
- Source code: ${META.repository}
- License: ${META.license.name} (${META.license.id}), ${META.license.url}
${META.concept_doi ? `- DOI (all versions): https://doi.org/${META.concept_doi}\n` : ''}
## How to cite

${cite}

## Scope

- Place: ${META.spatial_coverage}.
- Member data: families who chose to share their case dates with American Visa Guide. They are a self-selected group, not a sample of all London cases.
${range ? `- Dates in the member tables run from ${range.start} to ${range.end}.\n` : ''}- Official data: figures published by USCIS, the US Department of State and the US Department of Homeland Security, transcribed into CSV.

## Files

Member statistics (computed from member timelines at export time):

| File | Contents |
|---|---|
${memberFiles}

Official figures:

| File | Contents and source |
|---|---|
${officialFiles}

\`data-dictionary.csv\` lists every column in every file with its type, unit and meaning.

## Milestones

| Field | Meaning |
|---|---|
| \`i130_approval\` | USCIS approved Form I-130. |
| \`sent_to_dos\` | USCIS sent the approved petition to the State Department. |
| \`nvc_welcome_letter\` | The National Visa Center (NVC) sent its welcome letter with the case number. |
| \`nvc_fees_paid\` | Fees paid in the Consular Electronic Application Center. |
| \`nvc_docs_submitted\` | Civil documents and DS-260 submitted to NVC. |
| \`dq\` / \`dq_date\` | NVC marked the case documentarily qualified (DQ). |
| \`interview_letter\` | The embassy's interview appointment letter arrived. |
| \`medical\` | Panel physician medical exam. |
| \`interview\` | Consular interview at US Embassy London. |
| \`passport_in_hand\` | Passport with the immigrant visa returned. |

## Rules

Methods version ${METHODS_VERSION.dataset}. \`METHODS.md\` gives each rule in plain words and explains the calculations. The methodology page states the same rules in plain words.

${liveRules('dataset').map(r => `- ${r.technical}`).join('\n')}

## Methods

1. Members submit case dates through a web form on americanvisaguide.com. Since 12 December 2026 the data also includes London timelines that members posted in the [Track My Visa](https://trackmyvisa.com) Discord, where the form did not already have them. American Visa Guide read and coded those posts; [Track My Visa](https://trackmyvisa.com) did not supply or release this data. ${importNote(META)} These counts are records, before I merge two people's reports of one case, so they are higher than the member count. Only US Embassy London cases are used. A UK case counts as London unless the member's own posts name another embassy.
2. Submissions are de-duplicated by member: the most recent submission per member replaces earlier ones. Members are matched by username, so someone who submits under two names counts twice until a manual check finds it. When two people report one case, such as a petitioner and a beneficiary, the case is marked by hand and counts once, with gaps in the newer submission filled from the older.
3. Past-only milestone dates later than the day of calculation are treated as entry errors and dropped.
4. Expedited interviews are excluded from the waits for an interview letter, interview and medical, and from the interview letter (IL) drops. So are cases that moved to London from another embassy, because their wait belongs to the first embassy's queue. An IL drop is a group of interview letters London sends out together. \`interview_letter_drops.csv\` counts letters only for members who also have a DQ date. It starts at the first IL drop that more than one member reported or that has a letter time, so a single older letter with only a date is not listed as an IL drop. It still counts in the waits.
5. Intervals are counted in calendar days, date to date. Negative gaps are dropped. A same-day gap counts as 0 for ${PHASES.filter(p => p.sameDay).map(p => p.label).join(', ')}, and is dropped as an entry error elsewhere. Six steps also leave out gaps above a fixed limit, some of which are typing mistakes and some of which may be real. The rules above list the limits. The three intervals in \`intervals.csv\` have no limit.
6. \`dq_to_il\` and \`il_to_interview\` depend on when London sends letters, which it does in IL drops with gaps of up to several months. Their window ends at the latest start date that has finished (\`window_end\`) and starts at 90 days. Every other step uses a window that ends on the export date and starts at 180 days. Both widen (to 180, 270, 365, 545, 730 days, then all time) until at least 30 completed cases fall inside. \`window_days\` reports the width used.
7. \`il_to_interview\` measures to the interview date the letter gave. Steps that start or end at the interview itself (\`medical_to_interview\`, \`interview_to_passport\`) use the new date when the interview was rescheduled or repeated.
8. Percentiles use linear interpolation, matching PostgreSQL \`percentile_cont\`.
9. Statistics are withheld when n < 10 and flagged \`small_sample\` when n < 30. ${RULES.find(r => r.id === 'small-samples').technical} Reference: Parker et al., 2017, Vital Health Stat 2(175).
10. Members still waiting are counted in \`still_waiting\` and \`censored\` and excluded from the medians. For \`interview_to_passport\`, \`censored\` counts members who reported no passport date, most of whom did not come back to log it. Medians of completed cases understate waits while a backlog is growing. Members with a DQ date that letters have already passed, but no letter recorded, are left out of the waiting counts and counted in \`unaccounted\` instead: I do not know whether they are still waiting.
11. Letters arrive in IL drops, so waits within an IL drop are not independent. The margins redraw whole IL drops for that reason. \`METHODS.md\` explains how.

Full detail: ${META.methodology_url}

## Privacy

This deposit holds aggregates only. It does not include individual timelines, usernames or contact details. Minimum and maximum values are left out because each describes a single member. Counts below ${SMALL_CELL} are withheld in the US state and port-of-entry tables (\`suppressed\` = true) so a small cell cannot single out a family. If only one count would be withheld, the next smallest is withheld too, so it cannot be worked out from a total. DQ and interview dates in the interview letter tables are withheld when fewer than ${SMALL_CELL} members stand behind them (\`dates_suppressed\` = true). The tables still show how many members were waiting by DQ month and how many letters each IL drop had, even when the count is below ${SMALL_CELL}. Outcomes other than approvals and administrative processing are combined in \`outcomes.csv\`. The site counts each of them separately: ${META.site}/data/interviews. In \`phases.csv\`, counts of members still waiting, unaccounted for or over a limit can be below ${SMALL_CELL}: they carry no dates or places. Members can ask for their submission to be deleted; later versions of this deposit reflect deletions.

## License

${META.license.name}. You may share and adapt this data for any purpose, including commercially, if you give credit using the citation above, link to the license, and say if you made changes.

The official figures in \`official/\` are works of the US Government and are not subject to copyright in the United States (17 U.S.C. § 105). The CC BY 4.0 license covers this compilation and its documentation.

Nothing in this deposit is legal advice.
`
}

function licenseText(year) {
  return `${META.title}
Copyright (c) ${year} ${META.creators.map(c => `${c.given} ${c.family}`).join(', ')}

This work is licensed under the Creative Commons Attribution 4.0 International License.
To view a copy of this license, visit ${META.license.url}

Figures in official/ are works of the US Government (17 U.S.C. § 105). The license covers the compilation and documentation.
`
}

function zenodoMetadata({ version, exportedAt, collected }) {
  const related = [
    { identifier: `${META.site}/data`, relation: 'isSupplementTo', resource_type: 'other' },
    { identifier: META.methodology_url, relation: 'isDocumentedBy', resource_type: 'publication-other' },
    { identifier: META.repository, relation: 'isCompiledBy', resource_type: 'software' },
    ...META.official_sources
      .map(s => s.url)
      .filter((u, i, all) => all.indexOf(u) === i)
      .map(u => ({ identifier: u, relation: 'isDerivedFrom', resource_type: 'dataset' })),
  ]
  return {
    metadata: {
      upload_type: 'dataset',
      title: META.title,
      version,
      publication_date: exportedAt.slice(0, 10),
      creators: META.creators.map(c => ({
        name: c.name,
        ...(c.affiliation ? { affiliation: c.affiliation } : {}),
        ...(c.orcid ? { orcid: c.orcid } : {}),
      })),
      description: `<p>${META.description}</p><p>Methodology: <a href="${META.methodology_url}">${META.methodology_url}</a></p>`,
      access_right: 'open',
      license: META.license.id.toLowerCase(),
      keywords: META.keywords,
      related_identifiers: related,
      ...(META.version_notes ? { notes: META.version_notes } : {}),
      ...(collected ? { dates: [{ type: 'Collected', start: collected.start, end: collected.end }] } : {}),
      language: 'eng',
    },
  }
}

async function main() {
  const opts = args(process.argv.slice(2))
  const exportedAt = new Date().toISOString()
  const version = typeof opts.version === 'string' ? opts.version : exportedAt.slice(0, 10).replace(/-/g, '.')
  const outRoot = path.resolve(ROOT, typeof opts.out === 'string' ? opts.out : 'dist/zenodo')
  const name = `avg-data-${version}`
  const dir = path.join(outRoot, name)

  const api = await loadApi(opts)
  checkOutcomes(api.outcomes)
  checkPhases(api.phases)
  checkMethods(api)
  const tables = buildTables(api, { exportedAt })
  const official = officialHeaders()
  const range = dateRange(tables)
  const collected = collectedRange(tables)

  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(path.join(dir, 'official'), { recursive: true })

  for (const [file, rows] of Object.entries(tables))
    fs.writeFileSync(path.join(dir, file), toCsv(TABLES[file].columns, rows))
  for (const file of Object.keys(official))
    fs.copyFileSync(path.join(OFFICIAL_DIR, file), path.join(dir, 'official', file))

  fs.writeFileSync(path.join(dir, 'data-dictionary.csv'),
    toCsv(DICTIONARY_COLUMNS, dictionaryRows(official)))
  fs.writeFileSync(path.join(dir, 'README.md'), readme({ version, exportedAt, range, official }))
  fs.writeFileSync(path.join(dir, 'METHODS.md'), methodsDoc(META, { version, exportedAt, ...api.methods }))
  fs.writeFileSync(path.join(dir, 'LICENSE.txt'), licenseText(exportedAt.slice(0, 4)))
  fs.writeFileSync(path.join(dir, 'zenodo-metadata.json'),
    JSON.stringify(zenodoMetadata({ version, exportedAt, collected }), null, 2) + '\n')

  const zipPath = path.join(outRoot, `${name}.zip`)
  fs.rmSync(zipPath, { force: true })
  let zipped = false
  if (!opts['no-zip']) {
    try {
      execFileSync('zip', ['-qr', zipPath, name], { cwd: outRoot })
      zipped = true
    } catch {
      console.warn('zip not available: upload the folder contents instead.')
    }
  }

  const files = fs.readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.csv'))
  console.log(`Wrote ${files.length} CSV files to ${path.relative(ROOT, dir)}`)
  if (zipped) console.log(`Zip: ${path.relative(ROOT, zipPath)}`)
  console.log(`Members covered: ${tables['snapshot.csv'][0].members}`)
}

main().catch(err => { console.error(err.message); process.exit(1) })
