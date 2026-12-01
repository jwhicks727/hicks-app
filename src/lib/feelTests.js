// ============================================
// feelTests.js -- putting one food to the test (tests/feel-tests.test.mjs)
// ============================================
// The trigger finder (src/lib/triggers.js) can only suggest; a test is what tells. Built the way
// the research does it, short of blinding: a few rounds, each a stretch with the food (a little,
// then more, then a normal amount, then two days' rest for a slow reaction) and a stretch without,
// their order in each round picked at random, so drift in her pain can't line up with the food by
// luck. Each round compares its own two stretches, not "the weeks before". It starts only once
// there are two weeks of pain readings and her pain has settled to its usual (no test is started in
// a flare). A plan lists what she'll need and when, to hand to whoever shops and cooks.
import { addDays, diffDays, parts, MONTHS, WEEKDAYS, dow } from './cal/dates.js'
import { keyOf, dayAt, shown } from './feel.js'

export const ROUNDS = 3
export const RAMP = ['a little', 'more', 'a normal amount']
export const RETRY_DAYS = 42 // something avoided is tried again after six weeks
export const NUDGE_AT = 3 // avoiding this many foods: worth a word with her doctor or a dietitian

function rng(seed) {
  let s = seed >>> 0
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const hashOf = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

/**
 * A plan: `rounds` rounds, each a "with" stretch (three days building up, two days' rest) and a
 * "without" stretch (three days), in an order picked at random for each round.
 * { key, label, start, rounds, order: ['with'|'without', …], days: [{ date, phase, round, amount? }] }
 */
export function makePlan({ label, start, rounds = ROUNDS, seed = null }) {
  const r = rng(seed == null ? hashOf(label + start) : seed)
  const order = [], days = []
  let d = start
  const push = (phase, round, amount) => { days.push(amount == null ? { date: d, phase, round } : { date: d, phase, round, amount }); d = addDays(d, 1) }
  for (let i = 0; i < rounds; i++) {
    const first = r() < 0.5 ? 'with' : 'without'
    for (const block of first === 'with' ? ['with', 'without'] : ['without', 'with']) {
      order.push(block)
      if (block === 'with') { RAMP.forEach((_, a) => push('with', i, a)); push('rest', i); push('rest', i) } else { push('without', i); push('without', i); push('without', i) }
    }
  }
  return { key: keyOf(label), label: shown(label), start, rounds, order, days }
}

/** The same plan, moved to start on another day (its order kept). */
export function movePlan(plan, start) {
  const n = diffDays(plan.start, start)
  return { ...plan, start, days: plan.days.map((x) => ({ ...x, date: addDays(x.date, n) })) }
}

/**
 * Is now a good time to start? Two weeks of pain readings in the last four, and her last few days at
 * her usual: { ok, ready, usual, recent, haveDays, why }.
 */
export function calmNow(entries, today) {
  const from = addDays(today, -27)
  const byDay = new Map()
  for (const e of entries) if (e.pain != null && e.on_date >= from && e.on_date <= today) { const c = byDay.get(e.on_date) || []; c.push(e.pain); byDay.set(e.on_date, c) }
  const daily = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([d, v]) => ({ d, avg: v.reduce((a, b) => a + b, 0) / v.length }))
  const haveDays = daily.length
  if (haveDays < 14) return { ok: false, ready: false, haveDays, why: `A test starts once there are two weeks of pain readings to compare with (${haveDays} ${haveDays === 1 ? 'day' : 'days'} so far in the last four weeks).` }
  const sorted = daily.map((x) => x.avg).sort((a, b) => a - b), usual = sorted[Math.floor(sorted.length / 2)]
  const last = daily.filter((x) => x.d > addDays(today, -5))
  if (last.length < 3) return { ok: false, ready: true, haveDays, usual: Math.round(usual * 10) / 10, why: 'Keep a pain reading on most of the next few days first, so the start can be checked against your usual.' }
  const recent = last.slice(-4).reduce((a, b) => a + b.avg, 0) / Math.min(4, last.length)
  const spike = last.filter((x) => x.d > addDays(today, -3)).some((x) => x.avg >= usual + 2)
  const r1 = (x) => Math.round(x * 10) / 10
  if (recent > usual + 0.7 || spike) return { ok: false, ready: true, haveDays, usual: r1(usual), recent: r1(recent), why: `Your pain has been running above your usual these last few days (${r1(recent)} against ${r1(usual)}). A test is clearer once it settles, so it waits.` }
  return { ok: true, ready: true, haveDays, usual: r1(usual), recent: r1(recent), why: null }
}

