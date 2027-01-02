// A roundup draft written with --out leaves the news queue alone, because the
// queue is committed to a public repository and a draft is not approved yet.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawnSync } = require('node:child_process');

test('--out writes the draft to a file and does not touch the queue', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'digest-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const at = (f) => path.join(root, f);
  for (const d of ['scripts/news', 'scripts/reddit']) fs.cpSync(d, at(d), { recursive: true, filter: (f) => path.basename(f) !== 'out' });
  fs.mkdirSync(at('data'));
  fs.writeFileSync(at('data/news-queue.json'), '{ "items": [] }');
  const post = { id: '1', subreddit: 'K1VisaInfo', author: 'zz_poster', title: 'London K-1 interview letter', selftext: 'My interview is in March.',
    created: '2027-01-12', num_comments: 1, permalink: 'https://www.reddit.com/r/K1VisaInfo/comments/1/x/',
    comments: [{ author: 'zz_commenter', created: '2027-01-13', body: 'Got my interview letter too' }] };
  fs.writeFileSync(at('run.json'), JSON.stringify({ generated: '2027-01-15T12:00:00Z', since: '2027-01-08', posts: [post] }));

  const out = spawnSync('node', [at('scripts/reddit/digest.mjs'), at('run.json'), '--out', at('draft.json')], { encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(fs.readFileSync(at('data/news-queue.json'), 'utf8'), '{ "items": [] }');
  const draft = fs.readFileSync(at('draft.json'), 'utf8');
  assert.deepEqual(JSON.parse(draft).period, { from: '2027-01-08', to: '2027-01-15' });
  assert.ok(JSON.parse(draft).points.length && JSON.parse(draft).sources.length);
  assert.doesNotMatch(draft, /zz_|author/);
});
