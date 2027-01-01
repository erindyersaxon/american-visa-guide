// Zenodo deposit API client for publishing a new version of the dataset.
//
// Uses Zenodo's deposit API (https://developers.zenodo.org/):
//   GET  /api/records/{concept}/versions/latest        newest published version (public)
//   POST /api/deposit/depositions/{id}/actions/newversion
//   DELETE /api/deposit/depositions/{draft}/files/{file} files the draft inherits
//   PUT  {bucket}/{filename}                            upload
//   PUT  /api/deposit/depositions/{draft}               metadata
//   POST /api/deposit/depositions/{draft}/actions/publish
//
// Every function takes a `fetch` so the tests can run the whole flow offline.

export const HOSTS = {
  zenodo: 'https://zenodo.org',
  sandbox: 'https://sandbox.zenodo.org',
}

export class ZenodoError extends Error {
  constructor(message, status, body) {
    super(message)
    this.status = status
    this.body = body
  }
}

export function client({ host = HOSTS.zenodo, token, fetch = globalThis.fetch } = {}) {
  async function call(method, url, { json, body, headers = {}, auth = true } = {}) {
    const full = url.startsWith('http') ? url : `${host}${url}`
    // Zenodo turns away requests with no User-Agent as "unusual traffic".
    const h = { accept: 'application/json', 'user-agent': 'avg-dataset-publisher/1.0', ...headers }
    if (auth) {
      if (!token) throw new ZenodoError('ZENODO_TOKEN is not set.', 0)
      h.authorization = `Bearer ${token}`
    }
    if (json !== undefined) h['content-type'] = 'application/json'
    const res = await fetch(full, {
      method,
      headers: h,
      body: json !== undefined ? JSON.stringify(json) : body,
      redirect: 'follow',
    })
    const text = await res.text()
    let data = null
    try { data = text ? JSON.parse(text) : null } catch { data = text }
    if (!res.ok) {
      const detail = data && typeof data === 'object'
        ? [data.message, ...(data.errors || []).map(e => `${e.field ? e.field + ': ' : ''}${[].concat(e.messages || e.message || []).join(' ')}`)].filter(Boolean).join('; ')
        : String(data || '').slice(0, 300)
      throw new ZenodoError(`${method} ${full.replace(host, '')} answered ${res.status}${detail ? `: ${detail}` : ''}`, res.status, data)
    }
    return data
  }

  return {
    host,
    // Newest published version of a concept record. Public, so no token needed.
    latest: (conceptId) => call('GET', `/api/records/${conceptId}/versions/latest`, { auth: false }),

    deposition: (id) => call('GET', `/api/deposit/depositions/${id}`),

    // Start a new version from a published record. Zenodo answers with the
    // record and a link to the new draft (older API) or with the draft itself.
    async newVersion(recordId) {
      let res
      try {
        res = await call('POST', `/api/deposit/depositions/${recordId}/actions/newversion`)
      } catch (err) {
        if (err.status === 400 || err.status === 409) {
          throw new ZenodoError(
            `Zenodo would not start a new version (${err.message}). An unpublished draft of this dataset probably exists already: open ${host}/me/uploads, then finish or delete it and run this again.`,
            err.status, err.body)
        }
        throw err
      }
      const draftUrl = res?.links?.latest_draft
      if (draftUrl && !draftUrl.endsWith(`/${recordId}`)) return call('GET', draftUrl)
      return res
    },

    deleteFile: (draftId, fileId) => call('DELETE', `/api/deposit/depositions/${draftId}/files/${fileId}`),

    upload: (bucketUrl, filename, bytes) => call('PUT', `${bucketUrl}/${encodeURIComponent(filename)}`, {
      body: bytes,
      headers: { 'content-type': 'application/octet-stream' },
    }),

    updateMetadata: (draftId, metadata) => call('PUT', `/api/deposit/depositions/${draftId}`, { json: { metadata } }),

    publish: (draftId) => call('POST', `/api/deposit/depositions/${draftId}/actions/publish`),
  }
}

// --- Metadata -----------------------------------------------------------------

// Fields Zenodo returns on a record or draft that it will not take back in a
// metadata update.
const READ_ONLY = ['doi', 'prereserve_doi', 'relations', 'resource_type', 'custom', 'imprint_publisher']

// Zenodo's record API shows license as { id }, the deposit API takes the id.
function depositShape(meta) {
  const out = { ...meta }
  for (const k of READ_ONLY) delete out[k]
  if (out.license && typeof out.license === 'object') out.license = out.license.id
  if (!out.upload_type) out.upload_type = meta.resource_type?.type || 'dataset'
  return out
}

