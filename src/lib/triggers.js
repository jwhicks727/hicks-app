// ============================================
// triggers.js -- what might be setting her pain off, found in her own notes
// ============================================
// Runs on the phone (in a worker, src/lib/triggerWorker.js), from the keeper's own entries
// only; nothing is sent anywhere and nothing reaches Claude. Pure, so tests/triggers.test.mjs
// runs it in Node on made-up notes, including notes built to fool it.
//
// A diary can only suggest; a test (src/lib/feelTests.js) is what confirms. So the finder is
// built to raise as few false alarms as it can, and says "worth testing", never "this is it":
//  1. Each pain reading is measured against her usual: the median of her readings in the seven
//     days either side (not that day), and how that part of the day usually runs (an average).
//  2. Every food on three days or more, every food family (src/lib/foodFamilies.js), the
//     ingredients of a Kitchen recipe she ate, and habits worked out from the times (eating late,
//     a late first meal, six hours without food) or tapped (slept badly, a stressful day, her
//     period) is looked at within hours, the next day and two days later. A reading in the six
//     hours after she took something for the pain is left out: the medicine hides what food did.
//  3. Significance comes from rotating her food calendar against her pain calendar (a circular
//     shift), never from shuffling days: pain comes in flares and food in leftovers, and shuffling
//     breaks those streaks apart and makes a coincidence look rare. The rotations keep them whole.
//     The bar is raised for how many things were compared (Benjamini-Hochberg).
//  4. A run of leftovers is one occasion: "watching" needs three separate occasions, "worth
//     testing" five.
//  5. Notice, then confirm: the first time something clears the "watching" bar, its date is kept
//     (`noticed`). It becomes an alert only once it has held up on its own in the new days since,
//     at least three weeks and three new occasions later, against a stricter bar, after six weeks of
//     notes; it must also hold in both halves of her notes and when everything is weighed at once.
//     Checking again every day can't add up to a false alarm this way: a fluke has to repeat itself
//     in new days. (Tested on notes with flares and leftovers, re-checked weekly for four months.)
//  6. Coming back to a food after a week or more without it, the kind of pain and where it is,
//     and how much she had, are told as reasons; they never make an alert on their own.
import { keyOf, hourAt, partOf, PARTS, tally, shortDay, clockAt, instantFor, dayAt, tidy, shown } from './feel.js'
import { addDays, diffDays } from './cal/dates.js'
import { familiesOf, familyKey, isFamily, familyOf } from './foodFamilies.js'

const H = 36e5, DAY = 864e5

export const WINDOWS = [
  { key: 'soon', lo: 0.25, hi: 6, when: 'within a few hours' },
  { key: 'next', lo: 6, hi: 30, when: 'the next day' },
  { key: 'later', lo: 30, hi: 54, when: 'two days later' },
]
export const NEED = { days: 14, readings: 30 } // before it looks at all ("watching")
export const ALERT = { days: 42, settle: 21, fresh: 3 } // an alert: six weeks of notes, and noticed three weeks and three occasions ago
export const RULES = {
  minDays: 3, minA: 3, minB: 5, maxCands: 80, shifts: 48,
  noticeQ: 0.25, watchQ: 0.05, watchEffect: 0.8, watchEpisodes: 3,
  likelyQ: 0.1, likelyEffect: 1.0, likelyEpisodes: 5, baselineDays: 7,
  breakDays: 7, spike: 1.5, maskHours: 6,
}
export const HABITS = {
  '@late': { label: 'Eating late', note: 'after 8:30 pm', after: 'eating late' },
  '@skip': { label: 'A late first meal', note: 'nothing written before 11', after: 'a late first meal' },
  '@gap': { label: 'A long stretch without food', note: 'six hours or more', after: 'a long stretch without food' },
  '@sleep': { label: 'A bad night’s sleep', note: 'when you tap Slept badly', after: 'a bad night’s sleep' },
  '@stress': { label: 'A stressful day', note: 'when you tap A stressful day', after: 'a stressful day' },
  '@period': { label: 'Your period', note: 'when you tap My period', after: 'your period' },
}
const TAG_HABITS = { sleep: '@sleep', stress: '@stress', period: '@period' }
const habit = (k) => HABITS[k] || null

// ---- Small numbers ------------------------------------------------------------------------

export function median(a) {
  if (!a.length) return null
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)) }
const r1 = (x) => Math.round(x * 10) / 10

function mulberry32(seed) {
  let s = seed >>> 0
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** The normal curve's upper tail: P(Z ≥ z). */
export function upperTail(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x)
  const erfc = t * Math.exp(-x * x) * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))))
  return z >= 0 ? erfc / 2 : 1 - erfc / 2
}

/**
 * Two-sided studentized permutation test of a difference in means (Welch's t as the statistic).
 * Kept for small, separate comparisons; the finder itself rotates calendars (`rotationZ`).
 */
export function permTest(A, B, seed = 1, { max = 20000, stopAt = 20 } = {}) {
  const pool = [...A, ...B], n = pool.length
  const small = A.length <= B.length ? A : B, k = small.length, m = n - k
  if (k < 2 || m < 2) return { p: 1, perms: 0 }
  let S = 0, Q = 0
  for (const v of pool) { S += v; Q += v * v }
  const tOf = (s, q) => {
    const ma = s / k, mb = (S - s) / m
    const va = Math.max(0, (q - k * ma * ma) / (k - 1)), vb = Math.max(0, (Q - q - m * mb * mb) / (m - 1))
    const se = Math.sqrt(va / k + vb / m), d = Math.abs(ma - mb)
    return se > 1e-9 ? d / se : d > 1e-9 ? Infinity : 0
  }
  let s0 = 0, q0 = 0
  for (const v of small) { s0 += v; q0 += v * v }
  const obs = tOf(s0, q0) * (1 - 1e-9)
  const rnd = mulberry32(seed), idx = pool.slice()
  let hits = 0, perms = 0
  while (perms < max && hits < stopAt) {
    for (let b = 0; b < 250 && perms < max; b++, perms++) {
      let s = 0, q = 0
      for (let i = 0; i < k; i++) { const j = i + Math.floor(rnd() * (n - i)); const tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp; s += idx[i]; q += idx[i] * idx[i] }
      if (tOf(s, q) >= obs) hits++
    }
  }
  return { p: (hits + 1) / (perms + 1), perms }
}

