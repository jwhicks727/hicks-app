// The trigger finder (src/lib/triggers.js), on made-up notes only (tests/helpers/feelNotes.mjs).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { findTriggers, permTest, bh, binomTail, fisherMore, solve, testStatus, rationale, NEED } from '../src/lib/triggers.js'
import { notes } from './helpers/feelNotes.mjs'
import { instantFor } from '../src/lib/feel.js'

const now = Date.parse('2026-11-30T20:00:00Z')
const days = [3, 14, 25, 33, 41, 50, 58, 64]

test('the statistics: a permutation test, Benjamini-Hochberg, binomial and Fisher tails, a solver', () => {
  assert.ok(permTest([5, 6, 7, 6, 5, 7], [1, 2, 1, 2, 1, 2, 1, 2], 3).p < 0.01)
  assert.ok(permTest([1, 2, 1], [2, 1, 2, 1, 2], 3).p > 0.3)
  assert.equal(permTest([1, 2, 1], [2, 1], 3).p, permTest([1, 2, 1], [2, 1], 3).p, 'seeded: the same answer every time')
  assert.deepEqual(bh([0.01, 0.04, 0.03, 0.2]).map((q) => +q.toFixed(3)), [0.04, 0.053, 0.053, 0.2])
  assert.ok(Math.abs(binomTail(3, 3, 0.1) - 0.001) < 1e-9)
  assert.ok(Math.abs(fisherMore(3, 0, 0, 3) - 0.05) < 1e-9)
  assert.deepEqual(solve([[2, 0], [0, 4]], [2, 8]).map((x) => +x.toFixed(6)), [1, 2])
})

test('nothing until two weeks of notes, and it says how far along', () => {
  const r = findTriggers(notes({ n: 9 }), { now })
  assert.equal(r.ready, false)
  assert.equal(r.need.days, NEED.days)
  assert.equal(r.need.haveDays, 9)
  assert.deepEqual(r.findings, [])
})

test('a food that raises the next day’s pain is found, with its reasons and the story of coming back to it', () => {
  const r = findTriggers(notes({ spice: (i) => days.includes(i), bump: 3 }), { now })
  assert.equal(r.ready, true)
  assert.equal(r.findings.length, 1)
  const f = r.findings[0]
  assert.equal(f.id, 'food:ginger:up')
  assert.equal(f.tier, 'likely')
  assert.equal(f.pain.window, 'next')
  assert.ok(f.pain.halves.holds, 'it holds in both halves')
  assert.ok(f.lines.some((l) => /^The day after you had ginger, your pain ran \d\.\d above your usual/.test(l)))
  assert.ok(f.lines.some((l) => /^You hadn’t had ginger for \d+ days before \w{3} \d+\. You had some at .+ your pain was \d+, when your usual then was/.test(l)))
  assert.ok(f.lines.some((l) => /you call it burning/.test(l)), 'the kind of pain afterwards')
  assert.ok(f.lines.some((l) => /in your stomach/.test(l)), 'and where')
  assert.ok(f.lines.some((l) => /stands clear of chance even allowing for all of them/.test(l)))
})

test('plain noise raises no alert: no trigger is invented, however many foods are compared', () => {
  for (let s = 1; s <= 25; s++) {
    const r = findTriggers(notes({ seed: s * 17 + 3 }), { now })
    assert.deepEqual(r.findings.map((f) => f.id), [], `seed ${s}`)
  }
})

test('two foods always eaten together are one finding, said as not yet told apart', () => {
  const n = notes({ spice: (i) => days.includes(i), bump: 3, extras: ['Salmon', 'Quinoa', 'Spinach', 'Sweet potato', 'Tofu', 'Broccoli', 'Lentils', 'Zucchini'] })
  for (const e of n) if (e.foods.includes('Ginger')) e.foods.push('Garlic')
  const r = findTriggers(n, { now })
  const all = [...r.findings, ...r.watching].filter((f) => ['ginger', 'garlic'].includes(f.key))
  assert.equal(all.length, 1)
  assert.ok(all[0].together)
  assert.ok(all[0].lines.some((l) => /can’t tell which of the two it is yet/.test(l)))
})

test('a food eaten alongside but cleared on its own days is left out, and the real one named', () => {
  const n = notes({ spice: (i) => days.includes(i), bump: 3, extras: ['Salmon', 'Quinoa', 'Spinach', 'Sweet potato', 'Tofu', 'Broccoli', 'Lentils', 'Zucchini'] })
  let c = 0
  for (const e of n) { if (e.foods.includes('Ginger')) e.foods.push('Garlic'); else if (e.meal === 'dinner' && c++ % 9 === 0) e.foods.push('Garlic') }
  const r = findTriggers(n, { now })
  assert.deepEqual([...r.findings, ...r.watching].map((f) => f.key), ['ginger'])
  assert.ok(r.findings[0].lines.some((l) => /garlic without ginger \d+ times, and your pain .* So it looks like the ginger/.test(l)))
})

