// Food & Feel's logging and learning (src/lib/feel.js), on made-up entries only.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { keyOf, splitItems, addItems, buttons, suggest, usuals, mealAt, cleanEntry, saveWords, painColour, inkOn, retryable, enqueue, dequeue, summary, week, gentleNews, report, kindWord, STARTERS, instantFor, dayAt, tally } from '../src/lib/feel.js'

const now = Date.parse('2026-11-30T20:00:00Z')
const e = (date, hm, foods = [], extra = {}) => ({ at: instantFor(date, hm), on_date: date, meal: mealAt(+hm.slice(0, 2)), foods, pain: null, words: [], body: [], note: null, ...extra })

test('the same thing written differently is one thing', () => {
  assert.equal(keyOf('oat meal'), keyOf('Oatmeal'))
  assert.equal(keyOf('Egg white'), keyOf('egg whites'))
  assert.equal(keyOf('Mahi-mahi'), keyOf('mahi mahi'))
  assert.equal(keyOf('berries'), keyOf('Berry'))
  assert.equal(keyOf('cookies'), keyOf('cookie'))
  assert.equal(keyOf('tomatoes'), keyOf('tomato'))
  assert.equal(keyOf('Jalapeño'), keyOf('jalapeno'))
  assert.notEqual(keyOf('hummus'), keyOf('humm'))
  assert.notEqual(keyOf('peas'), keyOf('peanuts'))
})

test('several typed at once come apart on commas, never on "and"', () => {
  assert.deepEqual(splitItems('salmon, quinoa;lemon\n mac and cheese + tea'), ['salmon', 'quinoa', 'lemon', 'mac and cheese', 'tea'])
  assert.deepEqual(addItems(['Oatmeal'], ['oat meal', 'Chia seeds']), ['Oatmeal', 'Chia seeds'])
})

test('Jason’s seven are the first buttons, in his order, before anything is written', () => {
  assert.deepEqual(buttons([], 'foods', { now }).map((b) => b.label), STARTERS.foods)
  assert.deepEqual(STARTERS.foods, ['Brown rice', 'Mahi mahi', 'Olive oil', 'Almond milk', 'Chia seeds', 'Oatmeal', 'Egg whites'])
})

test('something written on two different days becomes a button by itself; once is not enough', () => {
  const once = [e('2026-11-28', '12:30', ['Salmon'])]
  assert.ok(!buttons(once, 'foods', { now }).some((b) => b.label === 'Salmon'))
  const twice = [...once, e('2026-11-29', '18:30', ['salmon'])]
  const b = buttons(twice, 'foods', { now }).find((x) => x.key === keyOf('salmon'))
  assert.ok(b && b.learned && b.fresh, 'learned, and new for a few days')
  // Twice on one day is still one day
  assert.ok(!buttons([e('2026-11-28', '12:30', ['Tea']), e('2026-11-28', '18:30', ['Tea'])], 'foods', { now }).some((x) => x.label === 'Tea'))
  // Pain words learn the same way
  const w = [e('2026-11-27', '09:00', [], { pain: 5, words: ['Pins and needles'] }), e('2026-11-29', '09:00', [], { pain: 4, words: ['pins and needles'] })]
  assert.ok(buttons(w, 'words', { now }).some((x) => x.label === 'Pins and needles' && x.learned))
})

test('the buttons are ordered for the hour: breakfast things first at breakfast, dinner things at dinner', () => {
  const list = []
  for (let i = 1; i <= 10; i++) {
    const d = `2026-11-${String(i + 15).padStart(2, '0')}`
    list.push(e(d, '07:30', ['Oatmeal', 'Blueberries']), e(d, '18:30', ['Salmon', 'Asparagus']))
  }
  const morning = buttons(list, 'foods', { now, meal: 'breakfast' }).map((b) => b.label)
  const evening = buttons(list, 'foods', { now, meal: 'dinner' }).map((b) => b.label)
  assert.ok(morning.indexOf('Blueberries') < morning.indexOf('Salmon'))
  assert.ok(evening.indexOf('Salmon') < evening.indexOf('Blueberries'))
})