/** Benjamini-Hochberg: each p made into a q that allows for how many were compared. */
export function bh(ps) {
  const m = ps.length, order = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), q = new Array(m)
  let min = 1
  for (let r = m; r >= 1; r--) { const [p, i] = order[r - 1]; min = Math.min(min, (p * m) / r); q[i] = min }
  return q
}

const LF = [0]
function logFact(n) { for (let i = LF.length; i <= n; i++) LF[i] = LF[i - 1] + Math.log(i); return LF[n] }
const logChoose = (n, k) => logFact(n) - logFact(k) - logFact(n - k)
/** P(X ≥ k) for X ~ Binomial(m, p). */
export function binomTail(m, k, p) {
  if (k <= 0) return 1
  if (p <= 0) return 0
  let s = 0
  for (let i = k; i <= m; i++) s += Math.exp(logChoose(m, i) + i * Math.log(p) + (m - i) * Math.log(1 - p))
  return Math.min(1, s)
}
/** One-sided Fisher exact: P(at least `a` of the exposed have it), given the table's totals. */
export function fisherMore(a, b, c, d) {
  const N = a + b + c + d, K = a + c, n = a + b
  let s = 0
  for (let x = a; x <= Math.min(K, n); x++) s += Math.exp(logChoose(K, x) + logChoose(N - K, n - x) - logChoose(N, n))
  return Math.min(1, s)
}
/** The z for a two-sided p (rational approximation, good to about 0.001). */
export function zFor(p) {
  const q = Math.min(0.5, Math.max(1e-12, p / 2)), t = Math.sqrt(-2 * Math.log(q))
  return t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t)
}

/** Solve (A)x = b by elimination with pivoting; A is small (a column a food). */
export function solve(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c++) {
    let piv = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r
    if (Math.abs(M[piv][c]) < 1e-12) continue
    ;[M[c], M[piv]] = [M[piv], M[c]]
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = M[r][c] / M[c][c]
      if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]
    }
  }
  return M.map((row, i) => (Math.abs(row[i]) < 1e-12 ? 0 : row[n] / row[i]))
}

/** Is there a value in sorted `arr` within [a, b]? With a period, the line is a loop (for a rotation). */
function anyIn(arr, a, b, period) {
  const n = arr.length
  if (!n) return false
  const hit = (lo, hi) => {
    let x = 0, y = n
    while (x < y) { const m = (x + y) >> 1; if (arr[m] < lo) x = m + 1; else y = m }
    return x < n && arr[x] <= hi
  }
  if (!period) return hit(a, b)
  if (b - a >= period) return true
  const a2 = ((a % period) + period) % period, b2 = a2 + (b - a)
  return b2 < period ? hit(a2, b2) : hit(a2, period) || hit(0, b2 - period)
}

/** Runs of days with something, a day's gap allowed (leftovers, or one skipped day, are one occasion). */
export function episodes(dayIdx) {
  const d = [...new Set(dayIdx)].sort((a, b) => a - b), out = []
  for (const x of d) {
    const last = out[out.length - 1]
    if (last && x - last.end <= 2) last.end = x
    else out.push({ start: x, end: x })
  }
  return out
}

// ---- Her notes, made ready ----------------------------------------------------------------

/**
 * Readings with her usual worked out; meals with what was in them (a recipe's ingredients and the
 * foods' families too); habits added as if eaten. `recipes` maps a dish's key to its ingredients.
 */
