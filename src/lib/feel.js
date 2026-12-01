// ============================================
// feel.js -- Food & Feel's own thinking, with no React (tests/feel.test.mjs)
// ============================================
// What someone ate and how their pain is, a few times a day. Everything here
// works from their own entries, on the phone: the buttons it offers are learned
// from what they write (a food or a word written on two different days becomes a
// button by itself, with no new code or migration), ordered for the hour, and the
// meals they have again and again become one tap. Nothing here reaches Claude.
import { todayAt, addDays, homeInstant, MONTHS, WEEKDAYS, dow, parts } from './cal/dates.js'

const DAY = 864e5
export const HOME_TZ = 'America/Los_Angeles'

// The first buttons, before anything is learned (Jason's list for Laurie, 2026-11-30)
export const STARTERS = {
  foods: ['Brown rice', 'Mahi mahi', 'Olive oil', 'Almond milk', 'Chia seeds', 'Oatmeal', 'Egg whites'],
  // Common words for pain, from the usual pain questionnaires; her own replace them as she writes
  words: ['Aching', 'Sharp', 'Throbbing', 'Burning', 'Stabbing', 'Cramping', 'Dull', 'Tender'],
  body: ['Head', 'Neck', 'Shoulders', 'Back', 'Stomach', 'Hips', 'Knees', 'Hands', 'Feet'],
}
export const FIELDS = ['foods', 'words', 'body']
export const LIMITS = { foods: [40, 80], words: [30, 60], body: [20, 40] } // how many, and how long each
export const LEARN = { window: 90, days: 2 } // written on two different days in the last 90 becomes a button

export const MEALS = ['breakfast', 'lunch', 'dinner', 'snack']
export const MEAL_NAMES = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack' }

// ---- Words, and when two are the same thing ---------------------------------------------

/** A word or food as she typed it, tidied: one line, no bullet, not too long. */
export function tidy(s, max = 80) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').replace(/^[-•*●·]\s*/, '').trim().slice(0, max)
}

/** Several typed at once ("salmon, quinoa; lemon"), one each. "And" is kept: mac and cheese is one dish. */
export function splitItems(text, max = 80) {
  return String(text || '').split(/[,;\n+]+/).map((s) => tidy(s, max)).filter(Boolean)
}

function stem(w) {
  if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) {
    if (w.endsWith('ies') && w.length > 4) w = w.slice(0, -3) + 'y' // berries → berry
    else if (w.endsWith('oes')) w = w.slice(0, -2) // tomatoes → tomato
    else w = w.slice(0, -1) // seeds → seed
  }
  return w.replace(/ie$/, 'y') // cookie and cookies meet as "cooky"
}

/**
 * When two are the same thing: case, accents, spaces and a plural don't count, so
 * "oat meal", "Oatmeal" and "oatmeal" are one, and "egg white" is "Egg whites".
 */
export function keyOf(s) {
  const words = String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ''
  words[words.length - 1] = stem(words[words.length - 1])
  return words.join('')
}

/** A label for a button: the spelling used most, with a capital to start. */
export const shown = (s) => { const t = tidy(s); return t ? t[0].toUpperCase() + t.slice(1) : '' }

/** Add items to a list, leaving out any it already has (by key). */
export function addItems(list, items, max = 40) {
  const have = new Set(list.map(keyOf)), out = [...list]
  for (const it of items) { const k = keyOf(it); if (k && !have.has(k) && out.length < max) { have.add(k); out.push(it) } }
  return out
}
export const hasItem = (list, item) => list.some((x) => keyOf(x) === keyOf(item))
export const dropItem = (list, item) => list.filter((x) => keyOf(x) !== keyOf(item))

// ---- The day and the hour --------------------------------------------------------------

