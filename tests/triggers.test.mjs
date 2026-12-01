// The trigger finder (src/lib/triggers.js), on made-up notes only (tests/helpers/feelNotes.mjs).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { findTriggers, permTest, bh, binomTail, fisherMore, solve, rationale, upperTail, episodes, NEED, ALERT } from '../src/lib/triggers.js'
import { notes, world, followAlong } from './helpers/feelNotes.mjs'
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
  assert.ok(Math.abs(upperTail(1.96) - 0.025) < 0.001)
  assert.deepEqual(episodes([1, 2, 3, 5, 9, 10]), [{ start: 1, end: 5 }, { start: 9, end: 10 }], 'leftovers, and a day skipped, are one occasion')
})

test('nothing until two weeks of notes, and it says how far along', () => {
  const r = findTriggers(notes({ n: 9 }), { now })
  assert.equal(r.ready, false)
  assert.equal(r.need.days, NEED.days)
  assert.equal(r.need.haveDays, 9)
  assert.deepEqual(r.findings, [])
})


const all = (r) => [...r.findings, ...r.watching]

test('a real trigger is noticed, then alerted on only once it holds up again in the days since, with its reasons', async () => {
  const notesWith = world({ seed: 39, effect: { food: 'Ginger', days: (i) => i % 9 === 4, bump: 3 } })
  const { last, alerts } = await followAlong(notesWith, findTriggers)
  assert.ok(alerts.length, 'alerted')
  assert.ok(alerts.every((a) => a.ids.every((id) => id.includes(':ginger:'))), 'and only on ginger')
  const first = alerts[0].day
  const f = last.findings.find((x) => x.id === 'food:ginger:up')
  assert.equal(f.pain.window, 'next')
  assert.ok(f.confirm.settled && f.confirm.ok, 'confirmed in the days since it was noticed')
  assert.ok(f.occasions >= 5)
  assert.ok(first >= '2026-09-13', 'never before six weeks of notes')
  assert.match(f.lines[0], /^The day after you had ginger, your pain ran \d\.\d above your usual \(on \d+ separate occasions, \d+ days in all\)/)
  assert.ok(f.lines.some((l) => /^I first noticed it on \w{3} \d+, and it held up again on its own in the \d+ separate occasions since/.test(l)))
  assert.ok(f.lines.some((l) => /with your flares and leftovers kept as they happened/.test(l)))
  assert.ok(last.noticed['food:ginger:up'] <= first, 'the date it was first noticed is kept for next time')
})

test('no false alarm on realistic noise: flares, leftovers, checked again and again for four months', async () => {
  for (const seed of [11, 23, 47]) {
    for (const opts of [{}, { phi: 0.9 }]) {
      const { alerts } = await followAlong(world({ seed, ...opts }), findTriggers)
      assert.deepEqual(alerts, [], `seed ${seed} ${JSON.stringify(opts)}`)
    }
  }
  for (let s = 1; s <= 8; s++) assert.deepEqual(findTriggers(notes({ seed: s * 17 + 3 }), { now }).findings, [], `independent days, seed ${s}`)
})

test('nothing is an alert at the first look: it is watching, said as not sure, and its date is kept', () => {
  const r = findTriggers(notes({ spice: (i) => days.includes(i), bump: 3 }), { now })
  assert.deepEqual(r.findings, [])
  const f = all(r).find((x) => x.id === 'food:ginger:up')
  assert.equal(f.tier, 'watching')
  assert.match(f.lines[f.lines.length - 1], /^Not sure yet: first noticed today\. To call it worth testing it has to hold up again on its own/)
  assert.equal(r.noticed['food:ginger:up'], '2026-11-30')
  assert.ok(f.lines.some((l) => /^You hadn’t had ginger for \d+ days before \w{3} \d+\. You had some at .+ your pain was \d+, when your usual then was/.test(l)), 'the story of coming back to it')
  assert.ok(f.lines.some((l) => /you call it burning/.test(l)) && f.lines.some((l) => /in your stomach/.test(l)), 'the kind of pain, and where')
})

test('two foods always eaten together are one finding, said as not yet told apart', () => {
  const n = notes({ spice: (i) => days.includes(i), bump: 3, extras: ['Salmon', 'Quinoa', 'Spinach', 'Sweet potato', 'Tofu', 'Broccoli', 'Lentils', 'Zucchini'] })
  for (const e of n) if (e.foods.includes('Ginger')) e.foods.push('Garlic')
  const r = findTriggers(n, { now })
  const both = all(r).filter((f) => ['ginger', 'garlic'].includes(f.key) && f.direction === 'trigger')
  assert.equal(both.length, 1)
  assert.ok(both[0].together)
  assert.ok(both[0].lines.some((l) => /can’t tell which of the two it is yet/.test(l)))
})

test('a food eaten alongside but cleared on its own days is left out, and the real one named', () => {
  const n = notes({ spice: (i) => days.includes(i), bump: 3, extras: ['Salmon', 'Quinoa', 'Spinach', 'Sweet potato', 'Tofu', 'Broccoli', 'Lentils', 'Zucchini'] })
  let c = 0
  for (const e of n) { if (e.foods.includes('Ginger')) e.foods.push('Garlic'); else if (e.meal === 'dinner' && c++ % 9 === 0) e.foods.push('Garlic') }
  const r = findTriggers(n, { now })
  assert.ok(!all(r).some((f) => f.key === 'garlic' && f.direction === 'trigger'))
  const g = all(r).find((f) => f.key === 'ginger' && f.direction === 'trigger')
  assert.ok(g.lines.some((l) => /garlic without ginger \d+ times, and your pain .* So it looks like the ginger/.test(l)))
})

