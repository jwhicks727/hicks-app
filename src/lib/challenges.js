// ============================================
// challenges.js -- the family's challenges: a ladder we climb together
// ============================================
// The challenges start small and grow with us. They sit on a ladder of six
// steps (TIERS): Hatchlings ask only that each of us ticks off one thing;
// Soaring is a perfect week. Two wins on a step take the family up one; two
// misses in a row bring it down one, so the next is gentler. A challenge
// harder than the step we're on that gets away never pulls us down.
//
// When the family has been away (a week or more when fewer than two of us
// ticked anything), the next challenge is a welcome back: the easiest there
// is, with the biggest celebration. Win it and the ladder bounces back: one
// step below where we were after a short break, Nestlings after a long one,
// and every win after that is a step up until we're back where we were.
//
// Where we are is never stored: every device works it out the same from the
// challenges we've taken on (`challenge_runs`, each holding the step it was
// planned for) and how each day went (`routine_days`, no words). The next
// challenge is planned the same way, so two phones planning at once plan the
// same one and the database keeps only the first. Each is timed to suit it:
// a weekend one starts on a Saturday, a week-long one on a Monday, the full
// moon's around the full moon, "beat the sun" only while sunrise comes late.
// Admin can switch any off, change its words, numbers and step, add the
// family's own, start one now or cancel one (a row in `family_challenges`
// changes a built-in one by its key). Pure: tests run it.

import SunCalc from 'suncalc'
import { addDays, diffDays, dow } from './cal/dates.js'
import { moonPhases } from './cal/nature.js'
import { HOME_TOWN } from './sky.js'
import { minutesAtHome, clockWords, hash } from './routines.js'

export const KINDS = {
  pool: 'Together, we tick off a number of things',
  each: 'Each of us ticks something off, on our own days',
  ticks: 'Every one of us ticks something off on the same day',
  'one-list': 'Every one of us finishes a list, either one',
  everyone: 'Everyone finishes their lists',
  'by-time': 'Everyone finishes by a time',
  share: 'The family finishes most of everything',
  firsts: 'Everyone is first to finish one morning',
  sun: 'Everyone beats the sunrise',
  moon: 'Everyone’s evening list on a full-moon night',
}

// The ladder, bottom to top. `line` is what a step asks of us, in a few words.
export const TIERS = [
  { n: 1, key: 'hatchlings', name: 'Hatchlings', one: 'Hatchling', line: 'One tick at a time' },
  { n: 2, key: 'nestlings', name: 'Nestlings', one: 'Nestling', line: 'A few ticks every day, all of us' },
  { n: 3, key: 'fledglings', name: 'Fledglings', one: 'Fledgling', line: 'A whole list each' },
  { n: 4, key: 'flyers', name: 'Flyers', one: 'Flyer', line: 'Both lists, together' },
  { n: 5, key: 'high-flyers', name: 'High Flyers', one: 'High Flyer', line: 'Early, on time, in a row' },
  { n: 6, key: 'soaring', name: 'Soaring', one: 'Soaring', line: 'The big ones' },
]
export const TOP = TIERS.length
export const tierInfo = (n) => TIERS[Math.min(TOP, Math.max(1, n || 1)) - 1]
export const tierName = (n) => tierInfo(n).name
// Before the ladder, challenges had a level; an old row or run still reads as a step.
const LEVEL_TIER = { easy: 4, medium: 5, hard: 6 }
/** The step a challenge (or a run's spec) belongs on: its tier, or its old level's. */
export function tierOf(c) {
  const t = Number(c && c.tier)
  if (Number.isInteger(t) && t >= 1 && t <= TOP) return t
  return LEVEL_TIER[c && c.level] || 1
}

// Two wins on a step to climb, two misses in a row to come down one.
export const UP_AFTER = 2
export const DOWN_AFTER = 2
// A week when fewer than two of us ticked anything is "away"; two weeks is a long break.
export const AWAY_DAYS = 7
export const LONG_AWAY = 14
// Coming back, anyone who's had a list in the last five weeks is welcomed back in.
export const BACK_WINDOW = 35