test('a button taken away stays away, even if it is written again; one added by hand appears at once', () => {
  const list = [e('2026-11-27', '12:00', ['Brown rice', 'Kale']), e('2026-11-28', '12:00', ['Brown rice', 'Kale'])]
  const prefs = { chips: { foods: { hidden: ['brown rice'], pinned: ['Bone broth'] } } }
  const labels = buttons(list, 'foods', { now, prefs }).map((b) => b.label)
  assert.ok(!labels.includes('Brown rice'))
  assert.ok(labels.includes('Bone broth') && labels.includes('Kale'))
})

test('typing suggests what she has written before, best match first, never what’s already in', () => {
  const list = [e('2026-11-27', '12:00', ['Sweet potato']), e('2026-11-28', '12:00', ['Sweet potato', 'Spinach'])]
  const s = suggest('sp', list, 'foods', { now })
  assert.deepEqual(s.map((x) => x.label).slice(0, 1), ['Spinach'])
  assert.ok(suggest('pot', list, 'foods', { now }).some((x) => x.label === 'Sweet potato'), 'a word inside matches too')
  assert.ok(!suggest('sp', list, 'foods', { now, exclude: ['spinach'] }).some((x) => x.label === 'Spinach'))
  assert.deepEqual(suggest('', list, 'foods', { now }), [])
})

test('the same plate three times becomes one button: her usual breakfast', () => {
  const list = ['2026-11-25', '2026-11-26', '2026-11-28'].map((d) => e(d, '07:30', ['Oatmeal', 'Chia seeds', 'Almond milk']))
  const u = usuals(list, { now, meal: 'breakfast' })
  assert.equal(u.length, 1)
  assert.equal(u[0].title, 'Your usual breakfast')
  assert.deepEqual([...u[0].items].sort(), ['Almond milk', 'Chia seeds', 'Oatmeal'])
  assert.deepEqual(usuals(list.slice(0, 2), { now }), [], 'twice is not yet a usual')
})

test('the meal is guessed from the hour', () => {
  assert.deepEqual([6, 12, 15.5, 19, 23].map(mealAt), ['breakfast', 'lunch', 'snack', 'dinner', 'snack'])
})

test('an entry is kept tidy: once each, a meal only with food, the day at home, nothing empty', () => {
  assert.equal(cleanEntry({ at: '2026-11-30T20:00:00Z', foods: [' ', ''], pain: null, note: '  ' }), null)
  const r = cleanEntry({ at: '2026-12-01T06:30:00Z', meal: 'dinner', foods: ['Kale', 'kale ', 'Oat meal'], pain: 4, words: ['Sharp'], body: [], note: ' ok ' })
  assert.deepEqual(r.foods, ['Kale', 'Oat meal'])
  assert.equal(r.on_date, '2026-11-30', 'half past ten at night at home is still the 30th')
  assert.equal(r.note, 'ok')
  assert.equal(cleanEntry({ at: '2026-11-30T20:00:00Z', meal: 'lunch', foods: [], pain: 3 }).meal, null)
  assert.equal(cleanEntry({ at: '2026-11-30T20:00:00Z', foods: [], pain: 11 }), null, 'pain is 0 to 10')
  assert.equal(saveWords({ foods: ['x'], pain: 2 }), 'Keep both')
  assert.equal(saveWords({ foods: [], pain: 2 }), 'Keep how I feel')
})

test('the pain scale’s colours run calm to deep, with words that can be read on each', () => {
  assert.notEqual(painColour(0), painColour(10))
  assert.equal(inkOn(4), '#2B2019')
  assert.equal(inkOn(10), 'var(--on-colour)')
})

test('a save that can’t go yet waits; one the database refused does not', () => {
  assert.ok(retryable({ message: 'TypeError: Failed to fetch' }))
  assert.ok(!retryable({ message: 'new row violates check constraint', code: '23514' }))
  const q = enqueue([], { at: '2026-11-30T20:00:00Z', pain: 3 })
  assert.equal(q.length, 1)
  assert.deepEqual(dequeue(q, q[0].qid), [])
})

test('a day and a week in numbers', () => {
  const list = [e('2026-11-30', '09:00', [], { pain: 2 }), e('2026-11-30', '15:00', [], { pain: 6 }), e('2026-11-30', '12:00', ['Kale'])]
  const s = summary(list)
  assert.deepEqual([s.readings, s.max, s.min, s.avg, s.meals], [2, 6, 2, 4, 1])
  const w = week(list, '2026-11-30')
  assert.equal(w.length, 7)
  assert.equal(w[6].max, 6)
})