const hourFmt = new Intl.DateTimeFormat('en-US', { timeZone: HOME_TZ, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' })
/** The hour at home, with minutes as a fraction (13.5 is half past one). */
export function hourAt(t) {
  const [h, m] = hourFmt.format(new Date(t)).split(':').map(Number)
  return (h % 24) + m / 60
}
/** The day at home an instant belongs to. */
export const dayAt = (t) => todayAt(HOME_TZ, new Date(t))
/** "HH:MM" at home, for a time field. */
export const hmAt = (t) => hourFmt.format(new Date(t)).replace(/^24/, '00')
const clockFmt = new Intl.DateTimeFormat('en-US', { timeZone: HOME_TZ, hour: 'numeric', minute: '2-digit' })
export const clockAt = (t) => clockFmt.format(new Date(t))

/** The meal an hour most likely is, for the buttons' order and the meal chosen to start. */
export function mealAt(hour) {
  if (hour >= 4 && hour < 10.5) return 'breakfast'
  if (hour >= 10.5 && hour < 14.5) return 'lunch'
  if (hour >= 17 && hour < 21.5) return 'dinner'
  return 'snack'
}

/** Part of the day, for when pain is hardest. */
export function partOf(hour) {
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'night'
}
export const PARTS = ['morning', 'afternoon', 'evening', 'night']

export function longDay(d) { const [y, m, dd] = parts(d); return `${WEEKDAYS[dow(d)]}, ${MONTHS[m - 1]} ${dd}${y !== +todayAt(HOME_TZ).slice(0, 4) ? `, ${y}` : ''}` }
export function shortDay(d) { const [, m, dd] = parts(d); return `${MONTHS[m - 1].slice(0, 3)} ${dd}` }

// ---- Pain, 0 to 10 ---------------------------------------------------------------------

export const PAIN_WORDS = ['No pain', 'Barely there', 'Mild', 'Noticeable', 'Distracting', 'Hard to ignore', 'Getting in the way', 'Hard to think past', 'Intense', 'Severe', 'The worst']
export const painBand = (n) => (n == null ? '' : n === 0 ? 'None' : n <= 3 ? 'Mild' : n <= 6 ? 'Moderate' : 'Severe')

// The scale's colours, calm sea to deep wine, its own within the place
const STOPS = [[0, [79, 157, 143]], [2, [141, 183, 122]], [4, [226, 181, 74]], [6, [224, 138, 60]], [8, [196, 83, 47]], [10, [142, 47, 78]]]
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
export function painColour(n) {
  if (n == null || !Number.isFinite(+n)) return '#B8A997'
  const v = Math.max(0, Math.min(10, +n))
  for (let i = 1; i < STOPS.length; i++) {
    const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i]
    if (v <= b) { const f = (v - a) / (b - a); return hex(ca.map((x, j) => x + (cb[j] - x) * f)) }
  }
  return hex(STOPS[STOPS.length - 1][1])
}
/** Words on a pain colour: the fixed dark ink on the light ones, cream on the dark. */
export function inkOn(n) {
  const c = painColour(n).slice(1).match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.3 ? '#2B2019' : 'var(--on-colour)'
}

// ---- Learning the buttons ---------------------------------------------------------------

/**
 * Everything written in one field (foods, words or body), by key: how often, on how many
 * days lately, when last, at which meals, and the spelling used most.
 */
export function tally(entries, field, now = Date.now(), windowDays = LEARN.window) {
  const out = new Map()
  for (const e of entries) {
    const t = Date.parse(e.at)
    if (!Number.isFinite(t)) continue
    const age = (now - t) / DAY, recent = age <= windowDays && age > -1
    const seen = new Set()
    for (const raw of e[field] || []) {
      const k = keyOf(raw)
      if (!k || seen.has(k)) continue
      seen.add(k)
      let x = out.get(k)
      if (!x) out.set(k, (x = { key: k, spellings: new Map(), n: 0, recent: 0, days: new Set(), last: 0, meals: {}, score: 0 }))
      const sp = tidy(raw)
      x.n += 1
      x.spellings.set(sp, (x.spellings.get(sp) || 0) + 1)
      if (t > x.last) x.last = t
      if (recent) {
        x.recent += 1; x.days.add(e.on_date || dayAt(t))
        x.score += 0.5 ** (Math.max(0, age) / 30) // a month ago counts half
        if (e.meal) x.meals[e.meal] = (x.meals[e.meal] || 0) + 1
      }
    }
  }
  for (const x of out.values()) x.label = shown([...x.spellings.entries()].sort((a, b) => b[1] - a[1])[0][0])
  return out
}

/** The keeper's own choices for a field: buttons added by hand, and buttons taken away. */
export function chipsOf(prefs, field) {
  const c = (prefs && prefs.chips && prefs.chips[field]) || {}
  return { pinned: Array.isArray(c.pinned) ? c.pinned.map((s) => tidy(s)).filter(Boolean) : [], hidden: Array.isArray(c.hidden) ? c.hidden.map(keyOf).filter(Boolean) : [] }
}

/**
 * The buttons for a field, best first for this hour: what's been written on two different
 * days lately (learned), what she added herself (pinned), and the starters, less any she took
 * away. At breakfast her usual breakfast things come first; at dinner, dinner's.
 * Each: { key, label, learned, pinned, starter, fresh, n }.
 */
export function buttons(entries, field, { prefs = null, now = Date.now(), meal = null, starters = STARTERS[field] || [] } = {}) {
  const t = tally(entries, field, now)
  const { pinned, hidden } = chipsOf(prefs, field)
  const hide = new Set(hidden)
  const out = new Map()
  const today = dayAt(now)
  const put = (key, label, base, flag) => {
    if (!key || hide.has(key)) return
    const x = t.get(key)
    const cur = out.get(key) || { key, label: x ? x.label : shown(label), learned: false, pinned: false, starter: false, fresh: false, n: x ? x.n : 0, score: 0, order: out.size }
    cur[flag] = true
    let s = base
    if (x) {
      const total = Object.values(x.meals).reduce((a, b) => a + b, 0)
      const atMeal = meal && total ? (x.meals[meal] || 0) / total : 0
      s += x.score * (1 + 1.5 * atMeal)
    }
    cur.score = Math.max(cur.score, s)
    out.set(key, cur)
  }
  for (const x of t.values()) {
    if (x.days.size < LEARN.days) continue
    put(x.key, x.label, 0, 'learned')
    // Learned in the last three days: it gets a little "new" until then
    const days = [...x.days].sort()
    if (out.has(x.key) && days[LEARN.days - 1] >= addDays(today, -2)) out.get(x.key).fresh = true
  }
  pinned.forEach((p, i) => put(keyOf(p), p, 0.7 - i * 0.001, 'pinned'))
  starters.forEach((s, i) => put(keyOf(s), s, 0.4 - i * 0.001, 'starter'))
  for (const b of out.values()) if (b.starter || b.pinned) b.fresh = false
  return [...out.values()].sort((a, b) => b.score - a.score || a.order - b.order)
}

/** While typing: what she has written before (and the starters) that matches, best first. */
export function suggest(query, entries, field, { prefs = null, now = Date.now(), limit = 6, exclude = [] } = {}) {
  const q = tidy(query).toLowerCase(), qk = keyOf(query)
  if (!q || !qk) return []
  const t = tally(entries, field, now)
  const { pinned, hidden } = chipsOf(prefs, field)
  const skip = new Set([...hidden, ...exclude.map(keyOf)])
  const pool = new Map()
  for (const x of t.values()) pool.set(x.key, { label: x.label, score: x.score + x.n * 0.01 })
  for (const s of [...pinned, ...(STARTERS[field] || [])]) { const k = keyOf(s); if (!pool.has(k)) pool.set(k, { label: shown(s), score: 0.2 }) }
  const out = []
  for (const [k, x] of pool) {
    if (skip.has(k) || k === qk) continue
    const words = x.label.toLowerCase().split(/\s+/)
    const rank = k.startsWith(qk) ? 0 : words.some((w) => w.startsWith(q)) ? 1 : k.includes(qk) ? 2 : -1
    if (rank >= 0) out.push({ key: k, label: x.label, rank, score: x.score })
  }
  return out.sort((a, b) => a.rank - b.rank || b.score - a.score || a.label.localeCompare(b.label)).slice(0, limit)
}

/**
 * The plates she has again and again: the same few foods together three times or more
 * lately become one button ("Your usual breakfast"). Best for this meal first.
 */
export function usuals(entries, { now = Date.now(), meal = null, min = 3, windowDays = LEARN.window, prefs = null, limit = 2 } = {}) {
  const t = tally(entries, 'foods', now)
  const hide = new Set(chipsOf(prefs, 'foods').hidden)
  const sets = new Map()
  for (const e of entries) {
    const tm = Date.parse(e.at), age = (now - tm) / DAY
    if (!(age <= windowDays && age > -1)) continue
    const keys = [...new Set((e.foods || []).map(keyOf).filter(Boolean))].sort()
    if (keys.length < 2 || keys.length > 8 || keys.some((k) => hide.has(k))) continue
    const id = keys.join('|')
    const s = sets.get(id) || { id, keys, n: 0, meals: {}, last: 0, score: 0 }
    s.n += 1; s.last = Math.max(s.last, tm); s.score += 0.5 ** (Math.max(0, age) / 30)
    if (e.meal) s.meals[e.meal] = (s.meals[e.meal] || 0) + 1
    sets.set(id, s)
  }
  return [...sets.values()].filter((s) => s.n >= min).map((s) => {
    const [top, topN] = Object.entries(s.meals).sort((a, b) => b[1] - a[1])[0] || [null, 0]
    const usualMeal = top && topN >= s.n * 0.6 ? top : null
    return { ...s, items: s.keys.map((k) => (t.get(k) || { label: k }).label), meal: usualMeal, title: usualMeal ? `Your usual ${MEAL_NAMES[usualMeal].toLowerCase()}` : 'One you have often' }
  }).sort((a, b) => (b.meal === meal) - (a.meal === meal) || b.score - a.score).slice(0, limit)
    .map((u, i, all) => (i > 0 && all[i - 1].title === u.title ? { ...u, title: `Another ${u.title.replace(/^Your /, '')}` } : u))
}

// ---- An entry, ready to keep -----------------------------------------------------------

/** A blank entry for a moment (now, unless a time is given). */
export function blankEntry(at = new Date().toISOString()) {
  return { at, timeSet: false, meal: mealAt(hourAt(at)), foods: [], portions: {}, pain: null, words: [], body: [], tags: [], note: '' }
}

// Quick notes about the day the trigger finder weighs: pain medicine hides what food did for a few hours
// (those readings are left out); the others are looked at like habits. The database accepts only these keys.
export const TAGS = [['meds', 'Took something for the pain'], ['sleep', 'Slept badly'], ['stress', 'A stressful day'], ['period', 'My period']]
export const TAG_WORDS = Object.fromEntries(TAGS)
// How much, where she says so (a food not marked was a normal amount)
export const AMOUNTS = { little: 'a little', lot: 'a lot' }
/** The next amount for a food in the tray: normal, then a lot, then a little, then normal again. */
export const nextAmount = (a) => (a === 'lot' ? 'little' : a === 'little' ? null : 'lot')

/** The instant for a time picked on a day ("13:05" on 2026-11-30), at home. */
export const instantFor = (date, hm) => homeInstant(date, hm, HOME_TZ)

/**
 * The row to keep, or null when there's nothing in it. Items are tidied and once each; a meal
 * goes only with food; the day is the day at home the moment belongs to.
 */
export function cleanEntry(f) {
  const list = (field) => {
    const [n, len] = LIMITS[field]
    return addItems([], (f[field] || []).map((s) => tidy(s, len)).filter(Boolean), n)
  }
  const foods = list('foods'), words = list('words'), body = list('body')
  const pain = Number.isInteger(f.pain) && f.pain >= 0 && f.pain <= 10 ? f.pain : null
  const note = String(f.note || '').trim().slice(0, 4000) || null
  const tags = TAGS.map(([k]) => k).filter((k) => (f.tags || []).includes(k))
  if (!foods.length && pain == null && !note && !tags.length) return null
  // An amount is kept only for a food still in it, under the food's own spelling
  const portions = {}
  for (const [name, amount] of Object.entries(f.portions || {})) {
    const food = foods.find((x) => keyOf(x) === keyOf(name))
    if (food && AMOUNTS[amount]) portions[food] = amount
  }
  const t = Date.parse(f.at)
  const at = Number.isFinite(t) ? new Date(t).toISOString() : new Date().toISOString()
  return { at, on_date: dayAt(at), meal: foods.length && MEALS.includes(f.meal) ? f.meal : null, foods, portions, pain, words, body, tags, note }
}

/** What a save button should say for what's in the form. */
export function saveWords(f) {
  const food = (f.foods || []).length > 0, pain = f.pain != null || (f.words || []).length > 0 || (f.body || []).length > 0 || (f.tags || []).length > 0
  if (food && pain) return 'Keep both'
  if (food) return 'Keep what I ate'
  if (pain) return 'Keep how I feel'
  return 'Keep it'
}

// ---- A save that can't go yet waits on the phone ----------------------------------------

/** A save worth trying again later (no signal, the server busy), not one the database refused. */
export function retryable(error) {
  if (!error) return false
  const m = String(error.message || error)
  if (/violates|permission|denied|invalid|check constraint|not-null|malformed/i.test(m)) return false
  return /fetch|network|load failed|timed? ?out|offline|connection|ECONN|503|502|504|gateway/i.test(m) || !error.code
}
export const enqueue = (list, row) => [...list, { ...row, qid: row.qid || `q${Date.parse(row.at) || 0}-${list.length}-${Math.random().toString(36).slice(2, 7)}` }].slice(-200)
export const dequeue = (list, qid) => list.filter((r) => r.qid !== qid)

// ---- A day, a week -----------------------------------------------------------------------

export const byTime = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)
export const onDay = (entries, date) => entries.filter((e) => e.on_date === date).sort(byTime)

