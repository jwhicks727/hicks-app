// ============================================
// triggers.js -- what might be setting her pain off, found in her own notes
// ============================================
// Runs on the phone (in a worker, src/lib/triggerWorker.js), from the keeper's own
// entries only; nothing is sent anywhere and nothing reaches Claude. Pure, so
// tests/triggers.test.mjs runs it in Node on made-up notes.
//
// How it decides something is real, not a fluke:
//  1. Each pain reading is measured against her usual: the median of her readings in the
//     ten days either side (not that day), and how that part of the day usually runs. A flare
//     month, or evenings that are always worse, aren't blamed on a food.
//  2. Every food she has had on three days or more, and three habits worked out from the times
//     (eating late, a late first meal, six hours without food), is looked at three delays after:
//     within hours, the next day, two days later. A day is the unit, so one bad day counts once.
//  3. Each is compared with the rest by shuffling (a studentized permutation test, seeded so every
//     phone gives the same answer), and the bar rises with the number of things compared
//     (Benjamini-Hochberg), so checking hundreds of foods doesn't conjure triggers out of luck.
//  4. A "likely" one must also hold in both halves of her notes (not one bad week), and still
//     stand out when every food is weighed at once (a ridge regression), which separates foods
//     eaten together; when two always come together it says so instead of guessing.
//  5. Coming back to a food after a week or more without it, and pain rising, is counted against
//     how often pain rises after coming back to any other food (the ginger story).
//  6. Which kind of pain and where it is afterwards ("mostly burning, in your stomach").
// Only "likely" ones are alerts. Weaker signals are kept under "watching", said as not sure.
import { keyOf, hourAt, partOf, PARTS, tally, shortDay, clockAt, instantFor, dayAt } from './feel.js'
import { addDays, diffDays } from './cal/dates.js'

const H = 36e5, DAY = 864e5

export const WINDOWS = [
  { key: 'soon', lo: 0.25, hi: 6, when: 'within a few hours' },
  { key: 'next', lo: 6, hi: 30, when: 'the next day' },
  { key: 'later', lo: 30, hi: 54, when: 'two days later' },
]
export const NEED = { days: 14, readings: 30 } // before it looks at all
export const RULES = {
  minDays: 3, minA: 3, minB: 5, maxFoods: 60,
  likelyQ: 0.05, likelyEffect: 1.0, likelyA: 5,
  watchQ: 0.1, watchEffect: 0.8,
  breakDays: 7, spike: 1.5, returnsLikely: 3,
}
export const HABITS = {
  '@late': { label: 'Eating late', note: 'after 8:30 pm', after: 'eating late' },
  '@skip': { label: 'A late first meal', note: 'nothing written before 11', after: 'a late first meal' },
  '@gap': { label: 'A long stretch without food', note: 'six hours or more', after: 'a long stretch without food' },
}

// ---- Small numbers ------------------------------------------------------------------------

export function median(a) {
  if (!a.length) return null
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)
const r1 = (x) => Math.round(x * 10) / 10

