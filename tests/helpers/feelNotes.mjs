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