/**
 * Where a plan is, from her own entries: today's step, each day kept or slipped, each round's two
 * stretches, and once every round is done, what it showed.
 */
export function planStatus(plan, entries, today) {
  if (!plan || !plan.days || !plan.days.length) return null
  const last = plan.days[plan.days.length - 1].date
  const has = (e) => (e.foods || []).some((f) => keyOf(f) === plan.key)
  const onDay = new Map()
  for (const e of entries) if (e.on_date >= plan.start && e.on_date <= last) { const c = onDay.get(e.on_date) || []; c.push(e); onDay.set(e.on_date, c) }
  const days = plan.days.map((x) => {
    const list = onDay.get(x.date) || [], ate = list.some(has)
    const pains = list.filter((e) => e.pain != null).map((e) => e.pain)
    const past = x.date < today
    const kept = x.phase === 'with' ? ate : !ate
    return { ...x, ate, pains, past, today: x.date === today, kept: past || x.date === today ? kept : null, slip: x.phase !== 'with' && ate }
  })
  const rounds = []
  for (let i = 0; i < plan.rounds; i++) {
    const mine = days.filter((x) => x.round === i)
    const withDays = mine.filter((x) => x.phase !== 'without'), without = mine.filter((x) => x.phase === 'without')
    const pain = (l) => { const v = l.flatMap((x) => x.pains); return v.length >= 3 ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null }
    const done = mine.every((x) => x.past)
    const slips = mine.filter((x) => x.slip).length, missed = withDays.filter((x) => x.phase === 'with' && x.past && !x.ate).length
    const w = pain(withDays), wo = pain(without)
    rounds.push({ round: i, done, withPain: w, withoutPain: wo, diff: w != null && wo != null ? Math.round((w - wo) * 10) / 10 : null, slips, missed, counts: done && !slips && missed < 2 && w != null && wo != null })
  }
  const step = days.find((x) => x.date === today) || null
  const phase = today < plan.start ? 'ahead' : today > last ? 'done' : 'running'
  const out = { phase, step, days, rounds, last, startsIn: phase === 'ahead' ? diffDays(today, plan.start) : 0, dayNo: phase === 'running' ? diffDays(plan.start, today) + 1 : null, of: plan.days.length }
  if (phase !== 'done') return out
  const valid = rounds.filter((x) => x.counts)
  if (valid.length < 2) return { ...out, verdict: 'incomplete' }
  const diffs = valid.map((x) => x.diff), avg = diffs.reduce((a, b) => a + b, 0) / diffs.length
  const verdict = diffs.every((x) => x > 0) && avg >= 1 ? 'trigger' : diffs.every((x) => x < 0) && avg <= -1 ? 'helps' : Math.abs(avg) < 0.6 ? 'none' : 'unclear'
  return { ...out, verdict, avg: Math.round(avg * 10) / 10, counted: valid.length }
}

export const VERDICTS = {
  trigger: (l, s) => `Your pain ran higher in the stretches with ${l} in every round that counted (${s.counted} of ${s.counted}), by ${s.avg} on average. That points to ${l} as a trigger for you.`,
  helps: (l, s) => `Your pain ran lower in the stretches with ${l}, in every round that counted, by ${Math.abs(s.avg)} on average. It may even help.`,
  none: (l, s) => `No real difference with ${l} or without it (${s.avg >= 0 ? '+' : ''}${s.avg} on average). It doesn’t look like a trigger for you.`,
  unclear: (l, s) => `The rounds didn’t agree (${s.avg >= 0 ? '+' : ''}${s.avg} on average), so this test can’t say. Another test later, or a longer one, would.`,
  incomplete: (l) => `Too few rounds counted (a slip, a missed day, or too few pain readings), so this test can’t say about ${l}. It can be run again.`,
}

/** What a day asks of her, in a few words. */
export function stepWords(step, label) {
  if (!step) return ''
  const l = label.toLowerCase()
  if (step.phase === 'with') return [`Have a little ${l}.`, `Have a bit more ${l} than yesterday.`, `Have a normal amount of ${l}.`][step.amount]
  if (step.phase === 'rest') return `No ${l} today. A rest day, so a slow reaction shows here.`
  return `No ${l} today.`
}