export function prepare(entries, now = Date.now(), recipes = {}) {
  const since = now - 365 * DAY
  const list = entries.map((e) => ({ ...e, t: Date.parse(e.at) })).filter((e) => Number.isFinite(e.t) && e.t >= since && e.t <= now + H).sort((a, b) => a.t - b.t)
  // Pain medicine hides what food did: readings in the hours after it are left out
  const meds = list.filter((e) => (e.tags || []).includes('meds')).map((e) => e.t)
  const masked = (t) => meds.some((m) => t > m && t <= m + RULES.maskHours * H)
  const R = list.filter((e) => e.pain != null && !masked(e.t)).map((e) => ({ t: e.t, day: e.on_date || dayAt(e.t), hour: hourAt(e.t), pain: e.pain, part: partOf(hourAt(e.t)) }))
  const overall = median(R.map((r) => r.pain)) ?? 0
  let lo = 0, hi = 0
  for (const r of R) {
    while (R[lo].t < r.t - RULES.baselineDays * DAY) lo++
    while (hi < R.length && R[hi].t <= r.t + RULES.baselineDays * DAY) hi++
    const vals = []
    for (let j = lo; j < hi; j++) if (R[j].day !== r.day) vals.push(R[j].pain)
    r.usualDays = vals.length >= 3 ? median(vals) : overall
  }
  // How that part of the day runs against it: an average, so readings at one time of day (a dinner food is only ever followed
  // by evening ones) are never off by the half point a median of whole numbers can land on
  const offset = {}
  for (const p of PARTS) { const d = R.filter((r) => r.part === p).map((r) => r.pain - r.usualDays); offset[p] = d.length >= 5 ? mean(d) : 0 }
  for (const r of R) { r.usual = r.usualDays + offset[r.part]; r.res = r.pain - r.usual }

  // Meals: what was in each, once, with its recipe's ingredients and its families; how much, where she said
  const labels = new Map(), fromRecipe = new Map(), members = new Map()
  const label = (k, l) => { if (!labels.has(k)) labels.set(k, shown(l)) }
  const meals = []
  for (const e of list) {
    if (!(e.foods || []).length) continue
    const keys = new Set(), portion = {}
    const add = (k, l, via) => {
      if (!k) return
      keys.add(k); label(k, l)
      for (const fam of familiesOf(l)) {
        const fk = familyKey(fam); keys.add(fk)
        if (!members.has(fk)) members.set(fk, new Map())
        members.get(fk).set(shown(l), (members.get(fk).get(shown(l)) || 0) + 1)
      }
      if (via) { if (!fromRecipe.has(k)) fromRecipe.set(k, new Set()); fromRecipe.get(k).add(via) }
    }
    for (const f of e.foods) {
      const k = keyOf(f)
      add(k, f)
      const amount = e.portions && e.portions[f]
      if (amount === 'little' || amount === 'lot') portion[k] = amount
      for (const ing of recipes[k] || []) add(keyOf(ing), ing, shown(f))
    }
    meals.push({ t: e.t, day: e.on_date || dayAt(e.t), hour: hourAt(e.t), keys, portion })
  }
  const foodDays = new Set(meals.map((m) => m.day))
  // Habits: from the times she wrote, and from what she tapped
  const byDay = new Map()
  for (const m of meals) { if (!byDay.has(m.day)) byDay.set(m.day, []); byDay.get(m.day).push(m) }
  const extra = []
  for (const [day, ms] of byDay) {
    for (const m of ms) if (m.hour >= 20.5 || m.hour < 3) m.keys.add('@late')
    if (ms.length >= 2 && ms[0].hour >= 11 && ms[0].hour < 20) extra.push({ t: Date.parse(instantFor(day, '11:00')), day, hour: 11, keys: new Set(['@skip']), portion: {} })
    for (let i = 1; i < ms.length; i++) if (ms[i].t - ms[i - 1].t >= 6 * H && ms[i - 1].hour >= 7 && ms[i].hour <= 22) ms[i].keys.add('@gap')
  }
  for (const m of meals) m.real = true
  const events = [...meals, ...extra]
  for (const e of list) for (const tag of e.tags || []) if (TAG_HABITS[tag]) events.push({ t: e.t, day: e.on_date || dayAt(e.t), hour: hourAt(e.t), keys: new Set([TAG_HABITS[tag]]), portion: {} })
  events.sort((a, b) => a.t - b.t)
  const symptoms = list.filter((e) => (e.pain != null && !masked(e.t)) || (e.words || []).length || (e.body || []).length).map((e) => ({ t: e.t, terms: [...new Set([...(e.words || []).map((w) => 'w:' + keyOf(w)), ...(e.body || []).map((w) => 'b:' + keyOf(w))])].filter((x) => x.length > 2) }))

  // Day numbers and hours from the first day, so a calendar can be rotated against another
  const allDays = [...R.map((r) => r.day), ...events.map((m) => m.day)].sort()
  const day0 = allDays[0] || dayAt(now)
  const idx = (d) => diffDays(day0, d)
  for (const r of R) { r.d = idx(r.day); r.h = r.d * 24 + r.hour }
  for (const m of events) { m.d = idx(m.day); m.h = m.d * 24 + m.hour }
  const span = allDays.length ? idx(allDays[allDays.length - 1]) + 1 : 0
  return { list, R, meals: events.filter((m) => m.real), events, foodDays, symptoms, overall, labels, fromRecipe, members, day0, idx, span }
}

/** What was eaten in a window before an instant (null when no food at all was written then). */
function eatenBefore(P, t, lo, hi) {
  const from = t - hi * H, to = t - lo * H
  const inWindow = (list) => {
    let a = 0, b = list.length
    while (a < b) { const m = (a + b) >> 1; if (list[m].t < from) a = m + 1; else b = m }
    const out = []
    for (let i = a; i < list.length && list[i].t <= to; i++) out.push(list[i])
    return out
  }
  if (!inWindow(P.meals).length) return null
  const keys = new Set()
  for (const m of inWindow(P.events)) for (const k of m.keys) keys.add(k)
  return keys
}

// ---- The finder -----------------------------------------------------------------------------

/**
 * Every pattern worth testing in her notes (and what helps), with why, and what it's still watching.
 * `noticed` is when each was first seen ({ id: 'yyyy-mm-dd' }); the answer carries the new one to keep.
 * { ready, need, alerts, checked, findings, watching, noticed, timing, avg, readings, days }
 */