// The built-in challenges. `tier`: the step it sits on. `comeback`: only ever
// a welcome back. `per_day`: ticks a day each (pool, each, ticks). A pool's
// `target` is things for each of us; `{total}` in its blurb becomes the
// family's number when it's planned. `timing`: 'monday' or 'saturday' (when it
// starts), 'full-moon' (the night before, of and after), 'late-sunrise' (only
// while the sun rises after 6:40), or none (as soon as it's due).
export const BUILT_IN = [
  // Welcome back: the easiest there is, after a while away
  { key: 'welcome-back', title: 'Welcome Back', blurb: 'Together, we tick off {total} things in the next three days. That’s all. It’s good to have us back.', kind: 'pool', part: 'both', tier: 1, days: 3, target: 2, comeback: true },
  { key: 'back-in-the-nest', title: 'Back in the Nest', blurb: 'Each of us ticks off one thing, any day in the next four. One tick and we’re back.', kind: 'each', part: 'both', tier: 1, days: 4, target: 1, per_day: 1, comeback: true },
  // 1 Hatchlings: one tick at a time
  { key: 'first-ticks', title: 'First Ticks', blurb: 'Sometime in the next three days, each of us ticks off one thing. Just one.', kind: 'each', part: 'both', tier: 1, days: 3, target: 1, per_day: 1 },
  { key: 'little-by-little', title: 'Little by Little', blurb: 'Together, we tick off {total} things in the next four days. Anyone can carry the team.', kind: 'pool', part: 'both', tier: 1, days: 4, target: 3 },
  { key: 'two-good-days', title: 'Two Good Days', blurb: 'Each of us ticks off at least one thing on two days out of the next five, whichever two suit us.', kind: 'each', part: 'both', tier: 1, days: 5, target: 2, per_day: 1 },
  // 2 Nestlings: a few ticks every day, all of us
  { key: 'one-a-day', title: 'One a Day', blurb: 'Each of us ticks off at least one thing every day for three days.', kind: 'each', part: 'both', tier: 2, days: 3, target: 3, per_day: 1 },
  { key: 'all-of-us-today', title: 'One Day, All of Us', blurb: 'One day in the next four when every one of us ticks off at least one thing.', kind: 'ticks', part: 'both', tier: 2, days: 4, target: 1, per_day: 1 },
  { key: 'a-handful', title: 'A Handful', blurb: 'Each of us ticks off three things in a day, on two days out of the next four.', kind: 'each', part: 'both', tier: 2, days: 4, target: 2, per_day: 3 },
  { key: 'nest-building', title: 'Nest Building', blurb: 'Together, we tick off {total} things this week, Monday to Sunday.', kind: 'pool', part: 'both', tier: 2, days: 7, target: 8, timing: 'monday' },
  // 3 Fledglings: a whole list each
  { key: 'one-list-each', title: 'One List Each', blurb: 'One day in the next four when every one of us finishes one of our lists, morning or evening.', kind: 'one-list', part: 'both', tier: 3, days: 4, target: 1 },
  { key: 'most-days', title: 'Most Days', blurb: 'Three days out of the next five when every one of us ticks off something.', kind: 'ticks', part: 'both', tier: 3, days: 5, target: 3, per_day: 1 },
  { key: 'moonlit', title: 'Moonlit', blurb: 'Every one of us finishes the evening list on one of the full moon’s nights.', kind: 'moon', part: 'evening', tier: 3, days: 3, target: 1, timing: 'full-moon' },
  { key: 'halfway-there', title: 'Halfway There', blurb: 'Together, we finish at least half of everything on our lists this week.', kind: 'share', part: 'both', tier: 3, days: 7, target: 50, timing: 'monday' },
  { key: 'a-list-a-day', title: 'A List a Day', blurb: 'Two days out of the next five when every one of us finishes a list, morning or evening.', kind: 'one-list', part: 'both', tier: 3, days: 5, target: 2 },
  // 4 Flyers: both lists, together
  { key: 'all-together', title: 'All Together Now', blurb: 'One day this week when every one of us finishes both lists.', kind: 'everyone', part: 'both', tier: 4, days: 4, target: 1 },
  { key: 'morning-glory', title: 'Morning Glory', blurb: 'Every one of us finishes the morning list on two of the next three mornings.', kind: 'everyone', part: 'morning', tier: 4, days: 3, target: 2 },
  { key: 'owl-nights', title: 'Three Owl Nights', blurb: 'Every one of us finishes the evening list on three of the next four nights.', kind: 'everyone', part: 'evening', tier: 4, days: 4, target: 3 },
  { key: 'most-of-it', title: 'Four Out of Five', blurb: 'Together, we finish four out of every five things on our lists this week.', kind: 'share', part: 'both', tier: 4, days: 7, target: 80, timing: 'monday' },
  // 5 High Flyers: early, on time, in a row
  { key: 'weekend-warriors', title: 'Weekend Warriors', blurb: 'Saturday and Sunday: every one of us finishes both lists, both days.', kind: 'everyone', part: 'both', tier: 5, days: 2, target: 2, timing: 'saturday' },
  { key: 'out-the-door', title: 'Out the Door', blurb: 'Every one of us finishes the morning list by 7:30 on three weekday mornings.', kind: 'by-time', part: 'morning', tier: 5, days: 5, target: 3, by_time: '07:30', timing: 'monday' },
  { key: 'lights-out', title: 'Lights Out by Nine', blurb: 'Every one of us finishes the evening list by 9 o’clock on three nights.', kind: 'by-time', part: 'evening', tier: 5, days: 5, target: 3, by_time: '21:00' },
  { key: 'everyone-first', title: 'Everyone Gets a First', blurb: 'This week, each of us is the first to finish the morning list on at least one morning.', kind: 'firsts', part: 'morning', tier: 5, days: 7, target: 1, timing: 'monday' },
  { key: 'beat-the-sun', title: 'Beat the Sun', blurb: 'One morning when every one of us finishes the morning list before the sun comes up.', kind: 'sun', part: 'morning', tier: 5, days: 5, target: 1, timing: 'late-sunrise' },
  { key: 'three-day-sweep', title: 'The Three-Day Sweep', blurb: 'Every one of us finishes both lists three days in a row.', kind: 'everyone', part: 'both', tier: 5, days: 5, target: 3, consecutive: true },
  // 6 Soaring: the big ones
  { key: 'perfect-week', title: 'The Perfect Week', blurb: 'Monday to Sunday: every one of us, both lists, every day.', kind: 'everyone', part: 'both', tier: 6, days: 7, target: 7, timing: 'monday' },
  { key: 'early-birds', title: 'Early Birds, All of Us', blurb: 'Every one of us finishes the morning list by 7:00, every weekday morning.', kind: 'by-time', part: 'morning', tier: 6, days: 5, target: 5, by_time: '07:00', timing: 'monday' },
  { key: 'nearly-everything', title: 'Nearly Everything', blurb: 'Together, we finish nineteen out of every twenty things on our lists this week.', kind: 'share', part: 'both', tier: 6, days: 7, target: 95, timing: 'monday' },
  { key: 'long-haul', title: 'The Long Haul', blurb: 'Ten days out of the next fourteen when every one of us finishes both lists.', kind: 'everyone', part: 'both', tier: 6, days: 14, target: 10, timing: 'monday' },
]

