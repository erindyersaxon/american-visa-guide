#!/usr/bin/env node
// Upload an export (npm run export:data) to Zenodo as a new version of the
// dataset, under the concept DOI in scripts/fair/metadata.json.
//
//   npm run zenodo -- --dry-run      show what would change; needs no token
//   npm run zenodo                   upload and leave a draft to review on Zenodo
//   npm run zenodo -- --publish      upload and publish (cannot be undone)
//   npm run zenodo -- --sync         after publishing on the Zenodo website:
//                                    record its DOI and published date in metadata.json
//
// Options:
//   --dir dist/zenodo/avg-data-2026.12.31   which export (default: the newest)
//   --sandbox --concept <id>                 try it on sandbox.zenodo.org with
//                                            a sandbox record and token
//
// The token comes from ZENODO_TOKEN (put it in .env, which git ignores).
// Make one at https://zenodo.org/account/settings/applications/tokens/new/
// with the deposit:write and deposit:actions scopes.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { client, release, mergeMetadata, metadataChanges, recordVersion, HOSTS } from './zenodo.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const META_PATH = path.join(ROOT, 'scripts/fair/metadata.json')
const META = JSON.parse(fs.readFileSync(META_PATH, 'utf8'))
const EXPORTS = path.join(ROOT, 'dist/zenodo')

function args(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) continue
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) out[a.slice(2)] = true
    else { out[a.slice(2)] = next; i++ }
  }
  return out
}

const conceptRecid = (doi) => String(doi).split('zenodo.').pop()

function newestExport() {
  if (!fs.existsSync(EXPORTS)) return null
  const dirs = fs.readdirSync(EXPORTS, { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name.startsWith('avg-data-'))
    .map(d => d.name)
    .sort()
  return dirs.length ? path.join(EXPORTS, dirs.at(-1)) : null
}

// The files a version holds: the export's zip, as version 1 did. Zenodo has no
// folders, so the zip keeps official/ intact.
function exportFiles(dir) {
  const zip = `${dir}.zip`
  if (!fs.existsSync(zip)) throw new Error(`${path.relative(ROOT, zip)} is missing. Run npm run export:data first.`)
  return [{ name: path.basename(zip), bytes: fs.readFileSync(zip) }]
}

// Record the newest version's DOI and published date in metadata.json.
function writeVersion(version) {
  const text = fs.readFileSync(META_PATH, 'utf8')
  const next = recordVersion(text, version)
  fs.writeFileSync(META_PATH, next)
  return next !== text
}

const show = (v) => {
  const s = typeof v === 'string' ? v : JSON.stringify(v)
  return s === undefined ? '(none)' : s.length > 160 ? `${s.slice(0, 157)}...` : s
}

async function main() {
  const opts = args(process.argv.slice(2))
  const host = opts.sandbox ? HOSTS.sandbox : HOSTS.zenodo
  if (opts.sandbox && typeof opts.concept !== 'string')
    throw new Error('--sandbox needs --concept <id> of a record you made on sandbox.zenodo.org.')
  const conceptId = typeof opts.concept === 'string' ? opts.concept : conceptRecid(META.concept_doi)
  if (!conceptId) throw new Error('metadata.json has no concept_doi.')

  const api = client({ host, token: process.env.ZENODO_TOKEN })

  if (opts.sync) {
    const latest = await api.latest(conceptId)
    if (opts.sandbox) { console.log(`Latest sandbox version: ${latest.doi}`); return }
    const changed = writeVersion({ doi: latest.doi, published: latest.metadata.publication_date })
    console.log(changed
      ? `metadata.json: doi is now ${latest.doi} (version ${latest.metadata.version ?? 'unnamed'}), published ${latest.metadata.publication_date}. Run npm run build:fair, then commit.`
      : `metadata.json already has the latest version, ${latest.doi}, published ${latest.metadata.publication_date}.`)
    return
  }

  const dir = typeof opts.dir === 'string' ? path.resolve(ROOT, opts.dir) : newestExport()
  if (!dir || !fs.existsSync(dir)) throw new Error('No export found. Run npm run export:data first.')
  const generated = JSON.parse(fs.readFileSync(path.join(dir, 'zenodo-metadata.json'), 'utf8')).metadata
  const files = exportFiles(dir)

  if (opts['dry-run']) {
    const latest = await api.latest(conceptId)
    const next = mergeMetadata(latest.metadata, generated)
    console.log(`Concept: ${host}/records/${conceptId}`)
    console.log(`Latest version: ${latest.doi}, published ${latest.metadata.publication_date}, version ${latest.metadata.version ?? '(unnamed)'}`)
    console.log(`Files now:  ${(latest.files || []).map(f => f.key).join(', ')}`)
    console.log(`Files next: ${files.map(f => `${f.name} (${f.bytes.length} bytes)`).join(', ')}`)
    console.log('Metadata changes:')
    for (const c of metadataChanges(latest.metadata, next))
      console.log(`  ${c.field}\n    now:  ${show(c.from)}\n    next: ${show(c.to)}`)
    console.log('\nDry run: nothing was sent to Zenodo.')
    return
  }

  if (!process.env.ZENODO_TOKEN) throw new Error('ZENODO_TOKEN is not set. Add it to .env (see the top of this script).')

  const { draft, published } = await release(api, {
    conceptId, files, generated, publish: Boolean(opts.publish), log: (m) => console.log(m),
  })

  if (!published) {
    console.log(`\nDraft ready to review: ${host}/uploads/${draft.id}`)
    console.log('Publish it there, or run npm run zenodo -- --publish next time. Then run npm run zenodo -- --sync.')
    return
  }
  if (!opts.sandbox) {
    writeVersion({ doi: published.doi, published: generated.publication_date })
    console.log(`metadata.json: doi is now ${published.doi}, published ${generated.publication_date}. Run npm run build:fair, then commit.`)
  }
  console.log(`Live: ${published.links?.html || published.doi_url || published.doi}`)
}

main().catch(err => { console.error(err.message); process.exit(1) })
