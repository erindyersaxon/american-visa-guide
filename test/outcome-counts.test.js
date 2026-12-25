// Live outcome counts on /guide/interview/experiences (public/js/outcome-counts.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const src = readFileSync(new URL('../public/js/outcome-counts.js', import.meta.url), 'utf8')
const html = readFileSync(new URL('../public/guide/interview/experiences.html', import.meta.url), 'utf8')
const sandbox = { module: { exports: {} }, Intl, Date, Number, String }
vm.runInNewContext(src, sandbox)
const { KEYS, view } = sandbox.module.exports

const data = (over = {}, at = '2026-12-31T23:30:00Z') => ({
  meta: { last_updated: at },
  outcomes: { approved: 180, cleared: 12, not_approved: 4, visa_pause: 2, denied: 2, public_charge: 1, travel_ban: 1, total: 202, approval_pct: 95, ...over },
})

test('gives every count and the London date', () => {
  const v = view(data())
  assert.equal(v.counts.approved, 180)
  assert.equal(v.counts.total, 202)
  assert.equal(v.iso, '2026-12-31')
  assert.equal(v.label, '31 December 2026')
  assert.equal(view(data({}, '2026-06-30T23:30:00Z')).label, '1 July 2026')
})

test('keeps the dated numbers when the response is not whole', () => {
  for (const bad of [null, {}, { outcomes: data().outcomes }, data({ denied: undefined }), data({ approved: '180' }), data({ total: 203 }), data({}, 'nonsense')]) {
    assert.equal(view(bad), null)
  }
})

test('the page lists every outcome, and its dated numbers add up', () => {
  const on = Object.fromEntries([...html.matchAll(/data-outcome="(\w+)">(\d+)</g)].map(m => [m[1], Number(m[2])]))
  assert.deepEqual(Object.keys(on).sort(), [...KEYS, 'total'].sort())
  assert.equal(KEYS.reduce((sum, k) => sum + on[k], 0), on.total)
  assert.match(html, /<time data-outcomes-asof datetime="\d{4}-\d{2}-\d{2}">/)
})
