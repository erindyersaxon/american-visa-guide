const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

// Rethink Sans ships ligatures that turn "(4)" into a circled digit. The
// self-hosted copies keep only fi and fl; this re-checks the files.
test('Rethink Sans substitutes nothing but fi and fl', (t) => {
  const py = `
import sys
from fontTools.ttLib import TTFont
for fn in sys.argv[1:]:
    g = TTFont(fn)['GSUB'].table
    for fr in g.FeatureList.FeatureRecord:
        if fr.FeatureTag not in ('liga', 'clig', 'dlig', 'calt'): continue
        for i in fr.Feature.LookupListIndex:
            for st in g.LookupList.Lookup[i].SubTable:
                st = getattr(st, 'ExtSubTable', st)
                for first, ligs in getattr(st, 'ligatures', {}).items():
                    for l in ligs: print(fn.split('/')[-1], first, *l.Component)
`;
  const dir = path.join(__dirname, '..', 'public', 'fonts');
  let out;
  try {
    out = execFileSync('python3', ['-c', py, ...['normal', 'italic']
      .map((s) => path.join(dir, `rethink-sans-latin-wght-${s}.woff2`))], { encoding: 'utf8' });
  } catch (e) {
    t.skip('python3 with fontTools and brotli is not available');
    return;
  }
  const subs = out.trim().split('\n').map((l) => l.split(' ').slice(1).join(' ')).sort();
  assert.deepEqual([...new Set(subs)], ['f i', 'f l']);
});
