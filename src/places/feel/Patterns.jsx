import { useEffect, useMemo } from 'react'
import { Card } from '../../ui/Card.jsx'
import { Link } from '../../shell/Link.jsx'
import { Head, TINT } from './shared.jsx'
import { tally, shortDay, clockAt, painColour } from '../../lib/feel.js'
import { NEED, VERDICTS, TEST_DAYS, HABITS, WINDOWS } from '../../lib/triggers.js'

// /feel/patterns: what the trigger finder (src/lib/triggers.js) has found in her own notes, each
// with every reason in words, how sure it is, and a way to put it to the test; what it is still
// watching, said as not sure; when pain is hardest; and how it decides. Worked out on the phone.

const lower = (s) => (s && !/^[A-Z]{2}/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
/** A finding's headline, in plain words. */
export function headline(x) {
  const name = x.pair ? `${x.pair[0]} or ${lower(x.pair[1])}` : x.label
  if (x.direction === 'helper') return `${name} keeps company with easier days`
  if (x.tier !== 'likely') return `Watching: ${lower(name)}`
  return x.sure === 'Strong' && !x.pair ? `${name} looks like a trigger` : `${name} may be setting off your pain`
}

export default function Patterns({ f, today, found }) {
  // Opening this page reads them: Home's door and the alert stop saying they're new
  useEffect(() => {
    if (!found || !found.ready || !found.findings.length) return
    const seen = new Set(f.prefs.seen || [])
    const fresh = found.findings.filter((x) => !seen.has(x.id)).map((x) => x.id)
    if (fresh.length) f.savePrefs({ seen: [...(f.prefs.seen || []), ...fresh].slice(-200), unread: 0 })
  }, [found]) // eslint-disable-line react-hooks/exhaustive-deps
  const words = useMemo(() => top(f.entries, 'words'), [f.entries])
  const places = useMemo(() => top(f.entries, 'body'), [f.entries])
  const test = f.prefs.test || null
  if (!found) return (<><Head title="Triggers and patterns" crumb={['/feel', 'Food & Feel']} /><Card tint={TINT} label="Looking" glyph="star" className="span-6"><p className="muted">Reading your notes…</p></Card></>)
  const triggers = found.findings.filter((x) => x.direction === 'trigger'), helpers = found.findings.filter((x) => x.direction === 'helper')
  const n = found.checked.pain + found.checked.returns + found.checked.kinds
  return (
    <>
      <Head title="Triggers and patterns" crumb={['/feel', 'Food & Feel']} eyebrow={found.ready ? `${found.readings} pain readings over ${found.days} days, checked here on your phone` : null} />
      {!found.ready && <Starting found={found} />}
      {found.ready && !found.findings.length && (
        <Card tint={TINT} label="Nothing sure yet" glyph="star" className="span-6">
          <p>I compared {n.toLocaleString('en-US')} foods, habits and delays against your pain, and nothing stands clear of chance yet. That’s a real answer too: none of what you eat often is plainly setting your pain off so far.</p>
          <p className="muted">I’ll keep looking every time you keep one, and tell you here and on Home as soon as something does.</p>
        </Card>
      )}
      {triggers.map((x) => <Finding key={x.id} x={x} f={f} today={today} test={test} />)}
      {helpers.map((x) => <Finding key={x.id} x={x} f={f} today={today} test={test} />)}
      {found.watching.length > 0 && (
        <Card tint="#8A8070" label="Watching, not sure yet" glyph="weather" className="span-6">
          <p className="muted">These lean one way but haven’t cleared the bar. They might fade, or firm up with more days.</p>
          {found.watching.map((x) => (
            <details key={x.id} className="fe-watch">
              <summary><b>{x.pair ? `${x.pair[0]} or ${lower(x.pair[1])}` : x.label}</b><span>{x.direction === 'helper' ? 'easier' : 'harder'}{x.pain ? `, ${WINDOWS.find((w) => w.key === x.pain.window).when}` : ''}</span></summary>
              <ul className="fe-why">{x.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
            </details>
          ))}
        </Card>
      )}
      {found.readings >= 3 && <Timing found={found} />}
      {(words.length > 0 || places.length > 0) && (
        <Card tint={TINT} label="In your words" glyph="star" className="span-3">
          {words.length > 0 && <><h3 className="fe-h">What it feels like</h3><Bars list={words} /></>}
          {places.length > 0 && <><h3 className="fe-h">Where</h3><Bars list={places} /></>}
        </Card>
      )}
      <HowItWorks n={n} />
    </>
  )
}

function Starting({ found }) {
  const d = Math.min(1, found.days / NEED.days), r = Math.min(1, found.readings / NEED.readings)
  return (
    <Card tint={TINT} label="Getting to know you" glyph="star" className="span-6">
      <p>The trigger finder starts once there are two weeks of notes with pain readings in them, so a pattern has room to show. Until then it only gathers.</p>
      <div className="fe-progress"><span>Days with a pain reading</span><b>{found.days} of {NEED.days}</b><i style={{ '--p': d }} /></div>
      <div className="fe-progress"><span>Pain readings</span><b>{found.readings} of {NEED.readings}</b><i style={{ '--p': r }} /></div>
      <p className="muted">What helps it most: a pain reading a few times a day (even a 0), and everything eaten, so a day without something really is a day without it.</p>
    </Card>
  )
}

function Finding({ x, f, today, test }) {
  const testable = x.direction === 'trigger' && x.kind === 'food' && !x.pair
  return (
    <Card tint={x.direction === 'helper' ? '#4F9D8F' : '#B4593A'} label={x.direction === 'helper' ? 'Seems to help' : 'Likely trigger'} glyph="star" tag={x.sure} className="span-6 fe-finding">
      <h2>{headline(x)}</h2>
      <ul className="fe-why">{x.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
      {x.together && <p className="muted">To tell them apart: a day with one and not the other, then keep noting how you feel.</p>}
      {testable && (
        test
          ? (test.key === x.key ? <p className="muted">It’s being put to the test now (on Food &amp; Feel’s front page).</p> : <p className="muted">One test at a time: when the {lower(test.label)} test is done, this one can go next.</p>)
          : <div className="form-actions"><button type="button" className="btn" onClick={() => f.savePrefs({ test: { key: x.key, label: x.label, start: today, days: TEST_DAYS } })}>Put it to the test</button><span className="muted fe-test-how">A week without {lower(x.label)}, then have it once, and see.</span></div>
      )}
      <p className="muted fe-caveat">A pattern in your own notes, not a diagnosis. Worth showing your doctor before changing what you eat.</p>
    </Card>
  )
}

/** A test under way: a week without, then once more, then what it showed. */
export function TestCard({ f, test, today, className = '' }) {
  const t = f.prefs.test
  const name = lower(t.label)
  const avg = (a) => (a && a.avg != null ? `${a.avg} on average` : 'no readings yet')
  const finish = () => f.savePrefs({ test: null, tests: [...(f.prefs.tests || []), { ...t, ended: today, verdict: test.verdict || null }].slice(-20) })
  return (
    <Card tint="#B4593A" label={`Putting ${name} to the test`} glyph="calendar" className={className + ' fe-test'}>
      {test.phase === 'without' && (
        <>
          <p className="fe-test-big"><b>Day {test.day} of {test.of}</b> without {name}.</p>
          {test.slips.length > 0 && <p>You had some on {test.slips.map(shortDay).join(' and ')}. That’s alright. <button type="button" className="fe-link" onClick={() => f.savePrefs({ test: { ...t, start: today } })}>Start the week again from today</button></p>}
          <p className="muted">Your pain this week: {avg(test.without)}. The two weeks before: {avg(test.before)}.</p>
        </>
      )}
      {test.phase === 'try' && (
        <>
          <p className="fe-test-big">The week without {name} is done.</p>
          <p>Now have some once, the way you usually would, and keep noting how you feel for two days. Your pain that week: {avg(test.without)} (the two weeks before: {avg(test.before)}).</p>
        </>
      )}
      {test.phase === 'watch' && <p>You had {name} at {clockAt(test.tried)}. Keep noting how you feel for two days; the answer comes then.</p>}
      {test.phase === 'done' && (
        <>
          <p className="fe-test-big">{VERDICTS[test.verdict]}</p>
          <ul className="fe-test-nums">
            <li><span>The two weeks before</span><b style={{ '--pc': painColour(test.before.avg) }}>{test.before.avg ?? '–'}</b></li>
            <li><span>The week without</span><b style={{ '--pc': painColour(test.without.avg) }}>{test.without.avg ?? '–'}</b></li>
            <li><span>Two days after having it</span><b style={{ '--pc': painColour(test.after.avg) }}>{test.after.avg ?? '–'}</b></li>
          </ul>
        </>
      )}
      <div className="form-actions">
        {test.phase === 'done' ? <button type="button" className="btn" onClick={finish}>Done</button> : <button type="button" className="fe-link" onClick={finish}>Stop the test</button>}
      </div>
    </Card>
  )
}

function Timing({ found }) {
  const parts = found.timing.filter((p) => p.avg != null)
  if (parts.length < 2) return null
  const sorted = [...parts].sort((a, b) => b.avg - a.avg), hardest = sorted[0], easiest = sorted[sorted.length - 1]
  const differs = hardest.avg - easiest.avg >= 0.8
  return (
    <Card tint={TINT} label="When it’s hardest" glyph="sunmoon" className="span-3">
      <ul className="fe-parts">
        {found.timing.map((p) => (
          <li key={p.part}><span>{p.part[0].toUpperCase() + p.part.slice(1)}</span><i style={{ '--w': p.avg == null ? '0%' : `${8 + p.avg * 9.2}%`, '--pc': painColour(p.avg) }} /><b>{p.avg ?? '–'}</b></li>
        ))}
      </ul>
      <p className="muted">{differs ? `${hardest.part === 'night' ? 'Nights' : `${hardest.part[0].toUpperCase() + hardest.part.slice(1)}s`} run highest, averaging ${hardest.avg}. The trigger finder allows for this, so a food eaten before a hard time of day isn’t blamed for it.` : 'Your pain runs about the same through the day. The trigger finder would allow for it if one time of day ran harder.'}</p>
    </Card>
  )
}

function Bars({ list }) {
  const max = list[0].n
  return <ul className="fe-bars">{list.map((x) => <li key={x.label}><span>{x.label}</span><i style={{ '--w': `${(x.n / max) * 100}%` }} /><b>{x.n}</b></li>)}</ul>
}
const top = (entries, field) => [...tally(entries, field, Date.now(), 400).values()].map((x) => ({ label: x.label, n: x.n })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, 8)

function HowItWorks({ n }) {
  return (
    <Card tint="#8A8070" label="How it decides" glyph="weather" className="span-3">
      <details className="fe-how">
        <summary>How the trigger finder works</summary>
        <p>Every pain reading is set against your usual: what your pain was in the ten days either side, and how that time of day usually runs. A flare week, or evenings that are always harder, aren’t blamed on a food.</p>
        <p>Then every food you’ve had on three days or more, and three habits worked out from the times you write ({Object.values(HABITS).map((h) => `${lower(h.label)}, ${h.note}`).join('; ')}), is checked at three delays: within a few hours, the next day, and two days later. A day counts once, however many readings it has.</p>
        <p>Each is compared with everything else by shuffling: if the days with it were really no different, how often would shuffled days look this different? The bar is raised for how many things are compared{n ? ` (${n.toLocaleString('en-US')} right now)` : ''}, so checking many foods never conjures a trigger out of luck.</p>
        <p>To be called likely, it must also hold in both halves of your notes (not one bad week), still stand out when every food is weighed at once, and be told apart from foods you eat with it. Coming back to a food after a week or more without it is counted too, against how often pain rises after coming back to any other food.</p>
        <p>It reads only the foods, times, pain, words and places you keep, never your notes, and it never leaves your phone.</p>
      </details>
    </Card>
  )
}

