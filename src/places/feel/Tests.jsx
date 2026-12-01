import { useMemo, useState } from 'react'
import { Card } from '../../ui/Card.jsx'
import { Toast } from '../../ui/Toast.jsx'
import { Link } from '../../shell/Link.jsx'
import { navigate } from '../../lib/router.js'
import { useDraft } from '../../lib/useDraft.js'
import { addDays } from '../../lib/cal/dates.js'
import { Head, TINT } from './shared.jsx'
import { suggest, shortDay, longDay, painColour, splitItems } from '../../lib/feel.js'
import { makePlan, movePlan, calmNow, planStatus, planText, planIcs, stepWords, avoid, unavoid, suggestions, VERDICTS, RAMP, NUDGE_AT, RETRY_DAYS } from '../../lib/feelTests.js'

// /feel/tests: putting one food to the test (src/lib/feelTests.js). From a suggestion (the trigger
// finder, or something avoided long enough to try again) or her own "I want to try ___". It plans the
// rounds and starts only once her pain has settled; the plan of what she'll need and when can be
// shared, printed or added to a calendar for whoever shops and cooks. Kept in feel_settings.prefs
// (`test`, `tests`, `avoiding`), her own row, so every phone of hers shows the same.
const WANT = 'feel.want'
const PREFIX = 'teamhicks.draft.'
/** From anywhere in Food & Feel: open the tests page with this food filled in. */
export function wantToTry(label) {
  try { localStorage.setItem(PREFIX + WANT, JSON.stringify({ item: label, rounds: 3 })) } catch { /* it opens empty */ }
  navigate('/feel/tests')
}
const lower = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s)

export default function Tests({ f, me, today, found }) {
  const plan = f.prefs.test && f.prefs.test.days ? f.prefs.test : null
  const status = plan ? planStatus(plan, f.entries, today) : null
  const calm = useMemo(() => calmNow(f.entries, today), [f.entries, today])
  const ideas = suggestions(found, f.prefs, today)
  const avoiding = f.prefs.avoiding || []
  const past = [...(f.prefs.tests || [])].reverse()
  const [undo, setUndo] = useState(null)
  const startPlan = (label, rounds) => {
    const p = makePlan({ label, start: addDays(today, 1), rounds, seed: (Date.now() >>> 0) })
    f.savePrefs({ test: p })
  }
  return (
    <>
      <Head title="Put it to the test" crumb={['/feel', 'Food & Feel']} />
      {plan && status && <PlanCard f={f} me={me} plan={plan} status={status} calm={calm} today={today} onUndo={setUndo} className="span-6" />}
      {!plan && <WantCard f={f} calm={calm} onPlan={startPlan} />}
      {!plan && ideas.length > 0 && (
        <Card tint="#B4593A" label="Worth testing" glyph="star" className="span-3">
          <ul className="fe-ideas">
            {ideas.map((x) => (
              <li key={x.key}>
                <span><b>{x.label}</b><small>{x.why}</small></span>
                <button type="button" className="btn ghost" disabled={!calm.ok} onClick={() => startPlan(x.label, 3)}>Plan a test</button>
              </li>
            ))}
          </ul>
          {!calm.ok && <p className="muted">{calm.why}</p>}
        </Card>
      )}
      <AvoidCard f={f} today={today} avoiding={avoiding} onUndo={setUndo} />
      {past.length > 0 && (
        <Card tint={TINT} label="Tests done" glyph="calendar" className="span-3">
          <ul className="fe-past">
            {past.map((t, i) => (
              <li key={t.key + t.start + i}><b>{t.label}</b><span>{shortDay(t.start)} to {shortDay(t.last || t.start)}</span><p>{t.words}</p></li>
            ))}
          </ul>
        </Card>
      )}
      <Card tint="#8A8070" label="How a test works" glyph="weather" className="span-3">
        <details className="fe-how">
          <summary>Why rounds, and why in a random order</summary>
          <p>Your pain drifts on its own: a good week, a bad week. One week without a food and one try can’t tell the food from that drift. So a test is a few rounds, each a stretch with it (a little, then more, then a normal amount, then two rest days for a slow reaction) and a stretch without, their order in each round picked at random. If your pain rises with it every round and falls without it, that’s hard to explain any other way.</p>
          <p>It starts only once your pain has settled to its usual, because after a flare pain eases by itself and would make the stretches without look better than they are.</p>
          <p>Have none of it on the other days, even hidden in a sauce. A day you slip just takes that round out; it never spoils the test.</p>
        </details>
      </Card>
      {undo && <Toast action="Undo" onAction={() => { undo.back(); setUndo(null) }} onClose={() => setUndo(null)}>{undo.said}</Toast>}
    </>
  )
}