export function findTriggers(entries, { now = Date.now(), noticed = {}, confirmed = {}, recipes = {} } = {}) {
  const P = prepare(entries, now, recipes)
  const { R, events } = P
  const today = dayAt(now)
  const days = new Set(R.map((r) => r.day))
  const base = {
    ready: false, need: { ...NEED, haveDays: days.size, haveReadings: R.length }, alerts: { days: ALERT.days, haveDays: days.size },
    checked: { pain: 0, returns: 0 }, findings: [], watching: [], noticed: {}, confirmed: {}, timing: timing(R),
    avg: R.length ? r1(mean(R.map((r) => r.pain))) : null, readings: R.length, days: days.size,
  }
  if (days.size < NEED.days || R.length < NEED.readings) return { ...base, noticed: { ...noticed }, confirmed: { ...confirmed } }

  const labelOf = (k) => (habit(k) ? habit(k).label : isFamily(k) ? familyOf(k).label : P.labels.get(k) || k)
  // What to look at: anything on three days or more, the most often first
  const daysOf = new Map()
  for (const m of events) for (const k of m.keys) { if (!daysOf.has(k)) daysOf.set(k, new Set()); daysOf.get(k).add(m.d) }
  const cands = [...daysOf.entries()].filter(([, d]) => d.size >= RULES.minDays).sort((a, b) => b[1].size - a[1].size).slice(0, RULES.maxCands).map(([k]) => k)
  const hours = new Map(cands.map((k) => [k, Float64Array.from(events.filter((m) => m.keys.has(k)).map((m) => m.h)).sort()]))
  const mealHours = Float64Array.from(P.meals.map((m) => m.h)).sort()
  const occasions = new Map(cands.map((k) => [k, episodes([...daysOf.get(k)])]))

  // The rotations: her food calendar slid along her pain calendar by whole days, keeping every streak
  const L = P.span, period = L * 24
  const minShift = L >= 42 ? 7 : 3
  // Never a whole number of weeks: a weekly routine (Friday pizza) would line up with itself again
  const all = []
  for (let s = minShift; s <= L - minShift; s++) if (s % 7) all.push(s)
  const step = Math.max(1, all.length / RULES.shifts)
  const shifts = [0]
  for (let i = 0; i < all.length && shifts.length <= RULES.shifts; i += step) shifts.push(all[Math.floor(i)])
  const canRotate = shifts.length >= 13
  // Which readings had any food written in each window, at each rotation (the same for every food)
  const elig = WINDOWS.map((w) => shifts.map((s) => Uint8Array.from(R, (r) => (anyIn(mealHours, r.h - s * 24 - w.hi, r.h - s * 24 - w.lo, s ? period : 0) ? 1 : 0))))
  const sumA = new Float64Array(L), nA = new Uint16Array(L), sumB = new Float64Array(L), nB = new Uint16Array(L)
  /** The day-level difference: pain against her usual on days after it, less on days without, at one rotation. */
  function stat(k, wi, si, keep = null) {
    const w = WINDOWS[wi], s = shifts[si], arr = hours.get(k), el = elig[wi][si]
    sumA.fill(0); nA.fill(0); sumB.fill(0); nB.fill(0)
    for (let i = 0; i < R.length; i++) {
      if (!el[i] || (keep && !keep(R[i]))) continue
      const r = R[i]
      if (anyIn(arr, r.h - s * 24 - w.hi, r.h - s * 24 - w.lo, s ? period : 0)) { sumA[r.d] += r.res; nA[r.d]++ } else { sumB[r.d] += r.res; nB[r.d]++ }
    }
    let a = 0, an = 0, b = 0, bn = 0
    for (let d = 0; d < L; d++) { if (nA[d]) { a += sumA[d] / nA[d]; an++ } if (nB[d]) { b += sumB[d] / nB[d]; bn++ } }
    if (an < RULES.minA || bn < RULES.minB) return null
    return { effect: a / an - b / bn, meanA: a / an, meanB: b / bn, a: an, b: bn }
  }
  /** How unusual the real alignment is among the rotations: a z, and its p (two-sided, or one way). */
  function rotationZ(k, wi, keep = null, dir = 0) {
    const obs = stat(k, wi, 0, keep)
    if (!obs || !canRotate) return obs && { ...obs, z: 0, p: 1 }
    const nulls = []
    for (let si = 1; si < shifts.length; si++) { const x = stat(k, wi, si, keep); if (x) nulls.push(x.effect) }
    if (nulls.length < 12) return { ...obs, z: 0, p: 1 }
    // Against the typical rotation (median, and the spread of the middle), so the few that happen to line a
    // repeating food up with itself again can't swamp the rest
    const mid = median(nulls), spread = 1.4826 * median(nulls.map((x) => Math.abs(x - mid)))
    const z = (obs.effect - mid) / Math.max(0.15, spread, 0.5 * sd(nulls))
    return { ...obs, z, p: dir ? upperTail(dir * z) : 2 * upperTail(Math.abs(z)) }
  }

  // ---- 1. Pain against her usual, at each delay -----------------------------------------
  const tests = []
  for (const k of cands) {
    WINDOWS.forEach((w, wi) => {
      const t = rotationZ(k, wi)
      if (t) tests.push({ k, w: w.key, wi, ...t })
    })
  }
  const q = bh(tests.map((t) => t.p))
  tests.forEach((t, i) => { t.q = q[i] })

  // ---- Everything weighed at once, at each delay (separates foods eaten together) -------------
  const expo = WINDOWS.map((w) => R.map((r) => eatenBefore(P, r.t, w.lo, w.hi)))
  const adjusted = WINDOWS.map((w, wi) => ridge(R, expo[wi], [...new Set(tests.filter((t) => t.wi === wi).map((t) => t.k))]))

  // ---- 2. Coming back to a food after a week or more without it (a reason, never an alert alone) ----
  const returns = findReturns(P, cands.filter((k) => !habit(k) && !isFamily(k)), daysOf)

  // ---- Put together, one card a food, family or habit -------------------------------------------------
  const out = []
  for (const k of new Set([...tests.map((t) => t.k), ...returns.tests.map((t) => t.k)])) {
    for (const dir of [+1, -1]) { const f = describe(k, dir); if (f) out.push(f) }
  }
  function describe(k, dir) {
    const mine = tests.filter((t) => t.k === k)
    const pain = mine.filter((t) => Math.sign(t.effect) === dir).sort((a, b) => a.q - b.q || Math.abs(b.effect) - Math.abs(a.effect))[0] || null
    const ret = dir > 0 ? returns.tests.find((t) => t.k === k) || null : null
    const occ = occasions.get(k) || []
    const id = `${habit(k) ? 'habit' : isFamily(k) ? 'family' : 'food'}:${k}:${dir > 0 ? 'up' : 'down'}`
    // The food most often eaten with it: can the two be told apart?
    const wi = pain ? pain.wi : 1
    const partner = habit(k) || isFamily(k) ? null : partnerOf(k, daysOf, cands)
    const split = partner ? apart(R, expo[wi], k, partner.k) : null
    const size = pain ? Math.abs(pain.effect) : RULES.spike
    const together = Boolean(split && split.kOnly.n < 2 && split.pOnly.n < 2)
    const cleared = Boolean(split && split.kOnly.n >= 3 && dir * split.kOnly.effect < 0.4 * size && (split.pOnly.n < 2 || dir * split.pOnly.effect >= 0.6 * size))
    if (cleared) return null
    // Noticed starts the clock (said nowhere); watching is shown, as not sure; likely is an alert
    const big = Boolean(pain && Math.abs(pain.effect) >= RULES.watchEffect && occ.length >= RULES.watchEpisodes)
    const noticePain = big && pain.q <= RULES.noticeQ
    const watchPain = big && pain.q <= RULES.watchQ
    const watchRet = Boolean(ret && ret.q <= RULES.watchQ && ret.spikes >= 3)
    if (!noticePain && !watchRet) return null
    if (dir < 0 && !pain) return null
    // Notice, then confirm in the days since
    const since = noticed[id] || today
    const sinceIdx = P.idx(since)
    const settled = diffDays(since, today) >= ALERT.settle
    const fresh = occ.filter((o) => o.start >= sinceIdx).length
    let confirm = null
    if (pain && settled && fresh >= ALERT.fresh) {
      const c = rotationZ(k, pain.wi, (r) => r.d >= sinceIdx, dir)
      if (c) confirm = { effect: r1(c.effect), p: c.p, ok: dir * c.effect >= 0.5 * Math.abs(pain.effect) && c.p <= 0.05 }
    }
    const adj = pain ? adjusted[pain.wi].get(k) ?? null : null
    const holds = together || (adj != null && Math.sign(adj) === dir && Math.abs(adj) >= 0.4 * Math.abs(pain.effect))
    const halvesOf = pain ? halves(k, pain.wi, dir) : null
    // Once confirmed, it stays an alert while the evidence still stands (no flicker from one week to the next)
    const kept = Boolean(confirmed[id] && noticePain && days.size >= ALERT.days)
    const likely = kept || Boolean(noticePain && pain.q <= RULES.likelyQ && Math.abs(pain.effect) >= RULES.likelyEffect && occ.length >= RULES.likelyEpisodes &&
      halvesOf && halvesOf.holds && holds && days.size >= ALERT.days && confirm && confirm.ok)
    const kinds = dir > 0 && pain ? kindsOf(P, k) : []
    return {
      id, key: k, label: labelOf(k), kind: habit(k) ? 'habit' : isFamily(k) ? 'family' : 'food', direction: dir > 0 ? 'trigger' : 'helper',
      tier: likely ? 'likely' : watchPain || watchRet ? 'watching' : 'quiet', sure: likely ? (pain.q <= 0.001 && confirm.p <= 0.01 ? 'Strong' : 'Likely') : 'Watching',
      q: pain ? pain.q : ret.q, occasions: occ.length, noticed: since, confirmedOn: likely ? confirmed[id] || today : null,
      confirm: { since, settled, daysLeft: Math.max(0, ALERT.settle - diffDays(since, today)), fresh, needFresh: Math.max(0, ALERT.fresh - fresh), alertDaysLeft: Math.max(0, ALERT.days - days.size), ...(confirm || {}) },
      pain: pain && { window: pain.w, effect: r1(pain.effect), p: pain.p, q: pain.q, a: pain.a, b: pain.b, meanA: r1(pain.meanA), meanB: r1(pain.meanB),
        halves: halvesOf, adj: adj == null ? null : r1(adj), others: mine.filter((t) => t !== pain).map((t) => ({ window: t.w, effect: r1(t.effect), p: t.p })),
        dose: doseOf(R, P, k, pain.wi) },
      partner: partner && { key: partner.k, label: labelOf(partner.k), share: partner.share, kOnly: split.kOnly, pOnly: split.pOnly },
      returns: ret && { m: ret.m, spikes: ret.spikes, p0: ret.p0, rate: ret.rate, others: ret.others, p: ret.p, q: ret.q, story: ret.story },
      kinds, together, pair: together ? [labelOf(k), labelOf(partner.k)] : null,
      members: isFamily(k) ? [...(P.members.get(k) || new Map()).entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([l]) => l) : null,
      recipes: P.fromRecipe.has(k) ? [...P.fromRecipe.get(k)].slice(0, 3) : null,
    }
  }
  /** The effect in the first half of her notes and the second: a real one holds in both. */
  function halves(k, wi, dir) {
    const ds = [...days].sort()
    if (ds.length < 8) return null
    const cut = P.idx(ds[Math.floor(ds.length / 2)])
    const first = stat(k, wi, 0, (r) => r.d < cut), second = stat(k, wi, 0, (r) => r.d >= cut)
    const occ = occasions.get(k) || []
    const occIn = (lo, hi) => occ.filter((o) => o.start >= lo && o.start < hi).length
    const part = (x, lo, hi) => (x && x.a >= 2 && occIn(lo, hi) >= 2 ? { effect: r1(x.effect), from: ds.find((d) => P.idx(d) >= lo), to: [...ds].reverse().find((d) => P.idx(d) < hi) } : null)
    const f = part(first, -Infinity, cut), s = part(second, cut, Infinity)
    if (!f || !s) return { first: f, second: s, holds: false, known: false }
    const size = Math.abs(f.effect + s.effect) / 2
    return { first: f, second: s, known: true, holds: dir * f.effect >= 0.4 * size && dir * s.effect >= 0.4 * size && size > 0 }
  }
  // A pair never eaten apart is one finding, not two
  for (const f of [...out]) {
    if (!f.together || !out.includes(f)) continue
    const twin = out.find((g) => g !== f && g.together && g.key === f.partner.key && g.direction === f.direction)
    if (twin) out.splice(out.indexOf(f.q <= twin.q ? twin : f), 1)
  }
  // A family found only because one of its foods was: the food says it better
  for (const f of [...out]) {
    if (f.kind !== 'family' || !f.members || f.members.length > 1) continue
    if (out.some((g) => g.kind === 'food' && g.direction === f.direction && f.members.includes(g.label))) out.splice(out.indexOf(f), 1)
  }
  const checked = { pain: tests.length, returns: returns.tests.length }
  for (const f of out) f.lines = rationale(f, { checked, now })
  const rank = (f) => (f.tier === 'likely' ? 0 : 1)
  out.sort((a, b) => rank(a) - rank(b) || (a.direction === 'trigger' ? 0 : 1) - (b.direction === 'trigger' ? 0 : 1) || a.q - b.q)
  const keptNoticed = {}, keptConfirmed = {}
  for (const f of out) { keptNoticed[f.id] = f.noticed; if (f.confirmedOn) keptConfirmed[f.id] = f.confirmedOn }
  return { ...base, ready: true, checked, findings: out.filter((f) => f.tier === 'likely'), watching: out.filter((f) => f.tier === 'watching').slice(0, 8), noticed: keptNoticed, confirmed: keptConfirmed }
}