/** A day in numbers: how many meals and things eaten, its pain readings, the highest, the average. */
export function summary(list) {
  const pains = list.filter((e) => e.pain != null).sort(byTime).map((e) => e.pain)
  const avg = pains.length ? Math.round((pains.reduce((a, b) => a + b, 0) / pains.length) * 10) / 10 : null
  return {
    meals: list.filter((e) => (e.foods || []).length).length,
    foods: new Set(list.flatMap((e) => (e.foods || []).map(keyOf))).size,
    readings: pains.length, pains, avg,
    max: pains.length ? Math.max(...pains) : null, min: pains.length ? Math.min(...pains) : null, last: pains.length ? pains[pains.length - 1] : null,
  }
}

/** The last n days, oldest first, each with its summary. */
export function week(entries, today, n = 7) {
  const days = Array.from({ length: n }, (_, i) => addDays(today, i - n + 1))
  const by = new Map(days.map((d) => [d, []]))
  for (const e of entries) if (by.has(e.on_date)) by.get(e.on_date).push(e)
  return days.map((d) => ({ date: d, ...summary(by.get(d)) }))
}

/**
 * Good news, and only good news: the gentlest stretch of seven days in five weeks, once there
 * are enough readings to say so (five this week, three in at least two weeks before). A harder
 * week says nothing. { kind: 'gentlest', avg, before, id } or null.
 */