// Long-form date for the "Snapshot taken ..." line, e.g. "2 December 2026".
export function longDate(isoDate) {
  const d = new Date(`${isoDate}T00:00:00Z`)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

// The description on Zenodo was edited by hand and ends with a line saying
// when the snapshot was taken. Return the description for the new version.
//
//   description: the current HTML description from Zenodo
//   isoDate:     the new snapshot's date, '2026-12-31'
export function snapshotDescription(description, isoDate) {
  // Replace the date in place, so the hand-written wording stays as it is.
  // If the sentence was reworded, stop rather than publish an old date.
  const SNAPSHOT = /Snapshot taken \d{1,2} [A-Z][a-z]+ \d{4}/
  if (!SNAPSHOT.test(description || ''))
    throw new Error('The Zenodo description has no "Snapshot taken <day> <Month> <year>" sentence to update. Put one back on Zenodo (or change snapshotDescription in scripts/fair/zenodo.mjs), then run this again.')
  return description.replace(SNAPSHOT, `Snapshot taken ${longDate(isoDate)}`)
}

// Metadata for the new version: everything as it is on Zenodo now (your
// hand edits included), with only the per-snapshot fields replaced from the
// generated zenodo-metadata.json.
export function mergeMetadata(current, generated) {
  const next = depositShape(current)
  next.version = generated.version
  next.publication_date = generated.publication_date
  if (generated.dates) next.dates = generated.dates
  else delete next.dates
  // A "Changes from version X" note belongs to one version. Use the generated
  // note only if it names the version now on Zenodo; never keep the old one.
  if (current.version && generated.notes?.includes(`version ${current.version}:`)) next.notes = generated.notes
  else delete next.notes
  // Add sources that are new to the dataset; leave the rest as edited on Zenodo.
  const have = next.related_identifiers || []
  const added = (generated.related_identifiers || []).filter(r => r.relation === 'isDerivedFrom' && !have.some(h => h.identifier === r.identifier))
  if (added.length) next.related_identifiers = [...have, ...added]
  next.description = snapshotDescription(current.description || generated.description, generated.publication_date)
  return next
}

// What changes between the current record's metadata and the new version's,
// for the dry run. Returns [{ field, from, to }].
export function metadataChanges(current, next) {
  const before = depositShape(current)
  const keys = [...new Set([...Object.keys(before), ...Object.keys(next)])].sort()
  return keys
    .filter(k => JSON.stringify(before[k]) !== JSON.stringify(next[k]))
    .map(k => ({ field: k, from: before[k], to: next[k] }))
}

// Record the newest version in metadata.json's text, without reformatting the rest.
// The citation year comes from the published date, so the two change together.
export function recordVersion(text, { doi, published }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(published || '')) throw new Error(`${doi} has no published date (YYYY-MM-DD)`)
  return text
    .replace(/"doi":\s*(null|"[^"]*")/, `"doi": "${doi}"`)
    .replace(/"published":\s*(null|"[^"]*")/, `"published": "${published}"`)
}

// --- The whole release ------------------------------------------------------------

// files: [{ name, bytes }]. Returns { draft, published, latest }.
// With publish: false it stops at a draft you can review on Zenodo.
export async function release(api, { conceptId, files, generated, publish = false, log = () => {} }) {
  const latest = await api.latest(conceptId)
  log(`Latest version: ${latest.doi} (${latest.metadata.publication_date})`)

  const metadata = mergeMetadata(latest.metadata, generated)

  const draft = await api.newVersion(latest.id)
  log(`Draft started: ${draft.id}`)

  for (const f of draft.files || []) {
    await api.deleteFile(draft.id, f.id)
    log(`Removed inherited ${f.filename}`)
  }
  const bucket = draft.links?.bucket
  if (!bucket) throw new ZenodoError('The draft has no upload bucket link.', 0, draft)
  for (const f of files) {
    await api.upload(bucket, f.name, f.bytes)
    log(`Uploaded ${f.name} (${f.bytes.length} bytes)`)
  }

  const updated = await api.updateMetadata(draft.id, metadata)
  log(`Metadata set: version ${metadata.version}, ${metadata.publication_date}`)

  if (!publish) return { latest, draft: updated, published: null }
  const published = await api.publish(draft.id)
  log(`Published: ${published.doi}`)
  return { latest, draft: updated, published }
}