// What Admin can change on a built-in one (its kind and lists stay as written)
export const EDITABLE = ['title', 'blurb', 'tier', 'days', 'target', 'by_time', 'per_day']
const FIELDS = ['title', 'blurb', 'kind', 'part', ...EDITABLE.filter((f) => f !== 'title' && f !== 'blurb')]
/** Kinds whose target is a count of days (so it can't be more than the challenge lasts). */
export const countsDays = (kind) => !['share', 'firsts', 'pool'].includes(kind)

/**
 * The family's challenges: the built-in ones with Admin's changes over them,
 * then the family's own. Each has `enabled` and `tier`. A custom row missing
 * what it needs is left out.
 */
export function catalogue(rows = []) {
  const byKey = new Map(rows.map((r) => [r.key, r]))
  const out = BUILT_IN.map((c) => {
    const r = byKey.get(c.key)
    const merged = { ...c, enabled: true, custom: false }
    if (r) {
      for (const f of EDITABLE) if (r[f] != null && r[f] !== '') merged[f] = r[f]
      merged.enabled = r.enabled !== false; merged.changed = true
    }
    merged.tier = tierOf(merged)
    return merged
  })
  for (const r of rows) {
    if (!r.custom || BUILT_IN.some((c) => c.key === r.key)) continue
    if (!r.title || !KINDS[r.kind] || !r.days || !r.target || !(r.tier || LEVEL_TIER[r.level])) continue
    if (r.kind === 'by-time' && !r.by_time) continue
    const c = { key: r.key, enabled: r.enabled !== false, custom: true }
    for (const f of FIELDS) c[f] = r[f] ?? null
    c.title = r.title; c.blurb = r.blurb || ''; c.part = r.kind === 'one-list' ? 'both' : r.part || 'both'
    c.tier = tierOf(r)
    out.push(c)
  }
  return out
}

// ---- Who's taking part ----------------------------------------------------------------

/** Which lists each person has kept lately: { id: ['morning', 'evening'] }. */
export function keepsOf(rows, today, back = 14) {
  const from = addDays(today, -back), out = {}
  for (const r of rows) if (r.on_date >= from && r.on_date <= today && r.total > 0) out[r.member_id] = [...new Set([...(out[r.member_id] || []), r.part])].sort().reverse()
  return out
}

/** The people taking part: anyone who has had something on a list lately (`rows` are family routine_days). */
export function peopleIn(rows, today, part = 'both', back = 14) {
  const from = addDays(today, -back)
  return [...new Set(rows.filter((r) => r.on_date >= from && r.on_date <= today && r.total > 0 && (part === 'both' || r.part === part)).map((r) => r.member_id))].sort()
}

/** Up and running: two of us have something on a list. The ladder starts small, so that's all it waits for. */
export function readiness(rows, today) {
  const people = peopleIn(rows, today)
  return { ready: people.length >= 2, people: people.length }
}

