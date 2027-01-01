// Zenodo versioned upload (scripts/fair/zenodo.mjs), run against a fake
// Zenodo so nothing leaves the machine.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const zenodo = () => import(path.join(ROOT, 'scripts/fair/zenodo.mjs'));

// Shaped like the live record (version 1, 2 December 2026).
const DESCRIPTION =
  '<p>This dataset holds aggregate statistics on US family immigrant visa cases.</p>\n' +
  '<p>Files: CSV tables, a data dictionary and a README.</p>\n' +
  '<p>Snapshot taken 2 December 2026.&nbsp;</p>';

const LATEST = {
  id: 24757257,
  conceptrecid: '24757256',
  doi: '10.5281/zenodo.24757257',
  files: [{ key: 'avg-data-2026.12.02.zip' }],
  metadata: {
    title: 'US Embassy London family immigrant visa timelines',
    doi: '10.5281/zenodo.24757257',
    publication_date: '2026-12-02',
    description: DESCRIPTION,
    access_right: 'open',
    creators: [{ name: 'Saxon, Erin Dyer', orcid: '0000-0001-6769-1246' }],
    related_identifiers: [{ identifier: 'https://www.americanvisaguide.com/data', relation: 'isSupplementedBy', scheme: 'url' }],
    resource_type: { title: 'Dataset', type: 'dataset' },
    custom: { 'code:codeRepository': 'https://github.com/erindyersaxon/american-visa-guide' },
    license: { id: 'cc-by-4.0' },
  },
};

const GENERATED = {
  upload_type: 'dataset',
  title: 'Generated title that must not replace the one on Zenodo',
  version: '2026.12.31',
  publication_date: '2026-12-31',
  description: '<p>Generated description</p>',
  dates: [{ type: 'Collected', start: '2024-01-05', end: '2026-12-30' }],
};

// A fake Zenodo: records each request and answers like the deposit API.
function fakeZenodo({ newVersionStatus = 201 } = {}) {
  const calls = [];
  const draft = {
    id: 99,
    files: [{ id: 'f-old', filename: 'avg-data-2026.12.02.zip' }],
    links: { bucket: 'https://zenodo.org/api/files/bucket-1' },
  };
  const reply = (status, body) => new Response(JSON.stringify(body), { status });
  const fetch = async (url, init) => {
    const u = url.replace('https://zenodo.org', '');
    calls.push({ method: init.method, url: u, auth: init.headers.authorization, body: init.body });
    if (u === '/api/records/24757256/versions/latest') return reply(200, LATEST);
    if (u === '/api/deposit/depositions/24757257/actions/newversion')
      return newVersionStatus === 201
        ? reply(201, { id: 24757257, links: { latest_draft: 'https://zenodo.org/api/deposit/depositions/99' } })
        : reply(newVersionStatus, { message: 'A draft already exists.' });
    if (u === '/api/deposit/depositions/99' && init.method === 'GET') return reply(200, draft);
    if (u === '/api/deposit/depositions/99/files/f-old') return new Response(null, { status: 204 });
    if (u.startsWith('/api/files/bucket-1/')) return reply(201, { key: u.split('/').pop() });
    if (u === '/api/deposit/depositions/99' && init.method === 'PUT') return reply(200, { id: 99, metadata: JSON.parse(init.body).metadata });
    if (u === '/api/deposit/depositions/99/actions/publish') return reply(202, { id: 99, doi: '10.5281/zenodo.99' });
    return reply(404, { message: `unexpected ${init.method} ${u}` });
  };
  return { fetch, calls };
}

const FILES = [{ name: 'avg-data-2026.12.31.zip', bytes: Buffer.from('zip bytes') }];

test('the snapshot line names the new date and the hand-written text stays', async () => {
  const { snapshotDescription } = await zenodo();
  const next = snapshotDescription(DESCRIPTION, '2026-12-31');
  assert.match(next, /31 December 2026/);
  assert.match(next, /aggregate statistics on US family immigrant visa cases/);
  assert.match(next, /Files: CSV tables/);
});

