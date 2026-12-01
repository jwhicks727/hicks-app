// Made-up notes for Food & Feel's tests (never anyone's real entries, CLAUDE.md).
import { instantFor, dayAt } from '../../src/lib/feel.js'
import { addDays } from '../../src/lib/cal/dates.js'

export function rng(seed) {
  let s = seed >>> 0
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/**
 * `n` days of notes ending the day before `end`: three meals and three pain readings a day.
 * `spice(day index)` says which days have the made-up trigger at dinner; `bump` is how much it
 * raises the next day's pain. Other dinners rotate through a list of foods at random.
 */
export function notes({ words: sayWords = true, n = 70, end = '2026-11-30', seed = 7, trigger = 'Ginger', spice = () => false, bump = 0, extras = ['Salmon', 'Quinoa', 'Spinach', 'Sweet potato', 'Tofu', 'Broccoli', 'Lentils', 'Zucchini', 'Rice noodles', 'Avocado', 'Garlic', 'Lemon'] } = {}) {
  const r = rng(seed), out = []
  const start = addDays(end, -n)
  const hit = new Set()
  for (let i = 0; i < n; i++) {
    const d = addDays(start, i)
    const at = (hm) => instantFor(d, hm)
    out.push({ at: at('07:30'), on_date: d, meal: 'breakfast', foods: ['Oatmeal', 'Chia seeds', 'Almond milk'], pain: null, words: [], body: [], note: null })
    out.push({ at: at('12:30'), on_date: d, meal: 'lunch', foods: ['Brown rice', 'Mahi mahi', 'Olive oil'], pain: null, words: [], body: [], note: null })
    const dinner = [extras[Math.floor(r() * extras.length)], extras[Math.floor(r() * extras.length)]]
    if (spice(i)) { dinner.push(trigger); hit.add(addDays(d, 1)) }
    out.push({ at: at('18:30'), on_date: d, meal: 'dinner', foods: dinner, pain: null, words: [], body: [], note: null })
    for (const hm of ['09:00', '15:00', '21:00']) {
      const base = 3 + (r() < 0.5 ? 0 : 1) + (r() < 0.2 ? 1 : 0) - (r() < 0.2 ? 1 : 0)
      const pain = Math.max(0, Math.min(10, base + (hit.has(d) ? bump : 0)))
      out.push({ at: at(hm), on_date: d, meal: null, foods: [], pain, words: hit.has(d) && bump > 0 && sayWords ? ['Burning'] : [r() < 0.3 ? 'Aching' : 'Dull'], body: hit.has(d) && bump > 0 && sayWords ? ['Stomach'] : ['Back'], note: null })
    }
  }
  return out.map((e) => ({ ...e, on_date: dayAt(e.at) }))
}

/**
 * Made-up notes built to fool a finder: pain in flares (a day-level level that drifts, AR(1)),
 * dinners batch-cooked and eaten as leftovers for three or four days, three readings a day.
 * `effect` plants a real trigger: { food, days(i), bump } raises the next day's pain.
 */
export function world({ n = 120, end = '2026-11-30', seed = 1, phi = 0.75, leftovers = true, effect = null } = {}) {
  const extras = ['Salmon', 'Quinoa', 'Spinach', 'Sweet potato', 'Tofu', 'Broccoli', 'Lentils', 'Zucchini', 'Rice noodles', 'Avocado', 'Garlic', 'Lemon', 'Chicken', 'Kale']
  const r = rng(seed), out = []
  const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())
  let level = 0, batch = null, left = 0
  const start = addDays(end, -n), bumped = new Set()
  for (let i = 0; i < n; i++) {
    const d = addDays(start, i), at = (hm) => instantFor(d, hm)
    level = phi * level + Math.sqrt(1 - phi * phi) * gauss() * 1.3
    const pain = () => Math.max(0, Math.min(10, Math.round(3.5 + level + gauss() * 0.8 + (bumped.has(d) ? effect.bump : 0))))
    out.push({ at: at('07:30'), on_date: d, meal: 'breakfast', foods: ['Oatmeal', 'Chia seeds', 'Almond milk'], pain: null, words: [], body: [], note: null })
    out.push({ at: at('09:00'), on_date: d, meal: null, foods: [], pain: pain(), words: [], body: [], note: null })
    out.push({ at: at('12:30'), on_date: d, meal: 'lunch', foods: ['Brown rice', 'Mahi mahi', 'Olive oil'], pain: null, words: [], body: [], note: null })
    if (!leftovers || left === 0) { batch = [extras[Math.floor(r() * extras.length)], extras[Math.floor(r() * extras.length)]]; left = leftovers ? 3 + Math.floor(r() * 2) : 1 }
    left--
    const dinner = [...batch]
    if (effect && effect.days(i)) { dinner.push(effect.food); bumped.add(addDays(d, 1)) }
    out.push({ at: at('18:30'), on_date: d, meal: 'dinner', foods: dinner, pain: null, words: [], body: [], note: null })
    out.push({ at: at('15:00'), on_date: d, meal: null, foods: [], pain: pain(), words: [], body: [], note: null })
    out.push({ at: at('21:00'), on_date: d, meal: null, foods: [], pain: pain(), words: [], body: [], note: null })
  }
  return out.map((e) => ({ ...e, on_date: dayAt(e.at) }))
}

/**
 * The app as she'd use it: the finder run every `step` days from day `from` to the end, carrying what
 * it noticed from one look to the next. Returns the last answer, and every look that raised an alert.
 */
export async function followAlong(notes, findTriggers, { end = '2026-11-30', n = 120, from = 14, step = 7 } = {}) {
  const start = addDays(end, -n)
  let noticed = {}, confirmed = {}, last = null
  const alerts = []
  for (let k = from; k <= n; k += step) {
    const day = addDays(start, k), cut = Date.parse(instantFor(day, '22:00'))
    last = findTriggers(notes.filter((e) => Date.parse(e.at) <= cut), { now: cut, noticed, confirmed })
    noticed = last.noticed; confirmed = last.confirmed
    if (last.findings.length) alerts.push({ day, ids: last.findings.map((f) => f.id) })
  }
  return { last, alerts }
}