// ---- Where we are on the ladder ---------------------------------------------------------

/** A run planned on the ladder (before the ladder, runs had no tier and don't count towards it). */
export const isTiered = (r) => Boolean(r && r.spec && typeof r.spec.tier === 'number')
const byStart = (a, b) => (a.starts_on < b.starts_on ? -1 : a.starts_on > b.starts_on ? 1 : String(a.created_at || '').localeCompare(String(b.created_at || '')))

/** How a run ended: 'won', 'missed', or null while it's still going. A planned run that is over counts as it stands, so a device that hasn't written it down yet works out the same. */
export function outcomeOf(run, rows, today) {
  if (run.status === 'won' || run.status === 'missed') return run.status
  if (run.status !== 'planned' || today < run.starts_on) return null
  const st = standing(run, rows, today)
  return st.final && (st.state === 'won' || st.state === 'missed') ? st.state : null
}

/** Where a welcome back takes us: a step below where we were after a short break, Nestlings after a long one (never higher than before). */
export const resumeTier = (from, away = AWAY_DAYS) => Math.max(1, Math.min(from, away >= LONG_AWAY ? 2 : from - 1))

/**
 * Where the family is on the ladder, from the ladder's runs in order:
 * { tier, wins, misses, back, pending, toGo, steps }. `back` is the step we're
 * bouncing back to (every win a step up until then), `pending` a welcome back
 * that got away (the next is another), `toGo` the wins to the next step, and
 * `steps` what each run did: { id, out, kind: 'up' | 'down' | 'back' | 'win' |
 * 'miss', tier, toGo, fast }.
 */
export function ladder(runs = [], rows = [], today) {
  let tier = 1, wins = 0, misses = 0, back = null, pending = null
  const steps = []
  for (const r of runs.filter((x) => isTiered(x) && x.status !== 'cancelled').sort(byStart)) {
    const out = outcomeOf(r, rows, today)
    if (!out) continue
    const s = r.spec
    let kind = out === 'won' ? 'win' : 'miss', fast = false
    if (s.comeback) {
      if (out === 'won') {
        const from = Math.max(1, Math.min(TOP, s.from_tier || tier))
        tier = resumeTier(from, s.away)
        back = from > tier ? from : null
        wins = 0; misses = 0; pending = null; kind = 'back'
      } else pending = { from_tier: s.from_tier || tier, away: s.away || AWAY_DAYS }
    } else {
      const t = tierOf(s)
      if (out === 'won') {
        pending = null
        if (t >= tier) {
          misses = 0
          if (back) { tier += 1; wins = 0; fast = true; kind = 'up'; if (tier >= back) back = null }
          else if (++wins >= UP_AFTER && tier < TOP) { tier += 1; wins = 0; kind = 'up' }
        }
      } else if (t <= tier) {
        back = null
        if (++misses >= DOWN_AFTER && tier > 1) { tier -= 1; misses = 0; wins = 0; kind = 'down' }
      }
    }
    steps.push({ id: r.id, out, kind, tier, toGo: back ? 1 : UP_AFTER - wins, fast })
  }
  return { tier, wins, misses, back, pending, toGo: back ? 1 : UP_AFTER - wins, steps }
}

/** The longest run of quiet days (fewer than two of us ticked anything) from `from` to yesterday. */
export function quietRun(rows, from, today) {
  const busy = new Map()
  for (const r of rows) if (r.done > 0 && r.on_date >= from && r.on_date < today) (busy.get(r.on_date) || busy.set(r.on_date, new Set()).get(r.on_date)).add(r.member_id)
  let best = 0, run = 0
  for (let d = from; d < today; d = addDays(d, 1)) { run = (busy.get(d)?.size || 0) >= 2 ? 0 : run + 1; best = Math.max(best, run) }
  return best
}

/**
 * Whether the next challenge is a welcome back: { from_tier, away } or null.
 * One is when a welcome back got away (another, just as easy), or when we've
 * had a week or more when fewer than two of us ticked anything since we last
 * showed we were here: the start of the last challenge we won or the last
 * welcome back (with neither, the last three weeks). The quiet is counted
 * only from the family's first list, so a brand-new start is never "back".
 */
export function comebackFor({ runs = [], rows = [], today, lad = ladder(runs, rows, today) }) {
  if (lad.pending) return lad.pending
  const first = rows.reduce((m, r) => (r.total > 0 && (!m || r.on_date < m) ? r.on_date : m), null)
  if (!first) return null
  const here = runs.filter((r) => isTiered(r) && r.status !== 'cancelled' && (r.spec.comeback || outcomeOf(r, rows, today) === 'won')).map((r) => r.starts_on).sort().pop()
  const from = [here || addDays(today, -21), addDays(today, -59), first].sort()[2]
  const away = quietRun(rows, from, today)
  return away >= AWAY_DAYS ? { from_tier: lad.tier, away } : null
}

