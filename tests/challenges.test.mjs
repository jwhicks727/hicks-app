// The family's challenges: the ladder of steps, the built-in set, Admin's changes, when the next one starts,
// welcoming us back, and how one stands (src/lib/challenges.js). Every day here is made up.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import {
  BUILT_IN, KINDS, TIERS, TOP, UP_AFTER, DOWN_AFTER, AWAY_DAYS, catalogue, readiness, planNext, startFor, standing, runFor,
  fullMoonsFrom, sunriseAt, peopleIn, ladder, comebackFor, quietRun, resumeTier, tierOf, endWords, ladderWords, countsDays, whereWeAre,
} from '../src/lib/challenges.js'
import { addDays, dow } from '../src/lib/cal/dates.js'
import { minutesAtHome } from '../src/lib/routines.js'

// The kinds the database accepts: the newest migration that sets family_challenges' kind check
const dir = new URL('../supabase/migrations/', import.meta.url)
const kindChecks = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
  .map((f) => readFileSync(new URL(f, dir), 'utf8').match(/kind is null or kind in \(([^)]+)\)/)).filter(Boolean)

test('every built-in challenge is complete, its key fits the database, and the kinds agree with the migration', () => {
  const keys = new Set()
  for (const c of BUILT_IN) {
    assert.match(c.key, /^[a-z0-9-]{2,60}$/); assert.ok(!keys.has(c.key)); keys.add(c.key)
    assert.ok(c.title && c.blurb && KINDS[c.kind] && Number.isInteger(c.tier) && c.tier >= 1 && c.tier <= TOP && c.days >= 1 && c.days <= 31 && c.target >= 1, c.key)
    if (c.kind === 'by-time') assert.match(c.by_time, /^\d\d:\d\d$/)
    if (countsDays(c.kind)) assert.ok(c.target <= c.days || c.kind === 'firsts', `${c.key} asks for more days than it has`)
    if (c.per_day != null) assert.ok(c.per_day >= 1 && c.per_day <= 20, c.key)
    if (c.kind === 'pool') assert.match(c.blurb, /\{total\}/, `${c.key} says the family's number`)
    if (c.comeback) assert.equal(c.tier, 1, `${c.key}: a welcome back is always the easiest`)
  }
  for (const t of TIERS) assert.ok(BUILT_IN.filter((c) => c.tier === t.n && !c.comeback).length >= 3, `enough on ${t.name}`)
  assert.ok(BUILT_IN.filter((c) => c.comeback).length >= 2, 'more than one welcome back, so one that got away isn’t asked again at once')
  const inSql = kindChecks.at(-1)[1].match(/'([a-z-]+)'/g).map((s) => s.slice(1, -1))
  assert.deepEqual(inSql.sort(), Object.keys(KINDS).sort())
})

test('the bottom step asks only for a tick each: no whole lists until the third step', () => {
  for (const c of BUILT_IN.filter((x) => x.tier <= 2)) assert.ok(['pool', 'each', 'ticks'].includes(c.kind), `${c.key} asks for more than ticks`)
  for (const c of BUILT_IN.filter((x) => x.tier === 1)) assert.ok((c.per_day || 1) === 1, `${c.key}: one tick a day is enough on the bottom step`)
})

test('Admin’s changes go over the built-in ones; the family’s own are added when complete', () => {
  const list = catalogue([
    { key: 'perfect-week', enabled: false },
    { key: 'out-the-door', by_time: '07:45', target: 4, tier: 4 },
    { key: 'first-ticks', kind: 'everyone', level: 'hard' }, // a kind or an old level can't move a built-in one
    { key: 'pancakes', custom: true, title: 'Pancake Saturday', kind: 'everyone', part: 'morning', tier: 2, days: 1, target: 1 },
    { key: 'older-own', custom: true, title: 'From before the ladder', kind: 'everyone', part: 'both', level: 'easy', days: 3, target: 1 },
    { key: 'half-done', custom: true, title: 'Missing its numbers', kind: 'everyone', tier: 1 },
  ])
  assert.equal(list.find((c) => c.key === 'perfect-week').enabled, false)
  const door = list.find((c) => c.key === 'out-the-door')
  assert.equal(door.by_time, '07:45'); assert.equal(door.target, 4); assert.equal(door.title, 'Out the Door'); assert.equal(door.tier, 4)
  const first = list.find((c) => c.key === 'first-ticks')
  assert.equal(first.kind, 'each'); assert.equal(first.tier, 1)
  assert.equal(list.find((c) => c.key === 'pancakes').tier, 2)
  assert.equal(list.find((c) => c.key === 'older-own').tier, 4, 'an old “easy” sits on Flyers')
  assert.equal(list.find((c) => c.key === 'half-done'), undefined)
  assert.equal(tierOf({ level: 'medium' }), 5); assert.equal(tierOf({ tier: 3, level: 'hard' }), 3)
})