/** "I want to try ___": any food, with what she's written before suggested as she types. */
function WantCard({ f, calm, onPlan }) {
  const [d, setD, clear] = useDraft(WANT, { item: '', rounds: 3 })
  const sugg = useMemo(() => suggest(d.item, f.entries, 'foods', { prefs: f.prefs, limit: 5 }), [d.item, f.entries, f.prefs])
  const item = splitItems(d.item)[0] || ''
  return (
    <Card tint="#B4593A" label="I want to try…" glyph="pot" className="span-3 fe-want">
      <p>Any food: something you suspect, or something you’ve been avoiding and want to bring back.</p>
      <label className="fe-own-row"><span className="sr">The food to test</span>
        <input value={d.item} placeholder="Ginger, dairy, tomatoes…" maxLength={80} onChange={(e) => setD({ ...d, item: e.target.value })} />
      </label>
      {sugg.length > 0 && <div className="fe-sugg">{sugg.map((s) => <button key={s.key} type="button" className="fe-chip" onClick={() => setD({ ...d, item: s.label })}><span>{s.label}</span></button>)}</div>}
      <div className="choice-row" role="group" aria-label="How long">
        <button type="button" aria-pressed={d.rounds === 3} onClick={() => setD({ ...d, rounds: 3 })}>Three rounds, 24 days</button>
        <button type="button" aria-pressed={d.rounds === 2} onClick={() => setD({ ...d, rounds: 2 })}>Two rounds, 16 days</button>
      </div>
      <div className="form-actions"><button type="button" className="btn" disabled={!item || !calm.ok} onClick={() => { onPlan(item, d.rounds); clear() }}>Make a plan</button></div>
      {!calm.ok ? <p className="muted">{calm.why}</p> : <p className="muted">It starts tomorrow, so there’s a day to get what you’ll need. Three rounds tell more clearly; two are quicker.</p>}
    </Card>
  )
}