// ---- When the next one starts -------------------------------------------------------------

// Days between one challenge ending and the next starting.
export const GAPS = { relaxed: 6, regular: 3, lively: 1 }

const { lat, lng, tz } = HOME_TOWN
const noonAt = (date) => new Date(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), 20))
/** A day's sunrise at home, as a Date. */
export const sunriseAt = (date) => SunCalc.getTimes(noonAt(date), lat, lng).sunrise
/** The full moons (home dates, with their names) from a date, over about two months. */
export function fullMoonsFrom(date) {
  const y = +date.slice(0, 4)
  return [...moonPhases(y), ...moonPhases(y + 1)].filter((p) => p.key === 'full' && p.date >= date).slice(0, 3)
}

/** When a challenge could start, on or after `from` (within `horizon` days), or null. */
export function startFor(c, from, horizon = 12) {
  const last = addDays(from, horizon)
  let start = from
  if (c.timing === 'monday') start = addDays(from, (8 - dow(from)) % 7)
  else if (c.timing === 'saturday') start = addDays(from, (6 - dow(from) + 7) % 7)
  else if (c.timing === 'full-moon') {
    const fm = fullMoonsFrom(addDays(from, 1)).find((p) => addDays(p.date, -1) >= from)
    if (!fm) return null
    start = addDays(fm.date, -1)
  } else if (c.timing === 'late-sunrise') {
    if (minutesAtHome(sunriseAt(from).toISOString(), tz) < 400) return null
  }
  return start <= last ? start : null
}

/** The challenges on a step; with none switched on there, the nearest step below, else above. */
export function atTier(list, tier) {
  for (let d = 0; d < TOP; d++) {
    const lower = list.filter((c) => tierOf(c) === tier - d)
    if (lower.length) return lower
    const higher = list.filter((c) => tierOf(c) === tier + d)
    if (higher.length) return higher
  }
  return []
}

/**
 * The next challenge to plan, or null: { key, starts_on, ends_on, spec }.
 * Nothing while one is planned or under way, before two of us have a list,
 * or while the challenges are switched off. After one ends, a few days' gap
 * (Admin's pace). It comes from the step we're on (a welcome back after time
 * away), in the order they're written so each step starts with its gentlest,
 * never one of the last two; the full moon's is taken when its night comes
 * round (never the very first).
 */
export function planNext({ list, runs = [], rows = [], today, pace = 'regular', on = true }) {
  if (!on) return null
  if (runs.some((r) => r.status === 'planned' && r.ends_on >= today)) return null
  const lad = ladder(runs, rows, today)
  const back = comebackFor({ runs, rows, today, lad })
  const window = back ? BACK_WINDOW : 14
  if (peopleIn(rows, today, 'both', window).length < 2) return null
  const past = runs.filter((r) => r.status !== 'cancelled')
  const lastEnd = past.reduce((m, r) => { const end = r.decided_at && r.status !== 'planned' ? r.decided_at.slice(0, 10) : r.ends_on; return end > m ? end : m }, '')
  const earliest = lastEnd ? [today, addDays(lastEnd, (GAPS[pace] ?? 3) + 1)].sort()[1] : today
  const open = list.filter((c) => c.enabled !== false && (c.part === 'both' || peopleIn(rows, today, c.part, window).length >= 2))
  const comebacks = open.filter((c) => c.comeback)
  const pool = back && comebacks.length ? comebacks : atTier(open.filter((c) => !c.comeback), back ? 1 : lad.tier)
  if (!pool.length) return null
  const recent = new Set(runs.filter((r) => isTiered(r) && r.status !== 'cancelled').sort(byStart).slice(-2).map((r) => r.challenge_key))
  const fresh = pool.filter((c) => !recent.has(c.key))
  const time = (cs) => cs.map((c) => ({ c, start: startFor(c, earliest) })).filter((x) => x.start)
  let timed = time(fresh.length ? fresh : pool)
  if (!timed.length) timed = time(pool)
  const special = timed.filter((x) => x.c.timing === 'full-moon' && diffDays(earliest, x.start) <= 4)
  const choices = special.length && runs.some(isTiered) ? special : timed
  if (!choices.length) return null
  const soonest = choices.reduce((m, x) => (x.start < m ? x.start : m), choices[0].start)
  const pick = choices.find((x) => x.start === soonest)
  return runFor(pick.c, pick.start, rows, today, back ? { tier: 1, comeback: true, from_tier: back.from_tier, away: back.away, back: window } : { tier: lad.tier })
}

/**
 * A run of a challenge from a start date, with what it asks written down as
 * it stands: who's taking part, the step it was planned for and, for a
 * welcome back, the step we were on and how long we were away.
 */