// People finishing both lists on the days given
const days = (people, dates, o = {}) => people.flatMap((p) => dates.flatMap((d) => ['morning', 'evening'].map((part) => ({ member_id: p, on_date: d, part, status: 'done', total: 3, done: 3, done_at: `${d}T15:00:00Z`, ...o }))))
// People who had their lists up but ticked n things on each day
const ticked = (people, dates, n = 1) => days(people, dates, { status: n >= 3 ? 'done' : 'open', done: n, done_at: null })
const week = (from, n) => Array.from({ length: n }, (_, i) => addDays(from, i))
const run = (key, starts_on, o = {}) => { const c = BUILT_IN.find((x) => x.key === key); return { id: o.id || `${key}-${starts_on}`, challenge_key: key, starts_on, ends_on: addDays(starts_on, c.days - 1), status: o.status || 'planned', decided_at: o.decided_at || null, spec: { ...runFor(c, starts_on, o.rows || [], starts_on, o).spec, people: ['j', 'l'], ...(o.spec || {}) } } }

test('the challenges begin as soon as two of us have something on a list, and not before', () => {
  assert.equal(readiness(ticked(['j'], week('2026-11-01', 5), 0), '2026-11-05').ready, false)
  assert.equal(readiness(ticked(['j', 'l'], ['2026-11-05'], 0), '2026-11-05').ready, true, 'nothing ticked yet, and that’s fine')
  const list = catalogue([])
  assert.equal(planNext({ list, rows: ticked(['j'], week('2026-11-01', 4)), today: '2026-11-04' }), null)
  assert.equal(planNext({ list, rows: ticked(['j', 'l'], week('2026-11-01', 4)), today: '2026-11-04', on: false }), null)
})

test('the first challenge is the gentlest on the bottom step, the same on every phone, and nothing is planned over one under way', () => {
  const rows = ticked(['j', 'l', 'a'], ['2026-11-04'], 0)
  const next = planNext({ list: catalogue([]), rows, today: '2026-11-04' })
  assert.equal(next.key, 'first-ticks'); assert.equal(next.spec.tier, 1); assert.equal(next.starts_on, '2026-11-04')
  assert.deepEqual(next.spec.people, ['a', 'j', 'l'])
  assert.equal(next.spec.comeback, undefined, 'a brand-new start is never “welcome back”')
  assert.deepEqual(planNext({ list: catalogue([]), rows, today: '2026-11-04' }), next)
  const runs = [{ challenge_key: next.key, starts_on: next.starts_on, ends_on: next.ends_on, status: 'planned', spec: next.spec }]
  assert.equal(planNext({ list: catalogue([]), runs, rows, today: '2026-11-04' }), null)
})

