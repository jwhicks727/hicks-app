// Putting a food to the test (src/lib/feelTests.js), on made-up entries only.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makePlan, movePlan, calmNow, planStatus, planText, planIcs, stepWords, avoid, unavoid, dueToRetry, suggestions, VERDICTS, RAMP } from '../src/lib/feelTests.js'
import { instantFor } from '../src/lib/feel.js'
import { addDays } from '../src/lib/cal/dates.js'

const e = (date, hm, extra = {}) => ({ at: instantFor(date, hm), on_date: date, meal: null, foods: [], pain: null, words: [], body: [], note: null, ...extra })

test('a plan is rounds of a stretch with (a little, more, a normal amount, two rest days) and three days without, in a random order each round', () => {
  const p = makePlan({ label: 'ginger', start: '2026-12-03', seed: 5 })
  assert.equal(p.days.length, 24)
  assert.equal(p.label, 'Ginger')
  assert.equal(p.order.length, 6)
  for (let i = 0; i < 3; i++) assert.deepEqual([...p.order.slice(i * 2, i * 2 + 2)].sort(), ['with', 'without'], 'one of each in every round')
  const withs = p.days.filter((d) => d.phase === 'with')
  assert.deepEqual(withs.map((d) => d.amount), [0, 1, 2, 0, 1, 2, 0, 1, 2])
  assert.equal(p.days.filter((d) => d.phase === 'rest').length, 6)
  assert.equal(p.days[23].date, '2026-12-26')
  // Another seed can put them in another order; the same seed always the same
  assert.deepEqual(makePlan({ label: 'ginger', start: '2026-12-03', seed: 5 }).order, p.order)
  const orders = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((s) => makePlan({ label: 'g', start: '2026-12-03', seed: s }).order.join()))
  assert.ok(orders.size > 1)
  assert.equal(movePlan(p, '2026-12-10').days[0].date, '2026-12-10')
  assert.deepEqual(movePlan(p, '2026-12-10').order, p.order)
})

test('a test starts only with two weeks of readings, and her pain settled to its usual', () => {
  const today = '2026-11-30'
  const days = (n, pain, endBack = 0) => Array.from({ length: n }, (_, i) => e(addDays(today, -i - endBack), '09:00', { pain }))
  assert.equal(calmNow(days(9, 3), today).ready, false)
  assert.match(calmNow(days(9, 3), today).why, /two weeks of pain readings/)
  assert.equal(calmNow(days(20, 3), today).ok, true)
  const flare = [...days(16, 3, 4), ...days(4, 7)]
  const c = calmNow(flare, today)
  assert.equal(c.ok, false)
  assert.match(c.why, /running above your usual/)
})

test('where a plan is: today’s step, slips and missed days, each round’s two stretches, and what it showed', () => {
  const p = makePlan({ label: 'Ginger', start: '2026-12-01', seed: 3 })
  const notes = []
  for (const d of p.days) {
    if (d.phase === 'with') notes.push(e(d.date, '18:30', { foods: ['Ginger'], meal: 'dinner' }))
    const pain = d.phase === 'without' ? 2 : 5 // made up: harder in the stretches with it
    for (const hm of ['09:00', '15:00', '21:00']) notes.push(e(d.date, hm, { pain }))
  }
  const mid = planStatus(p, notes, p.days[4].date)
  assert.equal(mid.phase, 'running')
  assert.equal(mid.dayNo, 5)
  assert.ok(mid.step)
  assert.equal(planStatus(p, notes, '2026-11-29').phase, 'ahead')
  const done = planStatus(p, notes, '2026-12-30')
  assert.equal(done.phase, 'done')
  assert.equal(done.verdict, 'trigger')
  assert.equal(done.counted, 3)
  assert.match(VERDICTS.trigger('ginger', done), /higher in the stretches with ginger in every round that counted \(3 of 3\)/)
  // A slip in a without stretch takes that round out
  const slip = [...notes, e(p.days.find((d) => d.phase === 'without').date, '12:00', { foods: ['Ginger tea'] })]
  const s2 = planStatus(p, slip, '2026-12-30')
  assert.equal(s2.rounds.filter((r) => r.counts).length, 3, '"Ginger tea" is not ginger')
  const real = [...notes, e(p.days.find((d) => d.phase === 'without').date, '12:00', { foods: ['ginger'] })]
  assert.equal(planStatus(p, real, '2026-12-30').rounds.filter((r) => r.counts).length, 2)
  // No difference
  const flat = notes.map((x) => (x.pain != null ? { ...x, pain: 3 } : x))
  assert.equal(planStatus(p, flat, '2026-12-30').verdict, 'none')
})

test('the plan to hand over says when it’s needed, how much, and when none at all', () => {
  const p = makePlan({ label: 'Ginger', start: '2026-12-03', seed: 5 })
  const t = planText(p, 'Laurie')
  assert.match(t, /^Laurie’s ginger test \(from Food & Feel\)/)
  assert.match(t, /Ginger needed on 9 days:/)
  assert.ok(t.includes(`• ${'Thu Dec 3'}: ${RAMP[0]}`) || t.includes(': a little'))
  assert.match(t, /No ginger at all on the other days: /)
  const ics = planIcs(p, 'Laurie')
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 9)
  assert.match(ics, /SUMMARY:Ginger for Laurie: a little/)
  assert.doesNotMatch(ics, /pain/i, 'the calendar file says nothing of her pain')
  assert.match(stepWords({ phase: 'with', amount: 1 }, 'Ginger'), /^Have a bit more ginger than yesterday\.$/)
  assert.match(stepWords({ phase: 'rest' }, 'Ginger'), /rest day/)
})

test('what she avoids gets a day to try again; three or more and the screen suggests a word with her doctor', () => {
  let list = avoid([], 'Ginger', '2026-11-30')
  assert.equal(list[0].retry, '2027-01-11')
  list = avoid(list, 'ginger', '2026-12-01')
  assert.equal(list.length, 1, 'once each')
  assert.deepEqual(dueToRetry(list, '2027-01-12').map((x) => x.key), ['ginger'])
  assert.deepEqual(unavoid(list, 'ginger'), [])
})

test('suggestions: the finder’s alerts first, then what it watches, then what’s due to try again; never what’s under test', () => {
  const found = { findings: [{ id: 'food:ginger:up', key: 'ginger', label: 'Ginger', kind: 'food', direction: 'trigger', tier: 'likely' }],
    watching: [{ id: 'family:#alliums:up', key: '#alliums', label: 'Garlic and onion family', kind: 'family', direction: 'trigger', tier: 'watching', members: ['Garlic', 'Onion'] },
      { id: 'habit:@late:up', key: '@late', label: 'Eating late', kind: 'habit', direction: 'trigger', tier: 'watching' },
      { id: 'food:tofu:down', key: 'tofu', label: 'Tofu', kind: 'food', direction: 'helper', tier: 'watching' }] }
  const prefs = { avoiding: [{ key: 'dairy', label: 'Dairy', since: '2026-10-01', retry: '2026-11-12' }] }
  assert.deepEqual(suggestions(found, prefs, '2026-11-30').map((s) => [s.label, s.from]), [['Ginger', 'alert'], ['Garlic', 'watching'], ['Dairy', 'retry']])
  assert.deepEqual(suggestions(found, { ...prefs, test: { key: 'ginger' } }, '2026-11-30').map((s) => s.label), ['Garlic', 'Dairy'])
})