export function runFor(c, starts_on, rows, today, o = {}) {
  const window = o.back || 14
  const people = c.part === 'both' ? peopleIn(rows, today, 'both', window) : peopleIn(rows, today, c.part, window)
  const moon = c.kind === 'moon' ? fullMoonsFrom(starts_on).find((p) => p.date >= starts_on) : null
  const total = c.kind === 'pool' ? Math.max(1, c.target || 1) * Math.max(1, people.length) : null
  const comeback = Boolean(o.comeback ?? c.comeback)
  return {
    key: c.key, starts_on, ends_on: addDays(starts_on, Math.max(1, c.days) - 1),
    spec: {
      title: c.title, blurb: String(c.blurb || '').replace(/\{total\}/g, total ?? ''), kind: c.kind, part: c.kind === 'one-list' ? 'both' : c.part, tier: o.tier || tierOf(c),
      days: c.days, target: c.target, per_day: c.per_day || null, total, by_time: c.by_time || null, consecutive: Boolean(c.consecutive),
      people, keeps: Object.fromEntries(Object.entries(keepsOf(rows, today, window)).filter(([p]) => people.includes(p))), moon: moon ? moon.moonName || 'full moon' : null,
      ...(comeback ? { comeback: true, from_tier: o.from_tier || 1, away: o.away || AWAY_DAYS } : {}),
    },
  }
}

// ---- How a challenge is going --------------------------------------------------------

const partsOf = (part) => (part === 'both' ? ['morning', 'evening'] : [part])
// The lists a person is asked for: the challenge's, of the ones they keep (Anna may have no evening list)
const partsFor = (s, p) => { const all = partsOf(s.part), keeps = s.keeps && s.keeps[p]; const mine = keeps ? all.filter((x) => keeps.includes(x)) : all; return mine.length ? mine : all }

/**
 * How a run stands: { state, have, need, words, days: [{ date, mark }], people: { id: n }, final, pips }.
 * state: 'coming' | 'on' | 'won' | 'missed'. A day's mark: 'yes', 'no' (past,
 * not made), 'open' (today or ahead). `final` is true once nothing more can
 * change it: a win reached, a win no longer possible, or the last day over.
 * `pips`: whether `need` reads best as a row of boxes. A day of rest (or
 * nothing on a list) counts as done, as it does everywhere.
 */