test('the ladder: two wins climb a step, two misses in a row come down one, and a stretch that gets away never pulls us down', () => {
  assert.equal(UP_AFTER, 2); assert.equal(DOWN_AFTER, 2)
  const won = (key, d, tier) => run(key, d, { status: 'won', spec: { tier } })
  const missed = (key, d, tier) => run(key, d, { status: 'missed', spec: { tier } })
  let lad = ladder([won('first-ticks', '2026-11-01', 1)], [], '2026-12-01')
  assert.equal(lad.tier, 1); assert.equal(lad.toGo, 1); assert.equal(ladderWords(lad), 'One more win and we’re Nestlings.')
  lad = ladder([won('first-ticks', '2026-11-01', 1), missed('little-by-little', '2026-11-08', 1), won('two-good-days', '2026-11-15', 1)], [], '2026-12-01')
  assert.equal(lad.tier, 2, 'a miss between two wins doesn’t stop the climb')
  assert.equal(lad.steps.at(-1).kind, 'up')
  lad = ladder([won('first-ticks', '2026-10-01', 1), won('little-by-little', '2026-10-08', 1), missed('one-a-day', '2026-10-15', 2), missed('all-of-us-today', '2026-10-22', 2)], [], '2026-12-01')
  assert.equal(lad.tier, 1); assert.equal(lad.steps.at(-1).kind, 'down')
  // Admin started a Soaring one by hand while we were Nestlings: missing it changes nothing
  lad = ladder([won('first-ticks', '2026-10-01', 1), won('little-by-little', '2026-10-08', 1), missed('perfect-week', '2026-10-12', 6), missed('perfect-week', '2026-10-19', 6)], [], '2026-12-01')
  assert.equal(lad.tier, 2)
  // Runs from before the ladder don't count, and the top step is as high as it goes
  const old = { id: 'old', challenge_key: 'perfect-week', starts_on: '2026-09-01', ends_on: '2026-09-07', status: 'won', spec: { level: 'hard' } }
  assert.equal(ladder([old], [], '2026-12-01').tier, 1)
  const many = Array.from({ length: 16 }, (_, i) => won('first-ticks', addDays('2026-01-01', i * 7), Math.min(TOP, 1 + Math.floor(i / 2))))
  assert.equal(ladder(many, [], '2026-12-01').tier, TOP)
})

test('a run that’s over counts as it stands before any phone has written it down', () => {
  const c = BUILT_IN.find((x) => x.key === 'first-ticks')
  const r = { id: 'r1', ...runFor(c, '2026-11-02', ticked(['j', 'l'], ['2026-11-01'], 0), '2026-11-01'), status: 'planned' }
  const rows = [...ticked(['j', 'l'], ['2026-11-01'], 0), ...ticked(['j', 'l'], ['2026-11-02'])]
  assert.equal(standing(r, rows, '2026-11-02').state, 'won')
  assert.equal(ladder([r], rows, '2026-11-05').steps[0].out, 'won')
})

test('after one ends there’s a gap, the step decides what’s next, and the last two aren’t repeated', () => {
  const rows = ticked(['j', 'l'], week('2026-11-01', 20))
  const runs = [run('first-ticks', '2026-11-04', { status: 'won', decided_at: '2026-11-05T15:00:00Z' })]
  const next = planNext({ list: catalogue([]), runs, rows, today: '2026-11-06', pace: 'regular' })
  assert.ok(next.starts_on >= '2026-11-09', `starts ${next.starts_on}: three days after it was won`)
  assert.equal(next.key, 'little-by-little'); assert.equal(next.spec.tier, 1)
  assert.equal(next.spec.total, 6, 'three things for each of the two of us')
  assert.match(next.spec.blurb, /tick off 6 things/)
  const lively = planNext({ list: catalogue([]), runs, rows, today: '2026-11-06', pace: 'lively' })
  assert.ok(lively.starts_on <= next.starts_on)
  // Two wins on Hatchlings: the next is a Nestling one
  const two = [...runs, run('little-by-little', '2026-11-09', { status: 'won', decided_at: '2026-11-10T15:00:00Z' })]
  const up = planNext({ list: catalogue([]), runs: two, rows, today: '2026-11-14' })
  assert.equal(up.spec.tier, 2); assert.equal(up.key, 'one-a-day')
  // Admin switched every Nestling one off: the nearest step below is used
  const off = catalogue(BUILT_IN.filter((c) => c.tier === 2).map((c) => ({ key: c.key, enabled: false })))
  const fallback = planNext({ list: off, runs: two, rows, today: '2026-11-14' })
  assert.equal(BUILT_IN.find((c) => c.key === fallback.key).tier, 1); assert.equal(fallback.spec.tier, 2, 'still planned for the step we’re on')
})