/** The test under way: today's step, the days so far, the plan to hand over, and at the end what it showed. */
function PlanCard({ f, me, plan, status, calm, today, onUndo, className }) {
  const l = lower(plan.label)
  const who = me ? me.name : ''
  const [msg, setMsg] = useState(null)
  const text = planText(plan, who)
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: `${plan.label} test`, text }); return }
      await navigator.clipboard.writeText(text); setMsg('Copied. Paste it into a message.')
    } catch { /* closed the share sheet */ }
  }
  const ics = () => {
    const url = URL.createObjectURL(new Blob([planIcs(plan, who)], { type: 'text/calendar' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `${plan.key}-test.ics` })
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  const stop = () => { const before = f.prefs.test; f.savePrefs({ test: null }); onUndo({ said: `Stopped the ${l} test.`, back: () => f.savePrefs({ test: before }) }) }
  const finish = (andAvoid) => {
    const words = VERDICTS[status.verdict](l, status)
    f.savePrefs({
      test: null,
      tests: [...(f.prefs.tests || []), { key: plan.key, label: plan.label, start: plan.start, last: status.last, verdict: status.verdict, avg: status.avg ?? null, words }].slice(-20),
      ...(andAvoid ? { avoiding: avoid(f.prefs.avoiding, plan.label, today) } : {}),
    })
  }
  const held = status.phase === 'running' && status.dayNo === 1 && !calm.ok
  return (
    <Card tint="#B4593A" label={`Testing ${l}`} glyph="calendar" tag={status.phase === 'running' ? `Day ${status.dayNo} of ${status.of}` : null} className={className + ' fe-plan'}>
      {status.phase === 'ahead' && <p className="fe-test-big">Starts {status.startsIn === 1 ? 'tomorrow' : longDay(plan.start)}. First: {lower(stepWords(plan.days[0], plan.label))}</p>}
      {status.phase === 'running' && <p className="fe-test-big"><b>Today:</b> {stepWords(status.step, plan.label)}</p>}
      {(status.phase === 'ahead' || held) && !calm.ok && calm.ready && (
        <div className="fe-held">
          <p>{calm.why}</p>
          <button type="button" className="btn ghost" onClick={() => f.savePrefs({ test: movePlan(plan, addDays(today, 3)) })}>Move the start to {shortDay(addDays(today, 3))}</button>
        </div>
      )}
      {status.phase !== 'done' && <Strip status={status} />}
      {status.phase !== 'done' && <p className="fe-legend"><i className="fe-s-with" />with {l} (dots: a little to normal) <i className="fe-s-rest" />rest day <i className="fe-s-without" />without</p>}
      {status.phase === 'done' && <Result plan={plan} status={status} />}
      {status.phase !== 'done' && (
        <div className="form-actions">
          <button type="button" className="btn" onClick={share}>Share the plan</button>
          <button type="button" className="btn ghost" onClick={ics}>Add to a calendar</button>
          <button type="button" className="btn ghost" onClick={() => window.print()}>Print it</button>
        </div>
      )}
      {msg && <p className="muted" role="status">{msg}</p>}
      {status.phase !== 'done' && <pre className="fe-plan-text fe-printable">{text}</pre>}
      {status.phase === 'done'
        ? (
          <div className="form-actions">
            {status.verdict === 'trigger' && <button type="button" className="btn" onClick={() => finish(true)}>Avoid it for now (try again {shortDay(addDays(today, RETRY_DAYS))})</button>}
            <button type="button" className={status.verdict === 'trigger' ? 'btn ghost' : 'btn'} onClick={() => finish(false)}>Done</button>
          </div>
        )
        : <button type="button" className="fe-link" onClick={stop}>Stop the test</button>}
    </Card>
  )
}

/** The days of the test as a strip: with (and how much), rest, without; a tick where kept, a mark where slipped. */
function Strip({ status }) {
  return (
    <ol className="fe-strip" aria-label="The test, day by day">
      {status.days.map((x) => (
        <li key={x.date} className={`fe-s-${x.phase}${x.today ? ' fe-s-today' : ''}${x.slip ? ' fe-s-slip' : ''}`} title={`${shortDay(x.date)}: ${x.phase === 'with' ? RAMP[x.amount] : x.phase === 'rest' ? 'rest day' : 'without'}`}>
          <span>{x.phase === 'with' ? ['·', '··', '···'][x.amount] : ''}</span>
          {x.kept === true && x.past && <i aria-label="kept">✓</i>}
          {x.slip && <i aria-label="slipped">!</i>}
        </li>
      ))}
    </ol>
  )
}

function Result({ plan, status }) {
  const l = lower(plan.label)
  return (
    <>
      <p className="fe-test-big">{VERDICTS[status.verdict](l, status)}</p>
      <ul className="fe-rounds">
        {status.rounds.map((r) => (
          <li key={r.round}>
            <span>Round {r.round + 1}{!r.counts ? ' (didn’t count)' : ''}</span>
            <b style={{ '--pc': painColour(r.withPain) }}>{r.withPain ?? '–'}</b><small>with</small>
            <b style={{ '--pc': painColour(r.withoutPain) }}>{r.withoutPain ?? '–'}</b><small>without</small>
          </li>
        ))}
      </ul>
      <p className="muted fe-caveat">One test of your own, not a diagnosis. Worth showing your doctor or a dietitian.</p>
    </>
  )
}

/** What she's avoiding, each with a day to try it again; a word about her doctor once the list grows. */
function AvoidCard({ f, today, avoiding, onUndo }) {
  const [text, setText] = useState('')
  const add = () => { const item = splitItems(text)[0]; if (!item) return; f.savePrefs({ avoiding: avoid(avoiding, item, today) }); setText('') }
  const drop = (x) => { f.savePrefs({ avoiding: unavoid(avoiding, x.key) }); onUndo({ said: `${x.label} is off the list.`, back: () => f.savePrefs({ avoiding: avoiding }) }) }
  return (
    <Card tint={TINT} label="What you’re avoiding" glyph="pot" className="span-3">
      {!avoiding.length && <p className="muted">Nothing for now. Anything you decide to cut out goes here with a day to try it again, so nothing stays off your plate for good by accident.</p>}
      <ul className="fe-manage">
        {avoiding.map((x) => (
          <li key={x.key}>
            <span>{x.label}<small>{x.retry <= today ? 'Time to try it again' : `Since ${shortDay(x.since)}; try again ${shortDay(x.retry)}`}</small></span>
            <button type="button" aria-label={`Stop avoiding ${x.label}`} onClick={() => drop(x)}>✕</button>
          </li>
        ))}
      </ul>
      <div className="fe-own-row">
        <label><span className="sr">Something you’re avoiding</span><input value={text} placeholder="I’m avoiding…" maxLength={80} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} /></label>
        <button type="button" className="btn ghost" disabled={!text.trim()} onClick={add}>Add</button>
      </div>
      {avoiding.length >= NUDGE_AT && <p className="fe-nudge">That’s {avoiding.length} foods off your plate. Worth going over with your doctor or a dietitian, so nothing you need goes missing.</p>}
      <Link to="/feel/report" className="fe-link">For the doctor ›</Link>
    </Card>
  )
}