export function gentleNews(entries, today) {
  const block = (k) => {
    const from = addDays(today, -7 * k - 6), to = addDays(today, -7 * k)
    const p = entries.filter((e) => e.pain != null && e.on_date >= from && e.on_date <= to).map((e) => e.pain)
    return p.length ? { n: p.length, avg: p.reduce((a, b) => a + b, 0) / p.length } : { n: 0, avg: null }
  }
  const now = block(0)
  if (now.n < 5) return null
  const before = [1, 2, 3, 4].map(block).filter((b) => b.n >= 3)
  if (before.length < 2) return null
  const best = Math.min(...before.map((b) => b.avg))
  if (now.avg > best - 0.3) return null
  return { kind: 'gentlest', avg: Math.round(now.avg * 10) / 10, before: Math.round(best * 10) / 10, weeks: before.length + 1, id: `gentle-${today}` }
}

/** Days with only mild pain at most (every reading 3 or under), of the days with readings, lately. */
export function gentleDays(entries, today, n = 7) {
  const w = week(entries, today, n).filter((d) => d.readings)
  return { gentle: w.filter((d) => d.max <= 3).length, of: w.length }
}

// ---- A word after keeping one ------------------------------------------------------------

const KIND = ['Kept. Thank you for looking after yourself.', 'Kept. Every one makes the picture clearer.', 'Got it. One less thing to hold in your head.', 'Kept. Patient work, and it adds up.', 'Noted, and kept just for you.', 'Kept. You’re doing the hard part beautifully.']
/** A short line for the moment, chosen by the time so it changes without repeating at once. */
export function kindWord(row, t = Date.now()) {
  if (row && row.pain != null && row.pain >= 7) return 'Kept. I’m sorry it’s a hard one.'
  if (row && row.pain === 0) return 'Kept. A moment with no pain: lovely.'
  return KIND[Math.floor(t / 60000) % KIND.length]
}

