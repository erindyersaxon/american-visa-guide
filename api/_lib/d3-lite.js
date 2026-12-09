// The few d3-array functions the dashboard calculations use, so the server
// needs no extra package. Each follows d3's rules: values that are null,
// undefined or not a number are skipped.

const nums = (arr, f) => {
  const out = []
  arr.forEach((d, i) => {
    const v = f ? f(d, i, arr) : d
    if (v != null && !Number.isNaN(+v)) out.push(+v)
  })
  return out
}

export const ascending = (a, b) =>
  a == null || b == null ? NaN : a < b ? -1 : a > b ? 1 : a >= b ? 0 : NaN

export const sum = (arr, f) => nums(arr, f).reduce((s, v) => s + v, 0)

export function quantileSorted(arr, p, f) {
  const v = f ? arr.map(f) : arr
  const n = v.length
  if (!n) return undefined
  if (p <= 0 || n < 2) return +v[0]
  if (p >= 1) return +v[n - 1]
  const i = (n - 1) * p, lo = Math.floor(i)
  return +v[lo] + (+v[lo + 1] - +v[lo]) * (i - lo)
}

export function median(arr, f) {
  const v = nums(arr, f).sort((a, b) => a - b)
  return v.length ? quantileSorted(v, 0.5) : undefined
}

export function groups(arr, key) {
  const m = new Map()
  arr.forEach((d, i) => {
    const k = key(d, i, arr)
    if (!m.has(k)) m.set(k, [])
    m.get(k).push(d)
  })
  return [...m]
}

export default { ascending, sum, quantileSorted, median, groups }