test('welcome back: a quiet week brings the easiest one, and winning it bounces us back up a step at a time', () => {
  assert.equal(AWAY_DAYS, 7)
  // We'd climbed to High Flyers (eight wins), won the last on 20 October, then went quiet after 1 November
  const before = ticked(['j', 'l', 'a'], week('2026-10-01', 32), 3)
  const keys = ['first-ticks', 'little-by-little', 'one-a-day', 'all-of-us-today', 'one-list-each', 'most-days', 'all-together', 'most-of-it']
  const runs = [1, 1, 2, 2, 3, 3, 4, 4].map((tier, i) => run(keys[i], addDays('2026-09-01', i * 7), { status: 'won', spec: { tier } }))
  assert.equal(ladder(runs, before, '2026-11-20').tier, 5)
  const rows = [...before, ...ticked(['j'], ['2026-11-20'], 0)] // only Jason has opened his list so far
  assert.equal(quietRun(rows, '2026-10-20', '2026-11-20'), 18)
  const back = comebackFor({ runs, rows, today: '2026-11-20' })
  assert.deepEqual(back, { from_tier: 5, away: 18 })
  const next = planNext({ list: catalogue([]), runs, rows, today: '2026-11-20' })
  assert.equal(next.key, 'welcome-back'); assert.equal(next.spec.comeback, true); assert.equal(next.spec.tier, 1)
  assert.equal(next.spec.from_tier, 5); assert.equal(next.starts_on, '2026-11-20', 'straight away')
  assert.deepEqual(next.spec.people, ['a', 'j', 'l'], 'everyone with a list in the last five weeks is welcomed back in')
  // While it's on, the ladder shows where winning it takes us, and where we're bouncing back to
  const on = { spec: next.spec }
  assert.deepEqual(whereWeAre(ladder(runs, rows, '2026-11-20'), on), { tier: 2, back: 5, welcome: true })
  assert.match(ladderWords(ladder(runs, rows, '2026-11-20'), on), /back on Nestlings, then every win is a step up until we’re High Flyers again/)
  // It got away: another welcome back, a different one, just as easy
  const missedOne = [...runs, { id: 'wb1', challenge_key: next.key, starts_on: next.starts_on, ends_on: next.ends_on, status: 'missed', spec: next.spec }]
  const again = planNext({ list: catalogue([]), runs: missedOne, rows, today: '2026-11-27' })
  assert.equal(again.spec.comeback, true); assert.equal(again.key, 'back-in-the-nest'); assert.equal(again.spec.from_tier, 5)
  // Won: a long break (eighteen days) puts us on Nestlings, then each win is a step until High Flyers again
  const wonBack = [...missedOne, { id: 'wb2', challenge_key: again.key, starts_on: again.starts_on, ends_on: again.ends_on, status: 'won', spec: again.spec }]
  const busy = [...rows, ...ticked(['j', 'l', 'a'], week('2026-11-21', 30))]
  let lad = ladder(wonBack, busy, '2026-12-05')
  assert.equal(lad.tier, 2); assert.equal(lad.back, 5); assert.equal(lad.steps.at(-1).kind, 'back')
  assert.deepEqual(whereWeAre(lad, wonBack.at(-1)), { tier: 2, back: 5, welcome: false }, 'once won, it’s the ladder that says where we are')
  assert.match(ladderWords(lad), /Bouncing back.*High Flyers/)
  assert.equal(comebackFor({ runs: wonBack, rows: busy, today: '2026-12-05' }), null, 'back, so the next is a normal one')
  const climb = [...wonBack, run('one-a-day', '2026-12-01', { status: 'won', spec: { tier: 2 } }), run('one-list-each', '2026-12-05', { status: 'won', spec: { tier: 3 } })]
  lad = ladder(climb, busy, '2026-12-10')
  assert.equal(lad.tier, 4); assert.equal(lad.back, 5); assert.ok(lad.steps.at(-1).fast)
  // A miss on the way up ends the bounce: from there it's two wins a step again
  lad = ladder([...climb, run('all-together', '2026-12-10', { status: 'missed', spec: { tier: 4 } })], busy, '2026-12-20')
  assert.equal(lad.tier, 4); assert.equal(lad.back, null); assert.equal(lad.toGo, 2)
})

test('a short break bounces back to a step below; a long one to Nestlings; never above where we were', () => {
  assert.equal(resumeTier(5, 8), 4)
  assert.equal(resumeTier(5, 20), 2)
  assert.equal(resumeTier(1, 20), 1)
  assert.equal(resumeTier(2, 8), 1)
  assert.equal(resumeTier(2, 30), 2)
})

test('a busy week when only one of us ticked counts as away; two of us ticking keeps the ladder going', () => {
  const runs = [run('first-ticks', '2026-11-01', { status: 'won', spec: { tier: 1 } })]
  const solo = [...ticked(['j', 'l'], week('2026-11-01', 3)), ...ticked(['j'], week('2026-11-04', 9)), ...ticked(['l'], ['2026-11-13'], 0)]
  assert.ok(comebackFor({ runs, rows: solo, today: '2026-11-13' }))
  const pair = [...ticked(['j', 'l'], week('2026-11-01', 12))]
  assert.equal(comebackFor({ runs, rows: pair, today: '2026-11-13' }), null)
})