// ---- For the doctor ------------------------------------------------------------------------

/** A stretch of days summed up for a visit: each day, the averages, the words and places, and what was eaten most. */
export function report(entries, from, to) {
  const list = entries.filter((e) => e.on_date >= from && e.on_date <= to).sort(byTime)
  const days = []
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const l = list.filter((e) => e.on_date === d)
    days.push({ date: d, ...summary(l), items: [...new Map(l.flatMap((e) => e.foods || []).map((f) => [keyOf(f), shown(f)])).values()] })
  }
  const count = (field) => [...tally(list, field, Date.parse(to) + DAY, 400).values()].map((x) => ({ label: x.label, n: x.n })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
  const s = summary(list)
  const withPain = days.filter((d) => d.readings)
  return {
    from, to, entries: list.length, days, readings: s.readings, avg: s.avg, max: s.max,
    gentle: withPain.filter((d) => d.max <= 3).length, hard: withPain.filter((d) => d.max >= 7).length, daysWithPain: withPain.length,
    words: count('words').slice(0, 10), body: count('body').slice(0, 10), foods: count('foods').slice(0, 15),
    notes: list.filter((e) => e.note).map((e) => ({ at: e.at, date: e.on_date, pain: e.pain, note: e.note })),
    list,
  }
}

// ---- A gentle check-in --------------------------------------------------------------------