/** Every food at once against her pain (a ridge regression on readings): each one's own share. */
function ridge(R, expo, keys, lambda = 3) {
  const out = new Map()
  if (!keys.length) return out
  const idx = new Map(keys.map((k, i) => [k, i])), p = keys.length
  const rows = []
  for (let i = 0; i < R.length; i++) { const s = expo[i]; if (s) rows.push({ y: R[i].res, x: [...s].map((k) => idx.get(k)).filter((j) => j != null) }) }
  const n = rows.length
  if (n < p + 5) return out
  const ybar = mean(rows.map((r) => r.y)), cnt = new Array(p).fill(0), XtX = keys.map(() => new Array(p).fill(0)), Xty = new Array(p).fill(0)
  for (const r of rows) for (const j of r.x) { cnt[j]++; Xty[j] += r.y; for (const l of r.x) XtX[j][l]++ }
  const m = cnt.map((c) => c / n)
  const A = XtX.map((row, j) => row.map((v, l) => v - n * m[j] * m[l] + (j === l ? lambda : 0)))
  const b = Xty.map((v, j) => v - cnt[j] * ybar)
  solve(A, b).forEach((beta, j) => out.set(keys[j], beta))
  return out
}

/** The food most often eaten on the same days as this one, when it's most of the time. */
function partnerOf(k, daysOf, cands) {
  const mine = daysOf.get(k)
  let best = null
  for (const j of cands) {
    if (j === k || habit(j) || isFamily(j)) continue
    const theirs = daysOf.get(j)
    let both = 0
    for (const d of mine) if (theirs.has(d)) both++
    const share = both / Math.min(mine.size, theirs.size), jac = both / (mine.size + theirs.size - both)
    if (share >= 0.6 && jac >= 0.3 && (!best || jac > best.jac)) best = { k: j, share: Math.round(share * 100) / 100, jac }
  }
  return best
}