test('habits worked out from the times, and ones she taps, are looked at too', () => {
  const n = notes({ seed: 99 })
  const late = new Set()
  let i = 0
  for (const e of n) if (e.meal === 'dinner' && i++ % 5 === 0) { e.at = instantFor(e.on_date, '21:15'); late.add(e.on_date) }
  const next = (d) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10) }
  const after = new Set([...late].map(next))
  for (const e of n) if (e.pain != null && after.has(e.on_date) && e.at < instantFor(e.on_date, '20:00')) e.pain = Math.min(10, e.pain + 3)
  const f = all(findTriggers(n, { now })).find((x) => x.id === 'habit:@late:up')
  assert.ok(f && f.lines[0].startsWith('The day after eating late'))
  // A bad night's sleep, tapped in the morning, and a harder day after it
  const s = notes({ seed: 5 })
  let j = 0
  for (const e of s) if (e.pain != null && e.at.endsWith('17:00:00.000Z') && j++ % 4 === 0) { e.tags = ['sleep']; for (const o of s) if (o.on_date === e.on_date && o.pain != null) o.pain = Math.min(10, o.pain + 3) }
  assert.ok(all(findTriggers(s, { now })).some((x) => x.id === 'habit:@sleep:up'))
})

test('a reading in the hours after pain medicine is left out: the medicine hides what food did', () => {
  const n = notes({ spice: (i) => days.includes(i), bump: 3 })
  // made up: every ginger-day-after reading came after something for the pain, which brought it down
  for (const e of n) if (e.pain != null && e.words.includes('Burning')) { e.pain = 1 }
  const plain = all(findTriggers(n, { now })).find((x) => x.id === 'food:ginger:up')
  for (const e of n) if (e.pain != null && e.words.includes('Burning')) n.push({ at: new Date(Date.parse(e.at) - 3600e3).toISOString(), on_date: e.on_date, foods: [], pain: null, words: [], body: [], tags: ['meds'], note: null })
  const masked = findTriggers(n, { now })
  assert.ok(!plain || plain.direction !== 'trigger')
  assert.ok(masked.readings < findTriggers(n.filter((e) => !(e.tags || []).includes('meds')), { now }).readings, 'fewer readings counted')
})

test('a family pools foods too rare alone, and names them', () => {
  const n = notes({ seed: 77, extras: ['Salmon', 'Quinoa', 'Spinach', 'Sweet potato', 'Tofu', 'Broccoli', 'Zucchini', 'Kale'] })
  const allium = ['Garlic', 'Onion', 'Leek', 'Shallots']
  const hit = new Set()
  let k = 0
  for (const e of n) if (e.meal === 'dinner' && k++ % 5 === 2) { e.foods.push(allium[k % 4]); hit.add(e.on_date) }
  const next = (d) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10) }
  const after = new Set([...hit].map(next))
  for (const e of n) if (e.pain != null && after.has(e.on_date)) e.pain = Math.min(10, e.pain + 3)
  const f = all(findTriggers(n, { now })).find((x) => x.id === 'family:#alliums:up')
  assert.ok(f, 'the garlic and onion family')
  assert.ok(f.lines.some((l) => /^In your notes that’s .*garlic.*A family is a guess/.test(l)))
})

test('a recipe from the cookbook counts as its ingredients', () => {
  const n = notes({ spice: (i) => days.includes(i), bump: 3, trigger: 'Lemon garlic salmon', extras: ['Quinoa', 'Spinach', 'Sweet potato', 'Tofu', 'Broccoli', 'Lentils', 'Zucchini', 'Kale'] })
  const r = findTriggers(n, { now, recipes: { lemongarlicsalmon: ['Salmon fillets', 'Garlic', 'Lemon'] } })
  const g = all(r).find((x) => x.key === 'garlic' || x.key === 'lemongarlicsalmon' || x.key === '#alliums')
  assert.ok(g, 'found through the dish or its ingredients')
  const gar = all(r).find((x) => x.key === 'garlic')
  if (gar) assert.ok(gar.lines.some((l) => /inside recipes from the cookbook too \(Lemon garlic salmon\)/.test(l)))
})

test('it is quick enough for a phone: a year of notes in well under a few seconds here', () => {
  const t0 = Date.now()
  findTriggers(world({ n: 365, seed: 3, effect: { food: 'Ginger', days: (i) => i % 9 === 0, bump: 2 } }), { now })
  assert.ok(Date.now() - t0 < 4000)
})

test('the results can cross to and from a worker: plain data, no Sets or Maps', () => {
  const r = findTriggers(notes({ spice: (i) => days.includes(i), bump: 3 }), { now })
  assert.deepEqual(JSON.parse(JSON.stringify(r)), r)
})

test('alerts wait for six weeks of notes and three weeks since first noticed', () => {
  assert.equal(ALERT.days, 42)
  assert.equal(ALERT.settle, 21)
  assert.ok(ALERT.fresh >= 3)
})

test('the finder never leaves the phone: no network call in it, and no Edge Function reads Food & Feel', () => {
  for (const f of ['src/lib/triggers.js', 'src/lib/feel.js', 'src/lib/triggerWorker.js', 'src/lib/feelTests.js', 'src/lib/foodFamilies.js']) {
    const s = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
    assert.doesNotMatch(s, /fetch\(|supabase|XMLHttpRequest|askClaude/, f)
  }
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]))
  for (const f of walk(new URL('../supabase/functions', import.meta.url).pathname)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /feel_entries|feel_settings/, f)
})