// Pain kept at steady times (and a 0 when there's none) gives a truer picture than pain kept only when it hurts
export const CHECK_INS = [['morning', 8, 11], ['afternoon', 13, 16], ['evening', 19, 22]]
/** The check-in due now, if any: we're in its hours and no pain has been kept since they began. */
export function checkInDue(entries, now = Date.now()) {
  const h = hourAt(now), today = dayAt(now)
  const slot = CHECK_INS.find(([, a, b]) => h >= a && h < b)
  if (!slot) return null
  const from = Date.parse(instantFor(today, `${String(slot[1]).padStart(2, '0')}:00`))
  const kept = entries.some((e) => e.pain != null && Date.parse(e.at) >= from && Date.parse(e.at) <= now + 60e3)
  return kept ? null : slot[0]
}

// ---- A dish from the family cookbook, as what was in it ---------------------------------------

// Words that only say how something is kept or cut, and pantry basics that tell nothing on their own
const BASICS = new Set(['salt', 'kosher salt', 'sea salt', 'black pepper', 'pepper', 'water', 'ice', 'salt and pepper'])
/** A recipe's ingredients as foods: "1 lb salmon fillets, skin on" is "Salmon fillets". */
export function ingredientsOf(groups) {
  const out = []
  for (const g of groups || []) for (const ing of g) {
    const name = tidy(String(ing.item || '').replace(/\(.*?\)/g, ' ').replace(/,.*$/, '').replace(/\b(fresh|large|small|medium|chopped|sliced|minced|diced|grated|shredded|crushed|thinly|finely|roughly|peeled|cooked|raw|organic|boneless|skinless|divided|optional|about|packed|to taste|for serving)\b/gi, ' '), 60)
    if (name && name.length > 1 && !BASICS.has(name.toLowerCase()) && !out.some((x) => keyOf(x) === keyOf(name))) out.push(name)
  }
  return out.slice(0, 30)
}