/** Pain after one without the other, and the other without the one. */
function apart(R, expo, k, j) {
  const kOnly = [], jOnly = []
  for (let i = 0; i < R.length; i++) {
    const s = expo[i]
    if (!s) continue
    if (s.has(k) && !s.has(j)) kOnly.push(R[i].res)
    if (s.has(j) && !s.has(k)) jOnly.push(R[i].res)
  }
  return { kOnly: { n: kOnly.length, effect: kOnly.length ? r1(mean(kOnly)) : null }, pOnly: { n: jOnly.length, effect: jOnly.length ? r1(mean(jOnly)) : null } }
}

/** Pain after a little, a normal amount and a lot, where she said how much (two times or more each). */
function doseOf(R, P, k, wi) {
  const w = WINDOWS[wi], by = { little: [], normal: [], lot: [] }
  for (const r of R) {
    const from = r.t - w.hi * H, to = r.t - w.lo * H
    let most = null
    for (const m of P.meals) {
      if (m.t < from || m.t > to || !m.keys.has(k)) continue
      const p = m.portion[k] || 'normal'
      if (most == null || ['little', 'normal', 'lot'].indexOf(p) > ['little', 'normal', 'lot'].indexOf(most)) most = p
    }
    if (most) by[most].push(r.res)
  }
  const out = Object.entries(by).filter(([, v]) => v.length >= 2).map(([amount, v]) => ({ amount, n: v.length, effect: r1(mean(v)) }))
  return out.length >= 2 && out.some((x) => x.amount !== 'normal') ? out : null
}

/**
 * Coming back to a food after a week or more without it (while still writing what she ate on most of
 * those days): did pain rise above her usual in the two days after? Counted against how often that
 * happened after coming back to any other food.
 */