export function standing(run, rows, today) {
  const s = run.spec || {}
  const people = s.people || []
  const dates = []
  for (let d = run.starts_on; d <= run.ends_on; d = addDays(d, 1)) dates.push(d)
  if (today < run.starts_on) return { state: 'coming', have: 0, need: s.total || s.target, words: comingWords(run, today), days: dates.map((date) => ({ date, mark: 'open' })), people: {}, final: false, pips: false }
  const at = new Map(rows.map((r) => [`${r.member_id}|${r.on_date}|${r.part}`, r]))
  const row = (p, d, part) => at.get(`${p}|${d}|${part}`)
  const okFor = (p, d, part, test = () => true) => { const r = row(p, d, part); return r && (r.status === 'rest' || (r.status === 'done' && test(r)) || (r.status === 'open' && r.total === 0)) }
  const anyDone = (d) => people.some((p) => partsFor(s, p).some((part) => row(p, d, part)?.status === 'done'))
  const per = Math.max(1, s.per_day || 1)
  const ticksOn = (p, d) => partsFor(s, p).reduce((n, part) => n + ((row(p, d, part) || {}).done || 0), 0)
  const offOn = (p, d) => { const rs = partsFor(s, p).map((part) => row(p, d, part)).filter(Boolean); return rs.length > 0 && rs.every((r) => r.status === 'rest' || (r.status === 'open' && r.total === 0)) }
  const tickedOn = (p, d) => ticksOn(p, d) >= per || offOn(p, d)
  const anyTick = (d) => people.some((p) => ticksOn(p, d) > 0)
  const over = today > run.ends_on
  if (s.kind === 'share') {
    let done = 0, total = 0
    const lastTotal = {}
    for (const d of dates.filter((x) => x <= today)) {
      for (const p of people) for (const part of partsFor(s, p)) {
        const r = row(p, d, part)
        if (r && r.status === 'rest') continue
        if (r) { lastTotal[p + part] = r.total; done += r.done; total += r.total } else if (d < today) total += lastTotal[p + part] || 0
      }
    }
    const pct = total ? Math.round((done / total) * 100) : 0
    const lastDone = today >= run.ends_on && people.every((p) => partsFor(s, p).every((part) => okFor(p, run.ends_on, part)))
    const ended = over || lastDone
    const won = ended && total > 0 && pct >= s.target
    return { state: ended ? (won ? 'won' : 'missed') : 'on', have: pct, need: s.target, words: `${pct}% so far · aiming for ${s.target}%`, days: dates.map((date) => ({ date, mark: date < today ? 'yes' : 'open' })), people: {}, final: ended, percent: pct, pips: false }
  }
  if (s.kind === 'firsts') {
    const firsts = {}
    const days = dates.map((d) => {
      if (d > today) return { date: d, mark: 'open' }
      const done = people.map((p) => row(p, d, 'morning')).filter((r) => r && r.status === 'done' && r.done_at).sort((a, b) => (a.done_at < b.done_at ? -1 : 1))
      if (done[0]) firsts[done[0].member_id] = (firsts[done[0].member_id] || 0) + 1
      return { date: d, mark: done[0] ? 'yes' : d < today ? 'no' : 'open' }
    })
    const have = people.filter((p) => firsts[p]).length
    const left = dates.filter((d) => d > today || (d === today && days.find((x) => x.date === d).mark === 'open')).length
    const won = have >= people.length
    const lost = !won && have + left < people.length
    return { state: won ? 'won' : lost || over ? 'missed' : 'on', have, need: people.length, words: `${have} of ${people.length} have had a first`, days, people: firsts, final: won || lost || over, pips: false }
  }
  // Together, a number of things: every tick counts, whoever's it is
  if (s.kind === 'pool') {
    const need = s.total || Math.max(1, s.target || 1) * Math.max(1, people.length)
    let have = 0
    const days = dates.map((d) => {
      if (d > today) return { date: d, mark: 'open' }
      const n = people.reduce((m, p) => m + ticksOn(p, d), 0)
      have += n
      return { date: d, mark: n > 0 ? 'yes' : d < today ? 'no' : 'open' }
    })
    const won = have >= need
    const shown = Math.min(have, need)
    return { state: won ? 'won' : over ? 'missed' : 'on', have: shown, need, words: `${shown} of ${need} things`, days, people: {}, final: won || over, pips: need <= 12 }
  }
  // Each of us, on our own days: each person's days with enough ticks
  if (s.kind === 'each') {
    const need = Math.max(1, s.target || 1)
    const got = {}
    const days = dates.map((d) => {
      if (d > today) return { date: d, mark: 'open' }
      for (const p of people) if (tickedOn(p, d)) got[p] = (got[p] || 0) + 1
      return { date: d, mark: anyTick(d) ? 'yes' : d < today ? 'no' : 'open' }
    })
    const ahead = dates.filter((d) => d > today).length
    const left = (p) => ahead + (dates.includes(today) && !tickedOn(p, today) ? 1 : 0)
    const there = people.filter((p) => (got[p] || 0) >= need).length
    const won = people.length > 0 && there === people.length && days.some((x) => x.mark === 'yes')
    const lost = !won && (over || people.some((p) => (got[p] || 0) + left(p) < need))
    return { state: won ? 'won' : lost ? 'missed' : 'on', have: there, need: people.length, words: won ? 'All of us!' : `${there} of ${people.length} of us done`, days, people: got, final: won || lost, pips: true }
  }
  const test = s.kind === 'by-time' && s.by_time ? (r) => minutesAtHome(r.done_at) <= toMin(s.by_time) && minutesAtHome(r.done_at) >= 180
    : s.kind === 'sun' ? (r) => Date.parse(r.done_at) < sunriseAt(r.on_date).getTime()
      : () => true
  // A whole list, either one: done or resting
  const listOn = (p, d) => offOn(p, d) || partsFor(s, p).some((part) => { const r = row(p, d, part); return r && (r.status === 'done' || r.status === 'rest') })
  const dayOk = s.kind === 'ticks' ? (d) => anyTick(d) && people.every((p) => tickedOn(p, d))
    : s.kind === 'one-list' ? (d) => anyDone(d) && people.every((p) => listOn(p, d))
      : (d) => anyDone(d) && people.every((p) => partsFor(s, p).every((part) => okFor(p, d, part, test)))
  const marks = dates.map((d) => {
    if (d > today) return { date: d, mark: 'open' }
    const ok = people.length > 0 && dayOk(d)
    return { date: d, mark: ok ? 'yes' : d < today ? 'no' : 'open' }
  })
  let have
  if (s.consecutive) { let run2 = 0; have = 0; for (const m of marks) { run2 = m.mark === 'yes' ? run2 + 1 : 0; have = Math.max(have, run2) } } else have = marks.filter((m) => m.mark === 'yes').length
  const won = have >= s.target
  let possible
  if (s.consecutive) { let run2 = 0; possible = false; for (const m of marks) { run2 = m.mark === 'no' ? 0 : run2 + 1; if (run2 >= s.target) possible = true } } else possible = have + marks.filter((m) => m.mark === 'open').length >= s.target
  const lost = !won && (!possible || over)
  return { state: won ? 'won' : lost ? 'missed' : 'on', have, need: s.target, words: onWords(s, have), days: marks, people: {}, final: won || lost, pips: true }
}
const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m }

