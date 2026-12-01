import { useEffect, useMemo, useState } from 'react'
import { Card } from '../../ui/Card.jsx'
import { Sheet } from '../../ui/Sheet.jsx'
import { Toast } from '../../ui/Toast.jsx'
import { Link } from '../../shell/Link.jsx'
import { Head, TINT, PRIVATE } from './shared.jsx'
import { useSession } from '../../lib/auth.js'
import { useFamily } from '../../lib/useCalendar.js'
import { useFeel, useTriggers, useFeelRecipes } from '../../lib/useFeel.js'
import { navigate } from '../../lib/router.js'
import { addDays } from '../../lib/cal/dates.js'
import { FoodIcon } from '../../kitchen/FoodIcon.jsx'
import { iconFor } from '../../lib/kitchen/food.js'
import { onDay, summary, week, gentleNews, gentleDays, kindWord, longDay, shortDay, dayAt, clockAt, hourAt, painColour, inkOn, checkInDue, MEAL_NAMES, PAIN_WORDS, AMOUNTS, TAG_WORDS } from '../../lib/feel.js'
import { planStatus, stepWords } from '../../lib/feelTests.js'
import Logger from './Logger.jsx'
import Patterns, { headline } from './Patterns.jsx'
import Tests from './Tests.jsx'
import Report from './Report.jsx'
import Buttons from './Buttons.jsx'
import Breathe from './Breathe.jsx'
import './feel.css'

// /feel                 keep what you ate and how you feel; today, the week, anything noticed
// /feel/<yyyy-mm-dd>     one day
// /feel/patterns         what the trigger finder has found, with why, and what it's watching
// /feel/report           for the doctor: a stretch of days, ready to print
// /feel/buttons          your buttons: take one away, bring one back, add your own
// /feel/tests            put a food to the test: rounds with and without, the plan to hand over, what it showed
// /feel/breathe          a minute to breathe, over one of Laurie's paintings
// Only its keeper can read Food & Feel: the database returns no one else's rows, and
// nothing in it is sent to Claude or anywhere else.
const DAY = /^\d{4}-\d{2}-\d{2}$/