function findReturns(P, foods, daysOf) {
  const { R, meals, foodDays } = P
  const events = []
  for (const k of foods) {
    const ds = [...daysOf.get(k)].sort((a, b) => a - b)
    for (let i = 1; i < ds.length; i++) {
      const gap = ds[i] - ds[i - 1] - 1
      if (gap < RULES.breakDays) continue
      let written = 0
      for (let d = ds[i - 1] + 1; d < ds[i]; d++) if (foodDays.has(addDays(P.day0, d))) written++
      if (written < 0.6 * gap) continue
      const meal = meals.find((m) => m.d === ds[i] && m.keys.has(k))
      if (!meal) continue
      const after = R.filter((r) => r.t >= meal.t + 0.25 * H && r.t <= meal.t + 48 * H)
      if (!after.length) continue
      const perDay = new Map()
      for (const r of after) { const c = perDay.get(r.day) || []; c.push(r.res); perDay.set(r.day, c) }
      const post = Math.max(...[...perDay.values()].map(mean))
      const peak = after.reduce((a, b) => (b.pain > a.pain ? b : a))
      events.push({ k, day: meal.day, gap, t: meal.t, post, spike: post >= RULES.spike, peak: { pain: peak.pain, usual: r1(peak.usual), t: peak.t, day: peak.day } })
    }
  }
  const dayRes = new Map()
  for (const r of R) { const c = dayRes.get(r.day) || [0, 0]; c[0] += r.res; c[1]++; dayRes.set(r.day, c) }
  const oneDay = [...dayRes.values()].filter(([s, n]) => s / n >= RULES.spike).length / Math.max(1, dayRes.size)
  const dayRate = 1 - (1 - oneDay) ** 2
  const tests = []
  for (const k of new Set(events.map((e) => e.k))) {
    const mine = events.filter((e) => e.k === k), others = events.filter((e) => e.k !== k)
    if (mine.length < 2) continue
    const enough = others.length >= 10
    const rate = enough ? others.filter((e) => e.spike).length / others.length : dayRate
    const p0 = Math.min(0.95, Math.max(0.1, rate))
    const spikes = mine.filter((e) => e.spike).length
    const last = [...mine].reverse().find((e) => e.spike) || mine[mine.length - 1]
    tests.push({ k, m: mine.length, spikes, p0, p: binomTail(mine.length, spikes, p0), story: { gap: last.gap, day: last.day, t: last.t, spike: last.spike, peak: last.peak },
      others: enough ? { n: others.length, spikes: others.filter((e) => e.spike).length } : null, rate: Math.round(rate * 100) / 100 })
  }
  const q = bh(tests.map((t) => t.p))
  tests.forEach((t, i) => { t.q = q[i] })
  return { tests }
}

/** Which of her words for pain, and places, come more often in the day after a food than otherwise (told, never alerted on). */
function kindsOf(P, k) {
  const { symptoms } = P
  const counts = new Map()
  for (const s of symptoms) for (const term of s.terms) counts.set(term, (counts.get(term) || 0) + 1)
  const names = new Map()
  for (const e of P.list) {
    for (const w of e.words || []) names.set('w:' + keyOf(w), tidy(w))
    for (const b of e.body || []) names.set('b:' + keyOf(b), tidy(b))
  }
  const before = symptoms.map((s) => eatenBefore(P, s.t, 0.25, 30))
  const out = []
  for (const [term, n] of counts) {
    if (n < 5) continue
    let a = 0, b = 0, c = 0, d = 0
    symptoms.forEach((s, i) => { const e = before[i]; if (!e) return; const has = s.terms.includes(term); if (e.has(k)) { if (has) a++; else b++ } else if (has) c++; else d++ })
    if (a < 3 || a + b < 3 || c + d < 5) continue
    const rateA = a / (a + b), rateB = c / (c + d), p = fisherMore(a, b, c, d)
    if (p <= 0.01 && rateA >= 2 * rateB) out.push({ term, label: names.get(term) || term.slice(2), type: term[0] === 'w' ? 'word' : 'body', a, n: a + b, rateA, rateB, p })
  }
  return out.sort((x, y) => x.p - y.p).slice(0, 3)
}

/** When pain is hardest: her average by part of the day (three readings or more each). */
function timing(R) {
  return PARTS.map((p) => { const v = R.filter((r) => r.part === p).map((r) => r.pain); return { part: p, n: v.length, avg: v.length >= 3 ? r1(mean(v)) : null } })
}

// ---- Why, in words ------------------------------------------------------------------------------

const signed = (x) => (x > 0 ? `${x.toFixed(1)} above` : x < 0 ? `${Math.abs(x).toFixed(1)} below` : 'right at')
const plus = (x) => (x > 0 ? `+${x.toFixed(1)}` : x < 0 ? `−${Math.abs(x).toFixed(1)}` : '0')
const lower = (s) => (s && !/^[A-Z]{2}/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
const occasionsWord = (n) => `${n} separate ${n === 1 ? 'occasion' : 'occasions'}`
const shown2 = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const usualWords = (x) => (Math.abs(x) < 0.5 ? `your pain stayed near your usual (${plus(x)})` : `your pain ran ${signed(x)} your usual`)
const fmtUsual = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1))