function onWords(s, have) {
  const unit = s.part === 'evening' || s.kind === 'moon' ? 'night' : s.part === 'morning' ? 'morning' : 'day'
  return `${have} of ${s.target} ${unit}${s.target === 1 ? '' : 's'}`
}

const dayName = (d) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dow(d)]
function comingWords(run, today) {
  const n = diffDays(today, run.starts_on)
  return n === 1 ? 'Starts tomorrow' : n < 7 ? `Starts ${dayName(run.starts_on)}` : `Starts in ${n} days`
}

/** A line for a challenge's rule, with its time: "by 7:30 AM". */
export function ruleLine(spec) {
  if (spec.kind === 'by-time' && spec.by_time) return `${spec.blurb || ''}`.trim() || `Everyone by ${clockWords(toMin(spec.by_time))}`
  return spec.blurb || KINDS[spec.kind] || ''
}

/**
 * The step to show for where we are, and the one we're bouncing back to:
 * { tier, back, welcome }. During a welcome back (`run`, or one that got away
 * and another to come) it's where winning it takes us.
 */
export function whereWeAre(lad, run = null) {
  // A welcome back that's already won or lost is in the ladder itself
  const live = run && run.spec && run.spec.comeback && !lad.steps.some((x) => x.id && x.id === run.id)
  const wb = live ? { from_tier: run.spec.from_tier || lad.tier, away: run.spec.away } : lad.pending
  if (!wb) return { tier: lad.tier, back: lad.back, welcome: false }
  const tier = resumeTier(wb.from_tier, wb.away)
  return { tier, back: wb.from_tier > tier ? wb.from_tier : null, welcome: true }
}

/** What's next on the ladder, in a sentence: "One more win and we’re Nestlings." `run` is the challenge on now, if any. */
export function ladderWords(lad, run = null) {
  const w = whereWeAre(lad, run)
  if (w.welcome && run && run.spec && run.spec.comeback && !lad.steps.some((x) => x.id && x.id === run.id)) return `Win this easy one and we’re back on ${tierName(w.tier)}${w.back ? `, then every win is a step up until we’re ${tierName(w.back)} again` : ''}.`
  if (w.welcome) return 'Next: another easy one to welcome us back.'
  if (lad.back) return `Bouncing back: every win is a step up until we’re ${tierName(lad.back)} again.`
  if (lad.tier >= TOP) return 'The top of the ladder. Every win here is one for the shelf.'
  return `${lad.toGo === 1 ? 'One more win' : 'Two wins'} and we’re ${tierName(lad.tier + 1)}.`
}

/**
 * The words when a challenge ends: { title, line, kind }. `lad` (the ladder
 * with this run counted) says whether it took us up a step or welcomed us
 * back: kind 'back', 'up', 'win', 'down' or 'miss'.
 */
export function endWords(run, st, lad = null) {
  const s = run.spec || {}
  const t = s.title || 'The challenge'
  const step = lad && lad.steps.find((x) => x.id === run.id)
  const seed = run.id || run.starts_on
  if (st.state === 'won') {
    if (s.comeback) return { kind: 'back', title: 'Team Hicks is back!', line: `${t}: done. ${pickLine(['Every one of us, back on our lists. Here’s to the next one.', 'Back in the nest, all of us. That’s worth a party.', 'One easy win, and here we are again. It’s good to have us back.'], seed)}` }
    if (step && step.kind === 'up') return { kind: 'up', title: `We’re ${tierName(step.tier)} now!`, line: step.fast ? `${t}: done, and we’re bouncing back. Next up: ${tierInfo(step.tier).line.toLowerCase()}.` : `${t}: done. That’s two ${tierInfo(step.tier - 1).one} wins, so up we go. Next up: ${tierInfo(step.tier).line.toLowerCase()}.` }
    const more = step && step.toGo === 1 && step.tier < TOP ? ` One more win and we’re ${tierName(step.tier + 1)}.` : ''
    return { kind: 'win', title: `${t}: done!`, line: pickLine(['Team Hicks did it.', 'All of us, together. That’s the whole point.', 'A trophy for the family shelf.'], seed) + more }
  }
  const words = st.words ? `${st.words}. ` : ''
  if (s.comeback) return { kind: 'miss', title: `${t} got away this time`, line: 'No harm done. Another easy one is coming, whenever we’re ready.' }
  if (step && step.kind === 'down') return { kind: 'down', title: `${t} got away this time`, line: `${words}We’ll take the next one a step easier.` }
  return { kind: 'miss', title: `${t} got away this time`, line: `${words}The next one is only a few days off.` }
}
const pickLine = (list, seed) => list[Math.abs(hash(String(seed))) % list.length]