export default function Feel({ rest = [] }) {
  const session = useSession()
  const family = useFamily(session)
  const email = session && session.user.email ? session.user.email.toLowerCase() : null
  const me = email ? family.members.find((m) => (m.email || '').toLowerCase() === email) : null
  const f = useFeel(session, me)
  const cookbook = useFeelRecipes(session)
  const found = useTriggers(f.entries, f.loaded, { noticed: f.prefs.noticed || {}, confirmed: f.prefs.confirmed || {}, recipes: cookbook.map })
  const today = dayAt(Date.now())

  // What the finder noticed and confirmed is kept (her own row), so "noticed, then held up since" spans visits
  useEffect(() => {
    if (!found || !found.ready || !f.loaded || !f.hasPrefs) return
    const same = (a, b) => JSON.stringify(a || {}) === JSON.stringify(b || {})
    if (!same(found.noticed, f.prefs.noticed) || !same(found.confirmed, f.prefs.confirmed)) f.savePrefs({ noticed: found.noticed, confirmed: found.confirmed })
  }, [found]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keeping one makes its settings row, so Home's door appears for its keeper
  useEffect(() => {
    if (f.loaded && !f.hasPrefs && me && f.entries.some((e) => !e.queued)) f.savePrefs({})
  }, [f.loaded, f.hasPrefs, f.entries.length, me]) // eslint-disable-line react-hooks/exhaustive-deps

  // Home's door says when a pattern is waiting to be read: keep its count in step
  useEffect(() => {
    if (!found || !found.ready || !f.loaded) return
    const seen = new Set(f.prefs.seen || [])
    const unread = found.findings.filter((x) => !seen.has(x.id)).length
    if (unread !== (+f.prefs.unread || 0)) f.savePrefs({ unread })
  }, [found]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!session || (family.loaded && !me)) {
    return (
      <>
        <header className="hero span-6"><span className="kicker">Only yours</span><h1 className="greet">Food &amp; Feel</h1></header>
        <Card tint={TINT} label="Not connected" glyph="pot" className="span-6"><p>Each of us can keep what we eat and how we feel, only for ourselves, in the database, and the database isn’t connected on this copy of the app.</p></Card>
      </>
    )
  }
  const props = { f, me, today, found, cookbook: cookbook.titles }
  if (DAY.test(rest[0] || '')) return <DayPage date={rest[0]} {...props} />
  if (rest[0] === 'patterns') return <Patterns {...props} />
  if (rest[0] === 'report') return <Report {...props} />
  if (rest[0] === 'buttons') return <Buttons {...props} />
  if (rest[0] === 'tests') return <Tests {...props} />
  if (rest[0] === 'breathe') return <Breathe />
  return <FeelHome {...props} />
}

function FeelHome({ f, me, today, found, cookbook }) {
  const [kept, setKept] = useState(null) // the last one kept, for its toast and Undo
  const [hard, setHard] = useState(false)
  const [open, setOpen] = useState(null)
  const list = useMemo(() => onDay(f.entries, today), [f.entries, today])
  const s = summary(list)
  const days = useMemo(() => week(f.entries, today), [f.entries, today])
  const gentle = useMemo(() => gentleNews(f.entries, today), [f.entries, today])
  const seen = new Set(f.prefs.seen || [])
  const fresh = found && found.ready ? found.findings.filter((x) => !seen.has(x.id)) : []
  const plan = f.prefs.test && f.prefs.test.days ? f.prefs.test : null
  const test = plan ? planStatus(plan, f.entries, today) : null
  const due = f.loaded ? checkInDue(f.entries) : null
  const eyebrow = [longDay(today), s.meals ? `${s.meals} ${s.meals === 1 ? 'meal' : 'meals'} kept` : null, s.readings ? `pain ${s.pains.join(' → ')}` : null].filter(Boolean).join(' · ')
  return (
    <>
      <Head title="Food & Feel" eyebrow={eyebrow} />
      {fresh.length > 0 && (
        <Link to="/feel/patterns" className="shine span-6 fe-alert">
          <span className="fe-alert-t"><small>The trigger finder noticed something</small><b>{headline(fresh[0])}</b></span>
          <span className="n">{fresh.length === 1 ? 'Read why' : `${fresh.length} new`}</span>
        </Link>
      )}
      {gentle && <Gentle news={gentle} />}
      {due && <CheckIn f={f} slot={due} onKept={(row) => setKept({ row })} />}
      {test && test.phase !== 'done' && (
        <Link to="/feel/tests" className="card span-6 fe-today-test" style={{ '--tint': '#B4593A' }}>
          <small>{test.phase === 'ahead' ? `The ${plan.label.toLowerCase()} test starts ${test.startsIn === 1 ? 'tomorrow' : longDay(plan.start)}` : `Testing ${plan.label.toLowerCase()}, day ${test.dayNo} of ${test.of}`}</small>
          <b>{test.phase === 'ahead' ? stepWords(plan.days[0], plan.label) : stepWords(test.step, plan.label)}</b>
        </Link>
      )}
      {test && test.phase === 'done' && <Link to="/feel/tests" className="shine span-6"><span>The {plan.label.toLowerCase()} test is done. See what it showed.</span><span className="n">Open</span></Link>}
      <Card tint={TINT} label="Keep one" glyph="pot" tag="Only you" className="span-4 fe-keep">
        {f.loaded ? <Logger f={f} today={today} cookbook={cookbook} onKept={(row, queued) => { setKept({ row, queued }); setHard(row.pain != null && row.pain >= 7) }} /> : <p className="muted">Opening…</p>}
        {f.waiting > 0 && <p className="fe-waiting" role="status">{f.waiting === 1 ? 'One is waiting on this phone for a signal; it will be sent by itself.' : `${f.waiting} are waiting on this phone for a signal; they will be sent by themselves.`}</p>}
      </Card>
      <div className="span-2 fe-side">
        {hard && (
          <Card tint="#6A7FA8" label="A hard one" glyph="star" className="fe-hard">
            <p>I’m sorry it hurts this much right now. Want a minute to breathe, over one of Laurie’s paintings?</p>
            <div className="form-actions"><Link to="/feel/breathe" className="btn">A minute to breathe</Link><button type="button" className="btn ghost" onClick={() => setHard(false)}>Not now</button></div>
          </Card>
        )}
        <Card tint={TINT} label="Today" glyph="calendar">
          <DayGraph list={list} />
          <Timeline list={list} onOpen={setOpen} empty="Nothing kept yet today. Whatever you keep shows here, in order." />
        </Card>
        <Card tint={TINT} label="This week" glyph="weather">
          <WeekStrip days={days} today={today} />
          <GentleLine entries={f.entries} today={today} />
        </Card>
        <Card tint={TINT} label="Yours" glyph="star">
          <nav className="fe-links" aria-label="Food & Feel">
            <Link to="/feel/patterns">Triggers and patterns<span>{found && found.ready ? (found.findings.length ? `${found.findings.length} worth testing, with why` : found.watching.length ? `Watching ${found.watching.length}; nothing sure yet` : 'Watching quietly; nothing sure yet') : found ? `Starts after two weeks of notes (${found.days} ${found.days === 1 ? 'day' : 'days'} so far)` : 'Looking…'}</span></Link>
            <Link to="/feel/tests">Put it to the test<span>{plan ? `Testing ${plan.label.toLowerCase()}` : (f.prefs.avoiding || []).length ? `Rounds with and without; ${(f.prefs.avoiding || []).length} you’re avoiding` : 'Rounds with and without a food, and what you’re avoiding'}</span></Link>
            <Link to="/feel/report">For the doctor<span>A stretch of days, ready to print or save</span></Link>
            <Link to={`/feel/${addDays(today, -1)}`}>Look back<span>Any day, one at a time</span></Link>
            <Link to="/feel/buttons">Your buttons<span>Take one away, bring one back, add your own</span></Link>
            <Link to="/feel/breathe">A minute to breathe<span>Over one of Laurie’s paintings</span></Link>
          </nav>
          <p className="muted fe-private">{PRIVATE}</p>
        </Card>
      </div>
      {open && <EditSheet f={f} today={today} entry={open} onClose={() => setOpen(null)} onRemoved={(e) => { setOpen(null); setKept({ removed: e }) }} />}
      {kept && <KeptToast f={f} kept={kept} onClose={() => setKept(null)} />}
    </>
  )
}

/** The gentle check-in: how's the pain right now, a tap, even a 0 (a steady picture beats only the bad moments). */
function CheckIn({ f, slot, onKept }) {
  const [busy, setBusy] = useState(false)
  return (
    <section className="card span-6 fe-checkin" style={{ '--tint': TINT }} aria-label="A check-in">
      <span className="label">How’s the pain right now?<span className="ex">{slot[0].toUpperCase() + slot.slice(1)} check-in</span></span>
      <div className="fe-scale" role="group" aria-label="Pain right now, 0 to 10">
        {Array.from({ length: 11 }, (_, n) => <button key={n} type="button" disabled={busy} style={{ '--pc': painColour(n), '--pi': inkOn(n) }} aria-label={`${n}: ${PAIN_WORDS[n]}`} onClick={async () => { setBusy(true); const r = await f.add({ at: new Date().toISOString(), foods: [], pain: n }); setBusy(false); if (r.row) onKept(r.row) }}>{n}</button>)}
      </div>
      <p className="muted">A 0 counts too: steady readings, good moments included, give the truest picture.</p>
    </section>
  )
}

/** "Kept. …" with an Undo, or "Removed" with an Undo that keeps it again. */
export function KeptToast({ f, kept, onClose }) {
  if (kept.removed) return <Toast action="Undo" onAction={async () => { await f.restore(kept.removed); onClose() }} onClose={onClose}>Removed.</Toast>
  const words = kept.queued ? 'Kept on this phone for now: no signal. It’ll be sent by itself.' : kindWord(kept.row)
  return <Toast action="Undo" onAction={async () => { await f.remove(kept.row); onClose() }} onClose={onClose}>{words}</Toast>
}

export function EditSheet({ f, today, entry, onClose, onRemoved }) {
  const [err, setErr] = useState(null)
  return (
    <Sheet title={`${clockAt(entry.at)}, ${shortDay(entry.on_date || dayAt(entry.at))}`} onClose={onClose}>
      <Logger f={f} today={today} date={entry.on_date || dayAt(entry.at)} entry={entry} onKept={onClose} onCancel={onClose} />
      <button type="button" className="fe-link fe-remove" onClick={async () => { const r = await f.remove(entry); if (r.error) setErr(r.error); else onRemoved(entry) }}>Remove this one</button>
      {err && <p className="err" role="alert">{err}</p>}
    </Sheet>
  )
}

/** A day's entries in order: the time, what was eaten (with its drawing), the pain and its words. */
export function Timeline({ list, onOpen, empty }) {
  if (!list.length) return <p className="muted">{empty}</p>
  return (
    <ol className="fe-timeline">
      {list.map((e) => (
        <li key={e.id}>
          <button type="button" onClick={() => onOpen(e)} aria-label={`${clockAt(e.at)}: open to change`}>
            <span className="fe-t">{clockAt(e.at).replace(' ', ' ')}</span>
            <span className="fe-what">
              {(e.foods || []).length > 0 && (
                <span className="fe-ate">
                  {e.meal && <small>{MEAL_NAMES[e.meal]}</small>}
                  <span className="fe-icons" aria-hidden="true">{e.foods.map((x) => iconFor(x)).filter(Boolean).slice(0, 4).map((n, i) => <FoodIcon key={n + i} name={n} size={20} />)}</span>
                  <span>{e.foods.map((x) => (e.portions && e.portions[x] ? `${x} (${AMOUNTS[e.portions[x]]})` : x)).join(', ')}</span>
                </span>
              )}
              {(e.pain != null || (e.words || []).length > 0 || (e.body || []).length > 0) && (
                <span className="fe-felt">
                  {e.pain != null && <b className="fe-pain" style={{ '--pc': painColour(e.pain), '--pi': inkOn(e.pain) }} title={PAIN_WORDS[e.pain]}>{e.pain}</b>}
                  <span>{[...(e.words || []), ...(e.body || []).map((b) => (e.words || []).length ? `in the ${b.toLowerCase()}` : b)].join(', ') || PAIN_WORDS[e.pain]}</span>
                </span>
              )}
              {(e.tags || []).length > 0 && <span className="fe-tagged">{e.tags.map((t) => TAG_WORDS[t]).filter(Boolean).join(' · ')}</span>}
              {e.note && <span className="fe-noted">{e.note}</span>}
              {e.queued && <small className="fe-q">Waiting for a signal</small>}
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}

/** Pain through the day as a line, with a tick for each time something was eaten. */
export function DayGraph({ list }) {
  const pains = list.filter((e) => e.pain != null)
  if (!pains.length) return null
  const x = (t) => 14 + (Math.min(24, Math.max(5, hourAt(t))) - 5) / 19 * 276
  const y = (p) => 70 - p * 6
  const pts = pains.map((e) => [x(e.at), y(e.pain), e.pain])
  return (
    <svg className="fe-graph" viewBox="0 0 300 96" role="img" aria-label={`Pain today: ${pains.map((e) => `${e.pain} at ${clockAt(e.at)}`).join(', ')}`}>
      {[0, 5, 10].map((p) => <g key={p}><line x1="14" x2="290" y1={y(p)} y2={y(p)} className="fe-grid" /><text x="2" y={y(p) + 3} className="fe-ax">{p}</text></g>)}
      {pts.length > 1 && <polyline points={pts.map((p) => p.slice(0, 2).join(',')).join(' ')} className="fe-line" />}
      {pts.map(([cx, cy, p], i) => <circle key={i} cx={cx} cy={cy} r="4.5" fill={painColour(p)} className="fe-dot" />)}
      {list.filter((e) => (e.foods || []).length).map((e) => <rect key={e.id} x={x(e.at) - 1.5} y="78" width="3" height="7" rx="1" className="fe-tick" />)}
      {[[6, '6am'], [12, 'noon'], [18, '6pm']].map(([h, l]) => <text key={l} x={14 + (h - 5) / 19 * 276} y="95" textAnchor="middle" className="fe-ax">{l}</text>)}
    </svg>
  )
}

/** Seven days: each its own colour by the day's average pain, a tap to open it. */
export function WeekStrip({ days, today }) {
  return (
    <ol className="fe-week">
      {days.map((d) => (
        <li key={d.date}>
          <Link to={`/feel/${d.date}`} aria-label={`${longDay(d.date)}${d.readings ? `: average pain ${d.avg}, highest ${d.max}` : ': no pain kept'}`} aria-current={d.date === today ? 'date' : undefined}>
            <span className="fe-wd">{['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(d.date + 'T12:00:00Z').getUTCDay()]}</span>
            <span className="fe-bar" style={{ '--h': d.readings ? `${10 + d.avg * 9}%` : '0%', '--pc': painColour(d.avg) }} />
            <b>{d.readings ? d.avg : '·'}</b>
          </Link>
        </li>
      ))}
    </ol>
  )
}

function GentleLine({ entries, today }) {
  const g = gentleDays(entries, today)
  if (!g.of) return <p className="muted">Each day’s colour is its average pain, once there’s a reading.</p>
  return <p className="muted">{g.gentle ? `${g.gentle} gentle ${g.gentle === 1 ? 'day' : 'days'} this week (nothing above 3).` : 'Each day’s colour is its average pain.'}</p>
}

/** The gentlest week in five: the rainbow gleam, once on this device. */
function Gentle({ news }) {
  const key = 'teamhicks.feel.gleamed'
  const [first] = useState(() => { try { const was = localStorage.getItem(key); localStorage.setItem(key, news.id); return was !== news.id } catch { return false } })
  return (
    <section className={'fe-gentle span-6' + (first ? ' fe-gleaming' : '')} aria-label="Good news">
      {first && <span className="fe-gleam" aria-hidden="true" />}
      <b>Your gentlest week in {news.weeks}.</b>
      <span>Your pain has averaged {news.avg} these seven days; the best week before was {news.before}. Whatever you’re doing, it’s showing.</span>
    </section>
  )
}

/** Day to day on one screen: the address changes without adding a step, so Back leaves the days. */
const Swap = ({ to, children }) => <a href={to} onClick={(e) => { e.preventDefault(); navigate(to, { replace: true }) }}>{children}</a>

function DayPage({ f, today, date, cookbook }) {
  const list = useMemo(() => onDay(f.entries, date), [f.entries, date])
  const s = summary(list)
  const [open, setOpen] = useState(null), [adding, setAdding] = useState(false), [kept, setKept] = useState(null)
  const future = date > today
  return (
    <>
      <Head title={date === today ? 'Today' : longDay(date)} crumb={['/feel', 'Food & Feel']} eyebrow={s.readings ? `Pain ${s.min === s.max ? s.max : `${s.min} to ${s.max}`}, averaging ${s.avg} · ${s.meals} ${s.meals === 1 ? 'meal' : 'meals'}` : s.meals ? `${s.meals} ${s.meals === 1 ? 'meal' : 'meals'} kept` : null} />
      <Card tint={TINT} label={longDay(date)} glyph="calendar" className="span-4">
        {!f.loaded ? <p className="muted">Opening…</p> : future ? <p className="muted">That day hasn’t come yet.</p> : (
          <>
            <DayGraph list={list} />
            <Timeline list={list} onOpen={setOpen} empty="Nothing kept on this day." />
            {adding
              ? <Logger f={f} today={today} date={date} cookbook={cookbook} onKept={(row, queued) => { setAdding(false); setKept({ row, queued }) }} onCancel={() => setAdding(false)} />
              : <button type="button" className="btn ghost" onClick={() => setAdding(true)}>Add to this day</button>}
          </>
        )}
      </Card>
      <nav className="fe-pn span-2" aria-label="Other days">
        <Swap to={`/feel/${addDays(date, -1)}`}>‹ {shortDay(addDays(date, -1))}</Swap>
        {date < today ? <Swap to={`/feel/${addDays(date, 1)}`}>{shortDay(addDays(date, 1))} ›</Swap> : <span />}
      </nav>
      {open && <EditSheet f={f} today={today} entry={open} onClose={() => setOpen(null)} onRemoved={(e) => { setOpen(null); setKept({ removed: e }) }} />}
      {kept && <KeptToast f={f} kept={kept} onClose={() => setKept(null)} />}
    </>
  )
}