test('a habit worked out from the times is found too: eating late, then a harder next day', () => {
  const n = notes({ seed: 99 })
  const late = new Set()
  let i = 0
  for (const e of n) if (e.meal === 'dinner' && i++ % 5 === 0) { e.at = instantFor(e.on_date, '21:15'); late.add(e.on_date) }
  const next = (d) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10) }
  const after = new Set([...late].map(next))
  for (const e of n) if (e.pain != null && after.has(e.on_date) && e.at < instantFor(e.on_date, '20:00')) e.pain = Math.min(10, e.pain + 3)
  const r = findTriggers(n, { now })
  assert.ok(r.findings.some((f) => f.id === 'habit:@late:up'))
  assert.ok(r.findings.find((f) => f.id === 'habit:@late:up').lines[0].startsWith('The day after eating late'))
})

test('a food that keeps company with easier days is a helper, never an alert of harm', () => {
  const easy = new Set([2, 6, 9, 15, 20, 24, 30, 35, 40, 47, 53, 59, 63, 67])
  const r = findTriggers(notes({ seed: 41, trigger: 'Turmeric', spice: (i) => easy.has(i), bump: -2 }), { now })
  const f = r.findings.find((x) => x.key === 'turmeric')
  assert.equal(f.direction, 'helper')
  assert.match(f.lines[0], /below your usual/)
})

test('it is quick enough for a phone: a year of notes in well under a few seconds here', () => {
  const t0 = Date.now()
  findTriggers(notes({ n: 365, seed: 3, spice: (i) => i % 9 === 0, bump: 2 }), { now })
  assert.ok(Date.now() - t0 < 4000)
})

test('the results can cross to and from a worker: plain data, no Sets or Maps', () => {
  const r = findTriggers(notes({ spice: (i) => days.includes(i), bump: 3 }), { now })
  assert.deepEqual(JSON.parse(JSON.stringify(r)), r)
})

test('a week without, then once more: where a test is, and what it showed', () => {
  const n = notes({ n: 40, end: '2026-11-30', spice: (i) => i < 20 && i % 3 === 0, bump: 0 })
  // made up: easier days in the week without, a hard day after trying it again
  const test0 = { key: 'ginger', label: 'Ginger', start: '2026-11-15', days: 7 }
  const w = testStatus(test0, n, Date.parse('2026-11-18T20:00:00Z'))
  assert.equal(w.phase, 'without')
  assert.equal(w.day, 4)
  const tryIt = testStatus(test0, n, Date.parse('2026-11-23T20:00:00Z'))
  assert.equal(tryIt.phase, 'try')
  const more = n.map((e) => ({ ...e }))
  for (const e of more) if (e.pain != null && e.on_date >= '2026-11-15' && e.on_date <= '2026-11-21') e.pain = 1
  more.push({ at: instantFor('2026-11-24', '18:30'), on_date: '2026-11-24', meal: 'dinner', foods: ['Ginger'], pain: null, words: [], body: [], note: null })
  for (const e of more) if (e.pain != null && e.on_date === '2026-11-25') e.pain = 8
  const done = testStatus(test0, more, Date.parse('2026-11-30T20:00:00Z'))
  assert.equal(done.phase, 'done')
  assert.equal(done.verdict, 'trigger')
})

test('the reasons never claim more than the numbers: a watching one says it isn’t sure', () => {
  const f = { kind: 'food', key: 'x', label: 'Tomato', tier: 'watching', q: 0.08, pain: { window: 'next', meanA: 1.1, meanB: -0.1, a: 4, b: 50, effect: 1.2, p: 0.004, others: [], halves: null, adj: null }, kinds: [] }
  const lines = rationale(f, { checked: { pain: 40 } })
  assert.match(lines[lines.length - 1], /^Not sure yet/)
  assert.ok(!lines.some((l) => /stands clear of chance/.test(l)))
})

test('the finder never leaves the phone: no network call in it, and no Edge Function reads Food & Feel', () => {
  for (const f of ['src/lib/triggers.js', 'src/lib/feel.js', 'src/lib/triggerWorker.js']) {
    const s = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
    assert.doesNotMatch(s, /fetch\(|supabase|XMLHttpRequest|askClaude/, f)
  }
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]))
  for (const f of walk(new URL('../supabase/functions', import.meta.url).pathname)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /feel_entries|feel_settings/, f)
})