test('good news only: the gentlest week in five is cheered, a harder one is quiet', () => {
  const mk = (from, n, pain) => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(2026, 10, from + i)).toISOString().slice(0, 10); return e(d, '09:00', [], { pain }) })
  const gentle = [...mk(2, 7, 5), ...mk(9, 7, 5), ...mk(16, 7, 5), ...mk(24, 7, 2)]
  assert.equal(gentleNews(gentle, '2026-11-30').kind, 'gentlest')
  const harder = [...mk(2, 7, 2), ...mk(9, 7, 2), ...mk(16, 7, 2), ...mk(24, 7, 6)]
  assert.equal(gentleNews(harder, '2026-11-30'), null)
})

test('a report for the doctor covers each day of the stretch', () => {
  const list = [e('2026-11-28', '09:00', [], { pain: 7, words: ['Burning'], body: ['Stomach'] }), e('2026-11-29', '12:00', ['Kale'])]
  const r = report(list, '2026-11-27', '2026-11-30')
  assert.equal(r.days.length, 4)
  assert.equal(r.hard, 1)
  assert.equal(r.words[0].label, 'Burning')
  assert.equal(r.foods[0].label, 'Kale')
})

test('a kind word after keeping one, gentler after a hard reading', () => {
  assert.match(kindWord({ pain: 8 }), /sorry/)
  assert.match(kindWord({ pain: 0 }), /no pain/)
  assert.ok(kindWord({ pain: 3 }, 0).length > 4)
})

test('the day at home and tallies are by her own spelling', () => {
  assert.equal(dayAt('2026-12-01T07:59:00Z'), '2026-11-30')
  const t = tally([e('2026-11-28', '12:00', ['oat meal']), e('2026-11-29', '12:00', ['oat meal']), e('2026-11-29', '18:00', ['Oatmeal'])], 'foods', now)
  assert.equal(t.get(keyOf('oatmeal')).label, 'Oat meal')
})

test('amounts and quick notes are kept tidy: an amount only for a food still there, a note only from the list', async () => {
  const { cleanEntry, nextAmount, checkInDue, TAGS } = await import('../src/lib/feel.js')
  const r = cleanEntry({ at: '2026-11-30T20:00:00Z', foods: ['Garlic', 'Rice'], portions: { garlic: 'lot', Kale: 'little', Rice: 'huge' }, tags: ['sleep', 'nonsense'], pain: 3 })
  assert.deepEqual(r.portions, { Garlic: 'lot' })
  assert.deepEqual(r.tags, ['sleep'])
  assert.ok(cleanEntry({ at: '2026-11-30T20:00:00Z', foods: [], pain: null, tags: ['sleep'] }), 'a note about the day alone is worth keeping')
  assert.deepEqual([undefined, 'lot', 'little'].map(nextAmount), ['lot', 'little', null])
  assert.deepEqual(TAGS.map(([k]) => k), ['meds', 'sleep', 'stress', 'period'], 'the keys the database accepts')
  const at9 = Date.parse(instantFor('2026-11-30', '09:30'))
  assert.equal(checkInDue([], at9), 'morning')
  assert.equal(checkInDue([e('2026-11-30', '08:15', [], { pain: 0 })], at9), null, 'a 0 counts')
  assert.equal(checkInDue([], Date.parse(instantFor('2026-11-30', '12:00'))), null, 'between check-ins, nothing')
})

test('a cookbook recipe’s ingredients become foods: amounts, cuts and pantry basics left out', async () => {
  const { ingredientsOf } = await import('../src/lib/feel.js')
  const { parseRecipe } = await import('../src/lib/kitchen/recipe.js')
  const md = '# Lemon garlic salmon\n\nServes 2\n\n## Ingredients\n\n- 1 lb salmon fillets, skin on\n- 3 cloves garlic, minced\n- 1 lemon (zest and juice)\n- Kosher salt\n- 2 tbsp olive oil\n\n## Steps\n\n1. Cook it.'
  assert.deepEqual(ingredientsOf(parseRecipe(md).groups), ['salmon fillets', 'garlic', 'lemon', 'olive oil'])
})