test('a reworded snapshot line stops the release before anything is sent', async () => {
  const { snapshotDescription, client, release } = await zenodo();
  const reworded = DESCRIPTION.replace('Snapshot taken 2 December 2026', 'Data as of December 2026');
  assert.throws(() => snapshotDescription(reworded, '2026-12-31'), /no "Snapshot taken/);

  const z = fakeZenodo();
  const fetch = async (url, init) => {
    const res = await z.fetch(url, init);
    if (url.endsWith('/versions/latest'))
      return new Response(JSON.stringify({ ...LATEST, metadata: { ...LATEST.metadata, description: reworded } }), { status: 200 });
    return res;
  };
  await assert.rejects(release(client({ token: 't', fetch }), { conceptId: '24757256', files: FILES, generated: GENERATED }), /no "Snapshot taken/);
  assert.deepEqual(z.calls.map(c => c.method), ['GET']);
});

test('a new version keeps the metadata edited on Zenodo and changes only the snapshot fields', async () => {
  const { mergeMetadata } = await zenodo();
  const next = mergeMetadata(LATEST.metadata, GENERATED);
  assert.equal(next.title, LATEST.metadata.title);
  assert.deepEqual(next.related_identifiers, LATEST.metadata.related_identifiers);
  assert.deepEqual(next.creators, LATEST.metadata.creators);
  assert.equal(next.version, '2026.12.31');
  assert.equal(next.publication_date, '2026-12-31');
  assert.deepEqual(next.dates, GENERATED.dates);
  // Shaped for the deposit API: license as an id, no read-only fields.
  assert.equal(next.license, 'cc-by-4.0');
  assert.equal(next.upload_type, 'dataset');
  for (const k of ['doi', 'resource_type', 'custom']) assert.equal(next[k], undefined, k);
});

test('a release stops at a draft unless asked to publish', async () => {
  const { client, release } = await zenodo();
  const z = fakeZenodo();
  const api = client({ token: 't0k', fetch: z.fetch });
  const out = await release(api, { conceptId: '24757256', files: FILES, generated: GENERATED });

  assert.equal(out.published, null);
  assert.deepEqual(z.calls.map(c => `${c.method} ${c.url}`), [
    'GET /api/records/24757256/versions/latest',
    'POST /api/deposit/depositions/24757257/actions/newversion',
    'GET /api/deposit/depositions/99',
    'DELETE /api/deposit/depositions/99/files/f-old',
    'PUT /api/files/bucket-1/avg-data-2026.12.31.zip',
    'PUT /api/deposit/depositions/99',
  ]);
  // The public lookup carries no token; every write does.
  assert.equal(z.calls[0].auth, undefined);
  for (const c of z.calls.slice(1)) assert.equal(c.auth, 'Bearer t0k');
});

test('publish: true publishes the draft last', async () => {
  const { client, release } = await zenodo();
  const z = fakeZenodo();
  const out = await release(client({ token: 't', fetch: z.fetch }), {
    conceptId: '24757256', files: FILES, generated: GENERATED, publish: true,
  });
  assert.equal(out.published.doi, '10.5281/zenodo.99');
  assert.equal(z.calls.at(-1).url, '/api/deposit/depositions/99/actions/publish');
});

test('an existing unfinished draft gives a clear message and uploads nothing', async () => {
  const { client, release } = await zenodo();
  const z = fakeZenodo({ newVersionStatus: 400 });
  await assert.rejects(
    release(client({ token: 't', fetch: z.fetch }), { conceptId: '24757256', files: FILES, generated: GENERATED }),
    /unpublished draft.*zenodo\.org\/me\/uploads/,
  );
  assert.ok(!z.calls.some(c => c.method === 'PUT' || c.method === 'DELETE'));
});

test('writes need a token', async () => {
  const { client } = await zenodo();
  const z = fakeZenodo();
  await assert.rejects(client({ fetch: z.fetch }).newVersion(24757257), /ZENODO_TOKEN is not set/);
  assert.equal(z.calls.length, 0);
});

test('a note about an earlier version never carries over, and the new one must name the version it follows', async () => {
  const { mergeMetadata } = await zenodo();
  const current = { ...LATEST.metadata, version: '2026.12.19.2', notes: '<p>Changes from version 2026.12.19.1: old.</p>' };
  assert.equal(mergeMetadata(current, GENERATED).notes, undefined);
  const note = '<p>Changes from version 2026.12.19.2: new.</p>';
  assert.equal(mergeMetadata(current, { ...GENERATED, notes: note }).notes, note);
  assert.equal(mergeMetadata({ ...current, version: '2026.12.20' }, { ...GENERATED, notes: note }).notes, undefined, 'written for another version');
});

test('sources new to the dataset join the related works already on Zenodo', async () => {
  const { mergeMetadata } = await zenodo();
  const dhs = { identifier: 'https://ohss.dhs.gov/x', relation: 'isDerivedFrom', resource_type: 'dataset' };
  const site = { identifier: 'https://www.americanvisaguide.com/data', relation: 'isSupplementTo' };
  const next = mergeMetadata(LATEST.metadata, { ...GENERATED, related_identifiers: [site, dhs] });
  assert.deepEqual(next.related_identifiers, [...LATEST.metadata.related_identifiers, dhs]);
});

test('recording a release saves its DOI and its published date, and nothing else', async () => {
  const { recordVersion } = await zenodo();
  const before = '{\n  "doi": "10.5281/zenodo.1",\n  "published": "2026-12-30",\n  "concept_doi": "10.5281/zenodo.0"\n}\n';
  assert.equal(recordVersion(before, { doi: '10.5281/zenodo.2', published: '2027-01-06' }),
    '{\n  "doi": "10.5281/zenodo.2",\n  "published": "2027-01-06",\n  "concept_doi": "10.5281/zenodo.0"\n}\n');
  assert.throws(() => recordVersion(before, { doi: '10.5281/zenodo.2', published: undefined }), /published date/);
});