/** The reasons for a finding, a sentence each, from its own numbers. */
export function rationale(f, { checked = {}, now = Date.now() } = {}) {
  const lines = []
  const fam = f.kind === 'family' ? familyOf(f.key) : null
  const who = f.kind === 'habit' ? HABITS[f.key].after : fam ? `you had ${fam.short}` : `you had ${lower(f.label)}`
  const p = f.pain
  if (p) {
    const lead = { soon: `In the few hours after ${who}`, next: `The day after ${who}`, later: `Two days after ${who}` }[p.window]
    lines.push(`${lead}, your pain ran ${signed(p.meanA)} your usual (on ${occasionsWord(f.occasions)}, ${days(p.a)} in all). Other days, ${signed(p.meanB)}.`)
    if (fam && f.members && f.members.length) lines.push(`In your notes that’s ${f.members.map(lower).join(', ')}. A family is a guess at what they share: testing one of them tells you more.`)
    if (f.recipes && f.recipes.length) lines.push(`That counts it inside recipes from the cookbook too (${f.recipes.join(', ')}).`)
    const other = p.others.filter((o) => Math.sign(o.effect) === Math.sign(p.effect)).sort((a, b) => a.p - b.p)[0]
    const when = WINDOWS.find((w) => w.key === p.window).when
    if (other && Math.abs(other.effect) >= 0.6 * Math.abs(p.effect) && other.p <= 0.1) lines.push(`It shows ${when} and ${WINDOWS.find((w) => w.key === other.window).when} too (${plus(other.effect)}).`)
    else if (p.others.length) lines.push(`It shows ${when}, not ${p.others.map((o) => WINDOWS.find((w) => w.key === o.window).when).join(' or ')} (${p.others.map((o) => plus(o.effect)).join(', ')}).`)
    if (p.halves && p.halves.known) {
      const h = p.halves
      lines.push(h.holds
        ? `It held in both halves of your notes: ${shortDay(h.first.from)} to ${shortDay(h.first.to)}, ${plus(h.first.effect)}; ${shortDay(h.second.from)} to ${shortDay(h.second.to)}, ${plus(h.second.effect)}. So it isn’t one bad week.`
        : `It isn’t steady yet: ${plus(h.first.effect)} in your earlier notes, ${plus(h.second.effect)} in the later ones.`)
    }
    if (f.partner) lines.push(partnerLine(f))
    if (p.adj != null && !f.together && !(f.partner && f.partner.kOnly.n < 2)) {
      lines.push(Math.sign(p.adj) === Math.sign(p.effect) && Math.abs(p.adj) >= 0.4 * Math.abs(p.effect)
        ? `Weighing everything you eat at once, it still stands out (${plus(p.adj)}).`
        : Math.abs(p.adj) < 0.15 ? 'Weighing everything you eat at once, almost none of it is its own: it belongs to something eaten alongside.' : `Weighing everything you eat at once, most of it belongs to something eaten alongside (${plus(p.adj)} on its own).`)
    }
    if (p.dose) {
      const word = { little: 'a little', normal: 'a normal amount', lot: 'a lot' }
      lines.push(`By how much you had: ${p.dose.map((x) => `${word[x.amount]}, ${plus(x.effect)} (${times(x.n)})`).join('; ')}.`)
    }
  } else if (f.partner) lines.push(partnerLine(f))
  const r = f.returns
  if (r && r.story) {
    const s = r.story, peakDay = s.peak.day === s.day ? 'that day' : s.peak.day === addDays(s.day, 1) ? 'the next day' : `on ${shortDay(s.peak.day)}`
    lines.push(s.spike
      ? `You hadn’t had ${lower(f.label)} for ${days(s.gap)} before ${shortDay(s.day)}. You had some at ${clockAt(s.t)}, and by ${clockAt(s.peak.t)} ${peakDay} your pain was ${s.peak.pain}, when your usual then was ${fmtUsual(s.peak.usual)}.`
      : `The last time you came back to ${lower(f.label)} after a break (${days(s.gap)}, ${shortDay(s.day)}), your pain stayed near your usual.`)
    lines.push(`Pain rose like that ${r.spikes} of the ${r.m} times you came back to it after a week or more without it; ${r.others ? `after coming back to other foods, ${r.others.spikes} of ${r.others.n} times` : `on an ordinary pair of days, about ${Math.round(r.rate * 100)}% of the time`}.`)
  }
  if (f.kinds && f.kinds.length) {
    const words = f.kinds.filter((k) => k.type === 'word'), places = f.kinds.filter((k) => k.type === 'body')
    const bit = (k) => `${lower(k.label)} (${k.a} of ${k.n} times, against ${Math.round(k.rateB * 100)}% at other times)`
    if (words.length) lines.push(`In the day after, you call it ${words.map(bit).join(' and ')}.`)
    if (places.length) lines.push(`${words.length ? 'And it’s' : 'In the day after, it’s'} in your ${places.map(bit).join(' and ')}.`)
  }
  const c = f.confirm || {}
  if (f.tier === 'likely') {
    lines.push(`I first noticed it on ${shortDay(c.since)}, and it held up again on its own in the ${occasionsWord(c.fresh)} since (${plus(c.effect)}).`)
    const n = (checked.pain || 0) + (checked.returns || 0)
    lines.push(`I compared ${n.toLocaleString('en-US')} foods, families, habits and delays; this stands clear of chance allowing for all of them, with your flares and leftovers kept as they happened.`)
  } else {
    const need = []
    if (c.needFresh) need.push(`${c.needFresh} more ${c.needFresh === 1 ? 'occasion' : 'occasions'} with it`)
    if (c.daysLeft) need.push(`${days(c.daysLeft)} more`)
    if (c.alertDaysLeft) need.push(`six weeks of notes (${days(c.alertDaysLeft)} to go)`)
    const failed = !need.length && c.settled && c.ok === false
    lines.push(`Not sure yet: first noticed ${c.since === dayAt(now) ? 'today' : shortDay(c.since)}. ${failed ? `Since then it hasn’t held up on its own (${plus(c.effect || 0)}), so it may fade.` : `To call it worth testing it has to hold up again on its own: ${need.length ? need.join(', ') : 'a little longer'}.`}`)
  }
  return lines
}

/** What the food most often eaten with it says: told apart, cleared, or never apart. */
function partnerLine(f) {
  const pl = lower(f.partner.label), me = lower(f.label), { kOnly, pOnly } = f.partner
  if (f.together) return `You always have ${me} with ${pl}, so I can’t tell which of the two it is yet. A day with one and not the other would settle it.`
  if (kOnly.n < 2) return `You always have ${me} with ${pl}, but you’ve had ${pl} without ${me} ${times(pOnly.n)}, and ${usualWords(pOnly.effect)}. So it looks like the ${me}, or the two together.`
  if (pOnly.n < 2) return `You often have ${me} with ${pl}; on its own (${times(kOnly.n)}) ${usualWords(kOnly.effect)}.`
  const verdict = Math.abs(kOnly.effect) >= Math.abs(pOnly.effect) + 0.8 ? `So it looks like the ${me}.` : Math.abs(pOnly.effect) >= Math.abs(kOnly.effect) + 0.8 ? `So it may be the ${pl} instead.` : 'It could be either, or the two together.'
  return `You often have ${me} with ${pl}. ${shown2(me)} without ${pl}: ${plus(kOnly.effect)} (${times(kOnly.n)}). ${shown2(pl)} without ${me}: ${plus(pOnly.effect)} (${times(pOnly.n)}). ${verdict}`
}
