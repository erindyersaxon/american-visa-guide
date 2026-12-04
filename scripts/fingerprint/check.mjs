#!/usr/bin/env node
// Check whether a page or file reuses American Visa Guide's statistics or
// canary phrases.
//
//   npm run fingerprint -- https://example.com/some-article
//   npm run fingerprint -- saved-page.html        # or .txt; "-" reads stdin
//   npm run fingerprint -- <target> --no-live     # Zenodo versions only
//
// Compares the text with every published Zenodo version of the dataset and
// with today's /api/data, then lists each statistic found and the earliest
// version that published it. Canary phrases come from fingerprints.private.json
// at the repository root, which is gitignored so the list never goes public.
// Zenodo downloads are cached in dist/fingerprint/ (also gitignored).

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { buildTables } from '../fair/lib.mjs'
import { signaturesFrom, matchStats, matchPhrases, htmlToText } from './lib.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const META = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fair/metadata.json'), 'utf8'))
const CACHE = path.join(ROOT, 'dist/fingerprint')
const PRIVATE = path.join(ROOT, 'fingerprints.private.json')
const UA = { 'user-agent': 'fingerprint-check/1.0' }

// Minimal CSV reader for the files our own export writes.
function parseCsv(src) {
  const rows = []
  let row = [], cell = '', q = false
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (q) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') q = false
      else cell += ch
    } else if (ch === '"') q = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [head, ...body] = rows.filter(r => r.some(c => c !== ''))
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])))
}

async function getJson(url) {
  const res = await fetch(url, { headers: UA })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.json()
}

// Every published version of the Zenodo concept record, oldest first.
async function zenodoSources() {
  const concept = String(META.concept_doi).split('zenodo.')[1]
  const latest = await getJson(`https://zenodo.org/api/records/${concept}/versions/latest`)
  const list = await getJson(`https://zenodo.org/api/records/${latest.id}/versions?size=25&sort=version`)
  const out = []
  for (const rec of list.hits.hits) {
    const file = (rec.files || []).find(f => f.key.endsWith('.zip'))
    if (!file) continue
    const dir = path.join(CACHE, `zenodo-${rec.id}`)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
      const res = await fetch(file.links.self, { headers: UA })
      if (!res.ok) throw new Error(`download ${file.key}: HTTP ${res.status}`)
      const zip = path.join(dir, file.key)
      fs.writeFileSync(zip, Buffer.from(await res.arrayBuffer()))
      execFileSync('unzip', ['-o', '-q', zip, '-d', dir])
    }
    const tables = {}
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name)
        if (e.isDirectory() && e.name !== 'official') walk(p)
        else if (e.name.endsWith('.csv')) tables[e.name] = parseCsv(fs.readFileSync(p, 'utf8'))
      }
    }
    walk(dir)
    out.push({
      name: `Zenodo version ${rec.metadata.version || rec.metadata.publication_date} (https://doi.org/${rec.doi})`,
      published: rec.metadata.publication_date,
      signatures: signaturesFrom(tables),
    })
  }
  return out.sort((a, b) => a.published.localeCompare(b.published))
}

async function liveSource() {
  const api = await getJson(`${META.site}/api/data`)
  return { name: `Live site today (${META.site}/data)`, published: new Date().toISOString().slice(0, 10), signatures: signaturesFrom(buildTables(api)) }
}

async function readTarget(target) {
  if (target === '-') return fs.readFileSync(0, 'utf8')
  if (/^https?:\/\//.test(target)) {
    if (new URL(target).hostname.endsWith('americanvisaguide.com'))
      console.warn('Note: that is this site. Its member figures load in the browser, so expect no matches.\n')
    const res = await fetch(target, { headers: UA })
    if (!res.ok) throw new Error(`${target}: HTTP ${res.status}`)
    return res.text()
  }
  return fs.readFileSync(path.resolve(target), 'utf8')
}

async function main() {
  const args = process.argv.slice(2)
  const target = args.find(a => !a.startsWith('--'))
  if (!target) {
    console.error('Usage: npm run fingerprint -- <url | file | ->  [--no-live] [--no-zenodo]')
    process.exit(2)
  }
  const raw = await readTarget(target)
  const text = /<[a-z][\s\S]*>/i.test(raw) ? htmlToText(raw) : raw

  const sources = []
  if (!args.includes('--no-zenodo')) sources.push(...await zenodoSources())
  if (!args.includes('--no-live')) sources.push(await liveSource())

  const phrases = fs.existsSync(PRIVATE) ? JSON.parse(fs.readFileSync(PRIVATE, 'utf8')).phrases || [] : []
  const hitsP = matchPhrases(text, phrases)
  const hitsS = matchStats(text, sources)

  console.log(`Checked ${target}`)
  console.log(`Against ${sources.length} published data sources and ${phrases.length} canary phrases.\n`)
  if (!hitsP.length && !hitsS.length) { console.log('No fingerprints found.'); return }

  if (hitsP.length) {
    console.log(`Canary phrases found (${hitsP.length}):`)
    for (const p of hitsP) console.log(`  - "${typeof p === 'string' ? p : p.text}"${p.page ? `  (from ${p.page})` : ''}`)
    console.log('')
  }
  if (hitsS.length) {
    console.log(`Statistics found (${hitsS.length}):`)
    for (const h of hitsS) {
      console.log(`\n  ${h.label}${h.strength === 'weak' ? '  [weak: members post batch dates publicly too]' : ''}`)
      console.log(`    values matched: ${h.matched.join(', ')} (${h.matched.length} of ${h.of})`)
      console.log(`    first published: ${h.sources[0].name}, ${h.sources[0].published}`)
      if (h.sources.length > 1) console.log(`    also in: ${h.sources.slice(1).map(s => s.published).join(', ')}`)
      console.log(`    text: "...${h.snippet}..."`)
    }
  }
}

main().catch(err => { console.error(err.message); process.exit(1) })