const dayName = (d) => { const [, m, dd] = parts(d); return `${WEEKDAYS[dow(d)].slice(0, 3)} ${MONTHS[m - 1].slice(0, 3)} ${dd}` }
/** Runs of days in a phase, for the plan's text ("Dec 6 to 13"). */
function runs(days, test) {
  const out = []
  for (const x of days) {
    if (!test(x)) continue
    const last = out[out.length - 1]
    if (last && addDays(last.to, 1) === x.date) last.to = x.date
    else out.push({ from: x.date, to: x.date })
  }
  return out.map((r) => (r.from === r.to ? dayName(r.from) : `${dayName(r.from)} to ${dayName(r.to)}`))
}

/** The plan as plain words to hand over: when she'll need it, how much, and when none at all. */
export function planText(plan, who = '') {
  const l = plan.label.toLowerCase(), whose = who ? `${who}’s` : 'A'
  const need = plan.days.filter((x) => x.phase === 'with')
  return [
    `${whose} ${l} test (from Food & Feel)`,
    `${plan.days.length} days, ${dayName(plan.start)} to ${dayName(plan.days[plan.days.length - 1].date)}.`,
    '',
    `${l[0].toUpperCase() + l.slice(1)} needed on ${need.length} days:`,
    ...need.map((x) => `• ${dayName(x.date)}: ${RAMP[x.amount]}`),
    '',
    `No ${l} at all on the other days: ${runs(plan.days, (x) => x.phase !== 'with').join('; ')}.`,
    'It matters that the other days have none, even hidden in a sauce.',
  ].join('\n')
}

/** The days she'll need it, as a calendar file to add anywhere (all-day events, nothing else in it). */
export function planIcs(plan, who = '') {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const esc = (s) => s.replace(/[\\;,]/g, (c) => '\\' + c)
  const ev = plan.days.filter((x) => x.phase === 'with').map((x, i) => [
    'BEGIN:VEVENT', `UID:feel-${plan.key}-${plan.start}-${i}@teamhicks`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${x.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(x.date, 1).replace(/-/g, '')}`,
    `SUMMARY:${esc(`${plan.label}${who ? ` for ${who}` : ''}: ${RAMP[x.amount]}`)}`, 'END:VEVENT',
  ].join('\r\n'))
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Team Hicks//Food & Feel//EN', ...ev, 'END:VCALENDAR'].join('\r\n')
}

// ---- What she's avoiding, and when to try it again ------------------------------------------

/** Add a food to the list of what she's avoiding, with a day to try it again. */
export function avoid(list, label, today, retry = addDays(today, RETRY_DAYS)) {
  const k = keyOf(label)
  return [...(list || []).filter((x) => x.key !== k), { key: k, label: shown(label), since: today, retry }]
}
export const unavoid = (list, key) => (list || []).filter((x) => x.key !== key)
export const dueToRetry = (list, today) => (list || []).filter((x) => x.retry <= today)

/**
 * What could be tested next, best first: the finder's alerts, then what it's watching, then anything
 * avoided long enough to try again. A family is tested through one of its foods. Never what's being
 * tested now. [{ key, label, why, from }]
 */
export function suggestions(found, prefs, today) {
  const out = [], seen = new Set()
  const testing = prefs && prefs.test ? prefs.test.key : null
  const add = (label, why, from) => { const k = keyOf(label); if (!k || seen.has(k) || k === testing) return; seen.add(k); out.push({ key: k, label: shown(label), why, from }) }
  const avoiding = new Set(((prefs && prefs.avoiding) || []).filter((x) => x.retry > today).map((x) => x.key))
  for (const f of [...((found && found.findings) || []), ...((found && found.watching) || [])]) {
    if (f.direction !== 'trigger' || f.kind === 'habit') continue
    const label = f.kind === 'family' ? (f.members && f.members[0]) : f.pair ? null : f.label
    if (!label || avoiding.has(keyOf(label))) continue
    add(label, f.tier === 'likely' ? 'The trigger finder says it’s worth testing.' : f.kind === 'family' ? `The trigger finder is watching the ${f.label.toLowerCase()}.` : 'The trigger finder is watching it, not sure yet.', f.tier === 'likely' ? 'alert' : 'watching')
  }
  for (const a of dueToRetry(prefs && prefs.avoiding, today)) add(a.label, `You’ve avoided it since ${dayName(a.since)}. Time to see if that still holds.`, 'retry')
  return out
}