test('each is timed to suit it: Saturdays, Mondays, the full moon, and only late sunrises for beating the sun', () => {
  const sat = startFor(BUILT_IN.find((c) => c.key === 'weekend-warriors'), '2026-11-04')
  assert.equal(dow(sat), 6); assert.equal(sat, '2026-11-07')
  assert.equal(dow(startFor(BUILT_IN.find((c) => c.key === 'perfect-week'), '2026-11-04')), 1)
  const fm = fullMoonsFrom('2026-11-01')[0]
  assert.equal(fm.date, '2026-11-24')
  assert.equal(startFor(BUILT_IN.find((c) => c.key === 'moonlit'), '2026-11-20'), '2026-11-23')
  assert.equal(startFor(BUILT_IN.find((c) => c.key === 'moonlit'), '2026-11-01'), null, 'too far off to plan yet')
  const sun = BUILT_IN.find((c) => c.key === 'beat-the-sun')
  assert.ok(startFor(sun, '2026-12-15'), 'December sunrises come late')
  assert.equal(startFor(sun, '2026-06-15'), null, 'June’s don’t')
  assert.ok(minutesAtHome(sunriseAt('2026-12-21').toISOString()) > 6 * 60 + 40)
})

test('together, a number of things: anyone’s ticks count, and it’s won the moment we get there', () => {
  const r = runFor(BUILT_IN.find((c) => c.key === 'little-by-little'), '2026-11-09', ticked(['j', 'l', 'a'], ['2026-11-08'], 0), '2026-11-08')
  assert.equal(r.spec.total, 9)
  let st = standing(r, ticked(['j'], ['2026-11-09', '2026-11-10'], 1), '2026-11-10') // one on each list, two days
  assert.equal(st.state, 'on'); assert.equal(st.have, 4); assert.equal(st.words, '4 of 9 things'); assert.ok(st.pips)
  st = standing(r, [...ticked(['j'], ['2026-11-09', '2026-11-10'], 1), ...ticked(['l'], ['2026-11-10'], 1), ...ticked(['a'], ['2026-11-10'], 2)], '2026-11-10')
  assert.equal(st.state, 'won'); assert.ok(st.final)
  assert.equal(standing(r, ticked(['j'], ['2026-11-09'], 1), '2026-11-13').state, 'missed')
})

test('each of us, on our own days: everyone gets there in their own time, and a day of rest counts', () => {
  const r = runFor(BUILT_IN.find((c) => c.key === 'two-good-days'), '2026-11-09', ticked(['j', 'l', 'a'], ['2026-11-08'], 0), '2026-11-08')
  const rows = [...ticked(['j'], ['2026-11-09', '2026-11-10']), ...ticked(['l'], ['2026-11-10']), ...days(['l'], ['2026-11-12'], { status: 'rest', total: 0, done: 0 }), ...ticked(['a'], ['2026-11-11'])]
  let st = standing(r, rows, '2026-11-12')
  assert.equal(st.state, 'on'); assert.equal(st.have, 2); assert.equal(st.need, 3); assert.equal(st.words, '2 of 3 of us done')
  assert.equal(st.people.a, 1)
  st = standing(r, [...rows, ...ticked(['a'], ['2026-11-13'])], '2026-11-13')
  assert.equal(st.state, 'won')
  // Anna can't make two days once only one is left and she has none
  assert.equal(standing(r, ticked(['j', 'l'], week('2026-11-09', 4)), '2026-11-13').state, 'missed')
  // Nothing ticked by anyone but everyone resting is no win
  assert.notEqual(standing(r, days(['j', 'l', 'a'], week('2026-11-09', 5), { status: 'rest', total: 0, done: 0 }), '2026-11-13').state, 'won')
})