function mulberry32(seed) {
  let s = seed >>> 0
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

/**
 * Two-sided permutation test of a difference in means, A against B, studentized (Welch's t as the
 * statistic): a day's single evening reading swings more than a day's average of three, and plain
 * shuffling would treat them as equally steady and call a dinner food surer than it is. Stops early
 * once the answer is plainly ordinary (twenty shuffles as extreme), and goes on to as many as `max`
 * when it isn't, so a real effect can show it is rarer than 1 in a few thousand. Seeded: the same
 * notes give the same answer.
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

// ---- Her notes, made ready ----------------------------------------------------------------

/** Readings with her usual worked out, meals with what was in them, habits added as if eaten. */
export function prepare(entries, now = Date.now()) {
  const since = now - 365 * DAY
  const list = entries.map((e) => ({ ...e, t: Date.parse(e.at) })).filter((e) => Number.isFinite(e.t) && e.t >= since && e.t <= now + H).sort((a, b) => a.t - b.t)
  const R = list.filter((e) => e.pain != null).map((e) => ({ t: e.t, day: e.on_date || dayAt(e.t), pain: e.pain, part: partOf(hourAt(e.t)), words: (e.words || []).map(keyOf), body: (e.body || []).map(keyOf) }))
  // Her usual for each reading: the median of the ten days either side, not that day
  const overall = median(R.map((r) => r.pain)) ?? 0
  let lo = 0, hi = 0
  for (const r of R) {
    while (R[lo].t < r.t - 10 * DAY) lo++
    while (hi < R.length && R[hi].t <= r.t + 10 * DAY) hi++
    const vals = []
    for (let j = lo; j < hi; j++) if (R[j].day !== r.day) vals.push(R[j].pain)
    r.usualDays = vals.length >= 3 ? median(vals) : overall
  }
  // And how that part of the day usually runs against it: an average, not a median, so readings
  // at one time of day (a dinner food is only ever followed by evening ones) are never off by the
  // half point a median of whole numbers can land on
  const offset = {}
  for (const p of PARTS) { const d = R.filter((r) => r.part === p).map((r) => r.pain - r.usualDays); offset[p] = d.length >= 5 ? mean(d) : 0 }
  for (const r of R) { r.usual = r.usualDays + offset[r.part]; r.res = r.pain - r.usual }

  // Meals: what was in each, once; days food was written (so a day with none isn't read as "didn't eat it")
  const meals = list.filter((e) => (e.foods || []).length).map((e) => ({ t: e.t, day: e.on_date || dayAt(e.t), hour: hourAt(e.t), keys: [...new Set(e.foods.map(keyOf).filter(Boolean))] }))
  const foodDays = new Set(meals.map((m) => m.day))
  // Habits, worked out from the times she wrote
  const byDay = new Map()
  for (const m of meals) { if (!byDay.has(m.day)) byDay.set(m.day, []); byDay.get(m.day).push(m) }
  const extra = []
  for (const [day, ms] of byDay) {
    for (const m of ms) if (m.hour >= 20.5 || m.hour < 3) m.keys.push('@late')
    if (ms.length >= 2 && ms[0].hour >= 11 && ms[0].hour < 20) extra.push({ t: Date.parse(instantFor(day, '11:00')), day, hour: 11, keys: ['@skip'] })
    for (let i = 1; i < ms.length; i++) if (ms[i].t - ms[i - 1].t >= 6 * H && ms[i - 1].hour >= 7 && ms[i].hour <= 22) ms[i].keys.push('@gap')
  }
  const allMeals = [...meals, ...extra].sort((a, b) => a.t - b.t)
  const symptoms = list.filter((e) => e.pain != null || (e.words || []).length || (e.body || []).length).map((e) => ({ t: e.t, day: e.on_date || dayAt(e.t), terms: [...new Set([...(e.words || []).map((w) => 'w:' + keyOf(w)), ...(e.body || []).map((w) => 'b:' + keyOf(w))])].filter((x) => x.length > 2) }))
  return { list, R, meals: allMeals, foodDays, symptoms, overall }
}

/** What was eaten in a window before an instant (null when nothing at all was written then). */
function eatenBefore(meals, t, lo, hi) {
  const from = t - hi * H, to = t - lo * H
  let a = 0, b = meals.length
  while (a < b) { const m = (a + b) >> 1; if (meals[m].t < from) a = m + 1; else b = m }
  let any = false
  const keys = new Set()
  for (let i = a; i < meals.length && meals[i].t <= to; i++) { any = true; for (const k of meals[i].keys) keys.add(k) }
  return any ? keys : null
}

// ---- The finder -----------------------------------------------------------------------------

/**
 * Every likely trigger (and helper) in her notes, with why, and what it's still watching.
 * { ready, need, checked, findings, watching, timing, avg, readings, days }
 */
export function findTriggers(entries, { now = Date.now() } = {}) {
  const P = prepare(entries, now)
  const { R, meals, symptoms } = P
  const days = new Set(R.map((r) => r.day))
  const base = { ready: false, need: { ...NEED, haveDays: days.size, haveReadings: R.length }, checked: { pain: 0, returns: 0, kinds: 0 }, findings: [], watching: [], timing: timing(R), avg: R.length ? r1(mean(R.map((r) => r.pain))) : null, readings: R.length, days: days.size }
  if (days.size < NEED.days || R.length < NEED.readings) return base

  const labels = new Map([...tally(P.list, 'foods', now, 400).values()].map((x) => [x.key, x.label]))
  const labelOf = (k) => (HABITS[k] ? HABITS[k].label : labels.get(k) || k)
  // Which foods (and habits) to look at: on three days or more, the sixty most often
  const daysOf = new Map()
  for (const m of meals) for (const k of m.keys) { if (!daysOf.has(k)) daysOf.set(k, new Set()); daysOf.get(k).add(m.day) }
  const cands = [...daysOf.entries()].filter(([, d]) => d.size >= RULES.minDays).sort((a, b) => b[1].size - a[1].size).slice(0, RULES.maxFoods).map(([k]) => k)

  // What was eaten before each reading, at each delay
  const expo = WINDOWS.map((w) => R.map((r) => eatenBefore(meals, r.t, w.lo, w.hi)))

  // ---- 1. Pain against her usual, at each delay -----------------------------------------
  const tests = []
  for (const k of cands) {
    WINDOWS.forEach((w, wi) => {
      const accA = new Map(), accB = new Map(), readsA = []
      for (let i = 0; i < R.length; i++) {
        const s = expo[wi][i]
        if (!s) continue
        const hit = s.has(k), acc = hit ? accA : accB
        const cur = acc.get(R[i].day) || [0, 0]
        cur[0] += R[i].res; cur[1] += 1; acc.set(R[i].day, cur)
        if (hit) readsA.push(i)
      }
      const A = [...accA].map(([d, [s, n]]) => ({ d, v: s / n })), B = [...accB].map(([d, [s, n]]) => ({ d, v: s / n }))
      if (A.length < RULES.minA || B.length < RULES.minB) return
      const effect = mean(A.map((x) => x.v)) - mean(B.map((x) => x.v))
      const { p } = permTest(A.map((x) => x.v), B.map((x) => x.v), hash(k + w.key))
      tests.push({ k, w: w.key, wi, A, B, effect, p, readsA })
    })
  }
  const q = bh(tests.map((t) => t.p))
  tests.forEach((t, i) => { t.q = q[i]; t.halves = halves(t) })

  // ---- Every food weighed at once, at each delay (separates foods eaten together) ------------
  const adjusted = WINDOWS.map((w, wi) => ridge(R, expo[wi], [...new Set(tests.filter((t) => t.wi === wi).map((t) => t.k))]))

  // ---- 2. Coming back to a food after a week or more without it --------------------------------
  const returns = findReturns(P, cands.filter((k) => !HABITS[k]), daysOf)

  // ---- 3. Which kind of pain, and where, afterwards ----------------------------------------------
  const kinds = findKinds(P, cands.filter((k) => !HABITS[k]))

  // ---- Put together, one card a food or habit ------------------------------------------------------
  const subjects = new Set([...tests.map((t) => t.k), ...returns.tests.map((t) => t.k), ...kinds.tests.map((t) => t.k)])
  const out = []
  for (const k of subjects) {
    const mine = tests.filter((t) => t.k === k)
    const up = describe(k, mine, +1), down = describe(k, mine, -1)
    for (const f of [up, down]) if (f) out.push(f)
  }
  function describe(k, mine, dir) {
    const pain = mine.filter((t) => Math.sign(t.effect) === dir).sort((a, b) => a.q - b.q || Math.abs(b.effect) - Math.abs(a.effect))[0] || null
    const ret = dir > 0 ? returns.tests.find((t) => t.k === k) || null : null
    const kind = dir > 0 ? kinds.tests.filter((t) => t.k === k && t.rateA > t.rateB).sort((a, b) => a.q - b.q) : []
    // How sure, from each line of evidence
    let likely = false, watch = false, reasons = []
    let adj = null
    // The food most often eaten with it: can the two be told apart?
    const wi = pain ? pain.wi : 1
    const partner = HABITS[k] ? null : partnerOf(k, daysOf, cands)
    const split = partner ? apart(R, expo[wi], k, partner.k) : null
    const size = pain ? Math.abs(pain.effect) : RULES.spike
    // Never apart: one finding for the pair. Had alone and pain stayed near usual: cleared, it's the other.
    const together = Boolean(split && split.kOnly.n < 2 && split.pOnly.n < 2)
    const cleared = Boolean(split && split.kOnly.n >= 3 && dir * split.kOnly.effect < 0.4 * size && (split.pOnly.n < 2 || dir * split.pOnly.effect >= 0.6 * size))
    if (cleared) return null
    if (pain) {
      adj = adjusted[pain.wi].get(k) ?? null
      const holds = adj != null && Math.sign(adj) === dir && Math.abs(adj) >= 0.4 * Math.abs(pain.effect)
      const strong = pain.q <= RULES.likelyQ && Math.abs(pain.effect) >= RULES.likelyEffect && pain.A.length >= RULES.likelyA
      if (strong && pain.halves && pain.halves.holds && holds && !together) { likely = true; reasons.push('pain') }
      if (pain.q <= RULES.watchQ && Math.abs(pain.effect) >= RULES.watchEffect) watch = true
      pain.adj = adj
    }
    if (ret) {
      if (ret.q <= RULES.likelyQ && ret.m >= RULES.returnsLikely && ret.spikes / ret.m >= 0.6) { likely = true; reasons.push('returns') }
      if (ret.q <= RULES.watchQ && ret.spikes >= 3) watch = true
    }
    const kindHits = kind.filter((t) => t.q <= RULES.watchQ && t.a >= 3 && t.rateA >= 2 * t.rateB)
    if (kind.some((t) => t.q <= RULES.likelyQ && t.a >= 4 && t.rateA >= 2 * t.rateB && t.rateA >= 0.5)) { likely = true; reasons.push('kinds') }
    if (kindHits.length) watch = true
    if (!likely && !watch) return null
    // A helper is only ever about pain against her usual
    if (dir < 0 && !pain) return null
    const qBest = Math.min(pain ? pain.q : 1, ret ? ret.q : 1, ...kind.map((t) => t.q))
    return {
      id: `${HABITS[k] ? 'habit' : 'food'}:${k}:${dir > 0 ? 'up' : 'down'}`,
      key: k, label: labelOf(k), kind: HABITS[k] ? 'habit' : 'food', direction: dir > 0 ? 'trigger' : 'helper',
      tier: likely ? 'likely' : 'watching', sure: likely ? (qBest <= 0.01 ? 'Strong' : 'Likely') : 'Watching', reasons, q: qBest,
      pain: pain && { window: pain.w, effect: r1(pain.effect), p: pain.p, q: pain.q, a: pain.A.length, b: pain.B.length, readsA: pain.readsA.length,
        meanA: r1(mean(pain.A.map((x) => x.v))), meanB: r1(mean(pain.B.map((x) => x.v))), halves: pain.halves, adj: adj == null ? null : r1(adj),
        others: mine.filter((t) => t !== pain).map((t) => ({ window: t.w, effect: r1(t.effect), p: t.p })),
      },
      partner: partner && { key: partner.k, label: labelOf(partner.k), share: partner.share, kOnly: split.kOnly, pOnly: split.pOnly },
      returns: ret && { m: ret.m, spikes: ret.spikes, p0: ret.p0, rate: ret.rate, others: ret.others, p: ret.p, q: ret.q, story: ret.story },
      kinds: kindHits.slice(0, 3).map((t) => ({ term: t.term, label: t.label, type: t.type, a: t.a, n: t.a + t.b, rateA: t.rateA, rateB: t.rateB, q: t.q })),
      together, pair: together ? [labelOf(k), labelOf(partner.k)] : null,
    }
  }
  // A pair never eaten apart is one finding, not two
  for (const f of [...out]) {
    if (!f.together || !out.includes(f)) continue
    const twin = out.find((g) => g !== f && g.together && g.key === f.partner.key && g.direction === f.direction)
    if (twin) out.splice(out.indexOf(f.q <= twin.q ? twin : f), 1)
  }
  for (const f of out) f.lines = rationale(f, { labelOf, checked: { pain: tests.length, returns: returns.tests.length, kinds: kinds.tests.length } })
  const rank = (f) => (f.tier === 'likely' ? 0 : 1)
  out.sort((a, b) => rank(a) - rank(b) || (a.direction === 'trigger' ? 0 : 1) - (b.direction === 'trigger' ? 0 : 1) || a.q - b.q)
  return { ...base, ready: true, checked: { pain: tests.length, returns: returns.tests.length, kinds: kinds.tests.length }, findings: out.filter((f) => f.tier === 'likely'), watching: out.filter((f) => f.tier === 'watching').slice(0, 8) }
}

/** The effect in the first half of her notes and the second: a real one holds in both. */
function halves(t) {
  const dates = [...new Set([...t.A, ...t.B].map((x) => x.d))].sort()
  if (dates.length < 8) return null
  const cut = dates[Math.floor(dates.length / 2)]
  const part = (inHalf) => {
    const A = t.A.filter((x) => inHalf(x.d)).map((x) => x.v), B = t.B.filter((x) => inHalf(x.d)).map((x) => x.v)
    return A.length >= 2 && B.length >= 3 ? { effect: r1(mean(A) - mean(B)), a: A.length, from: dates.find(inHalf), to: [...dates].reverse().find(inHalf) } : null
  }
  const first = part((d) => d < cut), second = part((d) => d >= cut)
  if (!first || !second) return { first, second, holds: false, known: false }
  const dir = Math.sign(t.effect)
  const holds = Math.sign(first.effect) === dir && Math.sign(second.effect) === dir && Math.abs(first.effect) >= 0.4 * Math.abs(t.effect) && Math.abs(second.effect) >= 0.4 * Math.abs(t.effect)
  return { first, second, holds, known: true }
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
    if (j === k || HABITS[j]) continue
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

/**
 * Coming back to a food after a week or more without it (while still writing what she ate on most
 * of those days): did pain rise above her usual in the two days after? Counted against how often
 * that happened after coming back to any other food.
 */
function findReturns(P, foods, daysOf) {
  const { R, meals, foodDays } = P
  const events = []
  for (const k of foods) {
    const ds = [...daysOf.get(k)].sort()
    for (let i = 1; i < ds.length; i++) {
      const gap = diffDays(ds[i - 1], ds[i]) - 1
      if (gap < RULES.breakDays) continue
      let written = 0
      for (let d = addDays(ds[i - 1], 1); d < ds[i]; d = addDays(d, 1)) if (foodDays.has(d)) written++
      if (written < 0.6 * gap) continue
      const meal = meals.find((m) => m.day === ds[i] && m.keys.includes(k))
      const after = R.filter((r) => r.t >= meal.t + 0.25 * H && r.t <= meal.t + 48 * H)
      if (!after.length) continue
      // The hardest day in the two days after, against her usual
      const perDay = new Map()
      for (const r of after) { const c = perDay.get(r.day) || []; c.push(r.res); perDay.set(r.day, c) }
      const post = Math.max(...[...perDay.values()].map(mean))
      const peak = after.reduce((a, b) => (b.pain > a.pain ? b : a))
      events.push({ k, day: ds[i], gap, t: meal.t, post, spike: post >= RULES.spike, peak: { pain: peak.pain, usual: r1(peak.usual), t: peak.t, day: peak.day } })
    }
  }
  // How often pain rises like that on any day, for when there are few returns to compare with
  const dayRes = new Map()
  for (const r of R) { const c = dayRes.get(r.day) || [0, 0]; c[0] += r.res; c[1]++; dayRes.set(r.day, c) }
  const oneDay = [...dayRes.values()].filter(([s, n]) => s / n >= RULES.spike).length / Math.max(1, dayRes.size)
  const dayRate = 1 - (1 - oneDay) ** 2 // two days to rise in
  const tests = []
  for (const k of new Set(events.map((e) => e.k))) {
    const mine = events.filter((e) => e.k === k), others = events.filter((e) => e.k !== k)
    if (mine.length < 2) continue
    const enough = others.length >= 10
    const rate = enough ? others.filter((e) => e.spike).length / others.length : dayRate
    const p0 = Math.min(0.95, Math.max(0.1, rate)) // never so low that a rise or two looks like proof
    const spikes = mine.filter((e) => e.spike).length
    // The story is the latest time it came back and pain rose (else the latest time at all)
    const last = [...mine].reverse().find((e) => e.spike) || mine[mine.length - 1]
    tests.push({ k, m: mine.length, spikes, p0, p: binomTail(mine.length, spikes, p0), story: { gap: last.gap, day: last.day, t: last.t, spike: last.spike, peak: last.peak },
      others: enough ? { n: others.length, spikes: others.filter((e) => e.spike).length } : null, rate: Math.round(rate * 100) / 100 })
  }
  const q = bh(tests.map((t) => t.p))
  tests.forEach((t, i) => { t.q = q[i] })
  return { tests, events: events.length }
}

/** Which kinds of pain (her words) and places come more often in the day after a food than otherwise. */
function findKinds(P, foods) {
  const { symptoms, meals } = P
  const counts = new Map()
  for (const s of symptoms) for (const term of s.terms) counts.set(term, (counts.get(term) || 0) + 1)
  const terms = [...counts.entries()].filter(([, n]) => n >= 5).map(([t]) => t)
  const names = new Map()
  for (const e of P.list) {
    for (const w of e.words || []) names.set('w:' + keyOf(w), w)
    for (const b of e.body || []) names.set('b:' + keyOf(b), b)
  }
  const before = symptoms.map((s) => eatenBefore(meals, s.t, 0.25, 30))
  const table = (k, term, skip) => {
    let a = 0, b = 0, c = 0, d = 0
    symptoms.forEach((s, i) => {
      const e = before[i]
      if (!e || (skip.length && skip.some((x) => x !== k && e.has(x)))) return
      const has = s.terms.includes(term)
      if (e.has(k)) { if (has) a++; else b++ } else if (has) c++; else d++
    })
    return { a, b, c, d }
  }
  const tests = []
  for (const term of terms) {
    // Strongest first; each after is counted without the times a stronger one was eaten too, so a
    // food that only rode along with the real one (the same dinners) loses its credit
    const first = foods.map((k) => ({ k, ...table(k, term, []) })).filter((t) => t.a + t.b >= 3 && t.a + t.c >= 5 && t.c + t.d >= 5)
      .map((t) => ({ ...t, p: fisherMore(t.a, t.b, t.c, t.d) })).sort((x, y) => x.p - y.p)
    const strong = []
    for (const t0 of first) {
      const t = strong.length ? { k: t0.k, ...table(t0.k, term, strong) } : t0
      if (t.a + t.b < 3 || t.c + t.d < 5) continue
      const p = strong.length ? fisherMore(t.a, t.b, t.c, t.d) : t0.p
      if (p <= 0.01) strong.push(t0.k)
      tests.push({ k: t0.k, term, type: term[0] === 'w' ? 'word' : 'body', label: names.get(term) || term.slice(2), a: t.a, b: t.b, c: t.c, d: t.d, rateA: t.a / (t.a + t.b), rateB: t.c / (t.c + t.d), p })
    }
  }
  const q = bh(tests.map((t) => t.p))
  tests.forEach((t, i) => { t.q = q[i] })
  return { tests }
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
const odds = (q) => { const n = Math.round(1 / Math.max(q, 1e-4)); return n >= 1000 ? 'under 1 in 1,000' : `about 1 in ${n.toLocaleString('en-US')}` }

/** The reasons for a finding, a sentence each, from its own numbers. */
export function rationale(f, { labelOf = (k) => k, checked = {} } = {}) {
  const lines = []
  const who = f.kind === 'habit' ? HABITS[f.key].after : `you had ${lower(f.label)}`
  const p = f.pain
  if (p) {
    const lead = { soon: `In the few hours after ${who}`, next: `The day after ${who}`, later: `Two days after ${who}` }[p.window]
    lines.push(`${lead}, your pain ran ${signed(p.meanA)} your usual (${days(p.a)}). Other days, ${signed(p.meanB)} (${days(p.b)}).`)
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
  }
  if (!p && f.partner) lines.push(partnerLine(f))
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
  const n = (checked.pain || 0) + (checked.returns || 0) + (checked.kinds || 0)
  if (f.tier === 'likely') lines.push(`I compared ${n.toLocaleString('en-US')} foods, habits and delays; this stands clear of chance even allowing for all of them (fluke odds ${odds(f.q)}).`)
  else {
    const need = p ? moreNeeded(p, checked.pain || 1) : null
    lines.push(need ? `Not sure yet: about ${need} more days with it should tell.` : 'Not sure yet: it needs more days to tell.')
  }
  return lines
}
const shown2 = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const usualWords = (x) => (Math.abs(x) < 0.5 ? `your pain stayed near your usual (${plus(x)})` : `your pain ran ${signed(x)} your usual`)

/** What the food most often eaten with it says: told apart, cleared, or never apart. */
function partnerLine(f) {
  const pl = lower(f.partner.label), me = lower(f.label), { kOnly, pOnly } = f.partner
  if (f.together) return `You always have ${me} with ${pl}, so I can’t tell which of the two it is yet. A day with one and not the other would settle it.`
  if (kOnly.n < 2) return `You always have ${me} with ${pl}, but you’ve had ${pl} without ${me} ${times(pOnly.n)}, and ${usualWords(pOnly.effect)}. So it looks like the ${me}, or the two together.`
  if (pOnly.n < 2) return `You often have ${me} with ${pl}; on its own (${times(kOnly.n)}) ${usualWords(kOnly.effect)}.`
  const verdict = Math.abs(kOnly.effect) >= Math.abs(pOnly.effect) + 0.8 ? `So it looks like the ${me}.` : Math.abs(pOnly.effect) >= Math.abs(kOnly.effect) + 0.8 ? `So it may be the ${pl} instead.` : 'It could be either, or the two together.'
  return `You often have ${me} with ${pl}. ${shown2(me)} without ${pl}: ${plus(kOnly.effect)} (${times(kOnly.n)}). ${shown2(pl)} without ${me}: ${plus(pOnly.effect)} (${times(pOnly.n)}). ${verdict}`
}
const fmtUsual = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1))

/** Roughly how many more days with it before it would clear the bar, at the effect seen so far. */
export function moreNeeded(p, m) {
  const zNow = zFor(Math.max(p.p, 1e-6)), zGoal = zFor(RULES.likelyQ / Math.max(1, m))
  if (zNow <= 0.1) return null
  const want = Math.ceil(Math.max(RULES.likelyA, p.a * (zGoal / zNow) ** 2))
  return Math.min(30, Math.max(2, want - p.a))
}

// ---- Putting one to the test: a week without, then once more -------------------------------------

export const TEST_DAYS = 7
/**
 * Where a test is: a week without the food, then having it once, then two days of watching.
 * { phase: 'without' | 'try' | 'watch' | 'done', day, of, slips, before, without, after, verdict }
 */
export function testStatus(test, entries, now = Date.now()) {
  if (!test || !test.key || !test.start) return null
  const days = test.days || TEST_DAYS
  const today = dayAt(now), end = addDays(test.start, days - 1)
  const list = entries.map((e) => ({ ...e, t: Date.parse(e.at) })).filter((e) => Number.isFinite(e.t))
  const has = (e) => (e.foods || []).some((f) => keyOf(f) === test.key)
  const avg = (l) => { const v = l.filter((e) => e.pain != null).map((e) => e.pain); return v.length ? { avg: r1(mean(v)), n: v.length } : { avg: null, n: 0 } }
  const before = avg(list.filter((e) => e.on_date >= addDays(test.start, -14) && e.on_date < test.start))
  const during = list.filter((e) => e.on_date >= test.start && e.on_date <= end)
  const slips = [...new Set(during.filter(has).map((e) => e.on_date))].sort()
  const without = avg(during)
  if (today <= end) return { phase: 'without', day: diffDays(test.start, today) + 1, of: days, slips, before, without }
  const tried = list.filter((e) => e.on_date > end && has(e)).sort((a, b) => a.t - b.t)[0]
  if (!tried) return { phase: 'try', of: days, slips, before, without }
  const after = avg(list.filter((e) => e.t >= tried.t + 0.25 * H && e.t <= tried.t + 48 * H))
  if (now < tried.t + 48 * H) return { phase: 'watch', of: days, slips, before, without, tried: tried.at, after }
  let verdict = 'unclear'
  if (without.avg != null && after.avg != null) {
    const eased = before.avg != null && without.avg <= before.avg - 0.8, back = after.avg >= without.avg + 1.5
    verdict = back && (eased || before.avg == null) ? 'trigger' : back ? 'after' : eased ? 'eased' : Math.abs(after.avg - without.avg) < 1 ? 'none' : 'unclear'
  }
  return { phase: 'done', of: days, slips, before, without, tried: tried.at, after, verdict }
}

export const VERDICTS = {
  trigger: 'It looks like a trigger: your pain eased without it and came back after.',
  after: 'Your pain rose after having it again, though the week without wasn’t much easier.',
  eased: 'The week without was easier, but having it again didn’t bring the pain back. Maybe something else changed that week.',
  none: 'No clear change: it may not be this one.',
  unclear: 'Hard to say from one try. The trigger finder keeps watching either way.',
}