test('the same day for all of us, and a whole list each (either one)', () => {
  const t = runFor(BUILT_IN.find((c) => c.key === 'all-of-us-today'), '2026-11-09', ticked(['j', 'l'], ['2026-11-08'], 0), '2026-11-08')
  assert.equal(standing(t, [...ticked(['j'], ['2026-11-09']), ...ticked(['l'], ['2026-11-10'])], '2026-11-10').state, 'on')
  assert.equal(standing(t, ticked(['j', 'l'], ['2026-11-11']), '2026-11-11').state, 'won')
  const o = runFor(BUILT_IN.find((c) => c.key === 'one-list-each'), '2026-11-09', ticked(['j', 'l'], ['2026-11-08'], 0), '2026-11-08')
  const morningDone = (p, d) => [{ member_id: p, on_date: d, part: 'morning', status: 'done', total: 2, done: 2, done_at: `${d}T15:00:00Z` }, { member_id: p, on_date: d, part: 'evening', status: 'open', total: 3, done: 0 }]
  const eveningDone = (p, d) => [{ member_id: p, on_date: d, part: 'morning', status: 'open', total: 2, done: 1 }, { member_id: p, on_date: d, part: 'evening', status: 'done', total: 3, done: 3, done_at: `${d}T04:00:00Z` }]
  assert.equal(standing(o, [...morningDone('j', '2026-11-09'), ...ticked(['l'], ['2026-11-09'], 2)], '2026-11-09').state, 'on')
  assert.equal(standing(o, [...morningDone('j', '2026-11-09'), ...eveningDone('l', '2026-11-09')], '2026-11-09').state, 'won')
})

test('everyone, both lists: a day counts when every one of us is done (or resting), and a lost cause ends early', () => {
  const r = runFor(BUILT_IN.find((c) => c.key === 'three-day-sweep'), '2026-11-09', days(['j', 'l'], week('2026-11-01', 8)), '2026-11-08')
  assert.equal(r.ends_on, '2026-11-13'); assert.equal(r.spec.consecutive, true); assert.equal(r.spec.tier, 5)
  const rows = [...days(['j', 'l'], ['2026-11-09', '2026-11-10']), ...days(['j'], ['2026-11-11']), ...days(['l'], ['2026-11-11'], { status: 'rest', done: 0, total: 0 })]
  let st = standing(r, rows, '2026-11-11')
  assert.equal(st.state, 'won'); assert.equal(st.have, 3); assert.ok(st.final)
  st = standing(r, days(['j', 'l'], ['2026-11-09']), '2026-11-10')
  assert.equal(st.state, 'on'); assert.equal(st.words, '1 of 3 days')
  st = standing(r, days(['j', 'l'], ['2026-11-09', '2026-11-12']), '2026-11-12')
  assert.equal(st.state, 'missed'); assert.ok(st.final)
  assert.equal(standing(r, [], '2026-11-07').state, 'coming')
  assert.equal(standing(r, [], '2026-11-08').words, 'Starts tomorrow')
})

test('someone with no evening list is only asked for the morning in a both-lists challenge', () => {
  const morningOnly = (p, ds) => ds.map((d) => ({ member_id: p, on_date: d, part: 'morning', status: 'done', total: 2, done: 2, done_at: `${d}T15:00:00Z` }))
  const history = [...days(['j'], week('2026-11-01', 7)), ...morningOnly('a', week('2026-11-01', 7))]
  const r = runFor(BUILT_IN.find((c) => c.key === 'all-together'), '2026-11-09', history, '2026-11-08')
  assert.deepEqual(r.spec.keeps.a, ['morning'])
  assert.equal(standing(r, [...days(['j'], ['2026-11-09']), ...morningOnly('a', ['2026-11-09'])], '2026-11-09').state, 'won')
})

test('by a time, before the sun, and the share of everything', () => {
  const door = runFor(BUILT_IN.find((c) => c.key === 'out-the-door'), '2026-11-09', days(['j', 'l'], week('2026-11-01', 8)), '2026-11-08')
  const early = (d) => `${d}T15:10:00Z` // 7:10 AM
  const late = (d) => `${d}T16:00:00Z` // 8:00 AM
  const rows = [...['2026-11-09', '2026-11-10', '2026-11-11'].flatMap((d) => ['j', 'l'].map((p) => ({ member_id: p, on_date: d, part: 'morning', status: 'done', total: 3, done: 3, done_at: d === '2026-11-10' && p === 'l' ? late(d) : early(d) })))]
  const st = standing(door, rows, '2026-11-11')
  assert.equal(st.have, 2); assert.equal(st.state, 'on')
  const sun = runFor(BUILT_IN.find((c) => c.key === 'beat-the-sun'), '2026-12-14', days(['j', 'l'], week('2026-12-07', 7)), '2026-12-13')
  const before = ['j', 'l'].map((p) => ({ member_id: p, on_date: '2026-12-15', part: 'morning', status: 'done', total: 3, done: 3, done_at: '2026-12-15T14:30:00Z' })) // 6:30 AM, before a 6:50 sunrise
  assert.equal(standing(sun, before, '2026-12-15').state, 'won')
  const share = runFor(BUILT_IN.find((c) => c.key === 'most-of-it'), '2026-11-09', days(['j', 'l'], week('2026-11-01', 8)), '2026-11-08')
  const half = week('2026-11-09', 7).flatMap((d) => ['j', 'l'].flatMap((p) => ['morning', 'evening'].map((part) => ({ member_id: p, on_date: d, part, status: 'open', total: 4, done: 3 }))))
  const mid = standing(share, half, '2026-11-12')
  assert.equal(mid.state, 'on'); assert.equal(mid.percent, 75)
  assert.equal(standing(share, half, '2026-11-16').state, 'missed')
  const most = half.map((r) => ({ ...r, done: 4, status: 'done' }))
  assert.equal(standing(share, most, '2026-11-16').state, 'won')
})

test('everyone gets a first: each of us the first to finish one morning', () => {
  const r = runFor(BUILT_IN.find((c) => c.key === 'everyone-first'), '2026-11-09', days(['j', 'l'], week('2026-11-01', 8)), '2026-11-08')
  const m = (p, d, t) => ({ member_id: p, on_date: d, part: 'morning', status: 'done', total: 2, done: 2, done_at: `${d}T${t}:00Z` })
  let st = standing(r, [m('j', '2026-11-09', '14:00'), m('l', '2026-11-09', '14:30'), m('j', '2026-11-10', '14:00'), m('l', '2026-11-10', '14:30')], '2026-11-10')
  assert.equal(st.have, 1); assert.equal(st.state, 'on')
  st = standing(r, [m('j', '2026-11-09', '14:00'), m('l', '2026-11-09', '14:30'), m('l', '2026-11-10', '13:00'), m('j', '2026-11-10', '14:30')], '2026-11-10')
  assert.equal(st.state, 'won')
})

test('the words at the end: a welcome back is a party, a step up says so, and one that gets away is kind', () => {
  const wb = { id: 'wb', starts_on: '2026-11-20', spec: { title: 'Welcome Back', comeback: true, tier: 1 } }
  assert.equal(endWords(wb, { state: 'won' }).title, 'Team Hicks is back!')
  assert.match(endWords(wb, { state: 'missed', words: '1 of 6 things' }).line, /No harm done/)
  const runs = [run('first-ticks', '2026-11-01', { id: 'a', status: 'won', spec: { tier: 1 } }), run('little-by-little', '2026-11-08', { id: 'b', status: 'won', spec: { tier: 1 } })]
  const lad = ladder(runs, [], '2026-11-20')
  const up = endWords(runs[1], { state: 'won' }, lad)
  assert.equal(up.kind, 'up'); assert.equal(up.title, 'We’re Nestlings now!'); assert.match(up.line, /two Hatchling wins/)
  const once = endWords(runs[0], { state: 'won' }, ladder(runs.slice(0, 1), [], '2026-11-20'))
  assert.equal(once.kind, 'win'); assert.match(once.line, /One more win and we’re Nestlings/)
  const down = [run('one-a-day', '2026-11-12', { id: 'c', status: 'missed', spec: { tier: 2 } }), run('all-of-us-today', '2026-11-16', { id: 'd', status: 'missed', spec: { tier: 2 } })]
  const w = endWords(down[1], { state: 'missed', words: '0 of 1 day' }, ladder([...runs, ...down], [], '2026-11-25'))
  assert.equal(w.kind, 'down'); assert.match(w.line, /a step easier/)
})

test('people taking part are those with something on a list lately', () => {
  const rows = [...days(['j'], ['2026-11-05']), ...days(['l'], ['2026-10-01'])]
  assert.deepEqual(peopleIn(rows, '2026-11-08'), ['j'])
  assert.deepEqual(peopleIn(rows, '2026-11-01', 'both', 35), ['l'], 'a longer look back finds those away a while')
})
