import { useEffect, useMemo } from 'react'
import { Card } from '../../ui/Card.jsx'
import { Link } from '../../shell/Link.jsx'
import { Head, TINT } from './shared.jsx'
import { tally, painColour, keyOf } from '../../lib/feel.js'
import { NEED, ALERT, HABITS, WINDOWS } from '../../lib/triggers.js'
import { FAMILIES } from '../../lib/foodFamilies.js'
import { wantToTry } from './Tests.jsx'

// /feel/patterns: what the trigger finder (src/lib/triggers.js) has found in her own notes. A diary
// can only suggest, so a finding is "worth testing", never "this is it": each with every reason in
// words, how sure it is, and a way to put it to the test (src/lib/feelTests.js). What it's still
// watching, said as not sure; when pain is hardest; and how it decides. Worked out on the phone.

const lower = (s) => (s && !/^[A-Z]{2}/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
/** A finding's headline, in plain words. */
export function headline(x) {
  const name = x.pair ? `${x.pair[0]} or ${lower(x.pair[1])}` : x.label
  if (x.direction === 'helper') return `${name} keeps company with easier days`
  if (x.tier !== 'likely') return `Watching: ${lower(name)}`
  return `${name} may be setting off your pain`
}
/** What a test would test for this finding: a food, a family's most eaten food, or nothing (a habit, a pair). */
const testable = (x) => (x.direction !== 'trigger' || x.kind === 'habit' || x.pair ? null : x.kind === 'family' ? (x.members && x.members[0]) || null : x.label)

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
  const test = f.prefs.test && f.prefs.test.days ? f.prefs.test : null
  if (!found) return (<><Head title="Triggers and patterns" crumb={['/feel', 'Food & Feel']} /><Card tint={TINT} label="Looking" glyph="star" className="span-6"><p className="muted">Reading your notes…</p></Card></>)
  const triggers = found.findings.filter((x) => x.direction === 'trigger'), helpers = found.findings.filter((x) => x.direction === 'helper')
  const n = found.checked.pain + found.checked.returns
  return (
    <>
      <Head title="Triggers and patterns" crumb={['/feel', 'Food & Feel']} eyebrow={found.ready ? `${found.readings} pain readings over ${found.days} days, checked here on your phone` : null} />
      {!found.ready && <Starting found={found} />}
      {found.ready && found.days < ALERT.days && <Gathering found={found} />}
      {found.ready && found.days >= ALERT.days && !found.findings.length && (
        <Card tint={TINT} label="Nothing worth testing yet" glyph="star" className="span-6">
          <p>I compared {n.toLocaleString('en-US')} foods, food families, habits and delays against your pain, and nothing has stood clear of chance and then held up again in the days since. That’s a real answer too: none of what you eat often is plainly setting your pain off so far.</p>
          <p className="muted">I’ll keep looking every time you keep one, and tell you here and on Home as soon as something does.</p>
        </Card>
      )}
      {triggers.map((x) => <Finding key={x.id} x={x} test={test} />)}
      {helpers.map((x) => <Finding key={x.id} x={x} test={test} />)}
      {found.watching.length > 0 && (
        <Card tint="#8A8070" label="Watching, not sure yet" glyph="weather" className="span-6">
          <p className="muted">These lean one way but haven’t held up long enough to say. They may fade, or firm up with more days. A test can tell sooner.</p>
          {found.watching.map((x) => (
            <details key={x.id} className="fe-watch">
              <summary><b>{x.pair ? `${x.pair[0]} or ${lower(x.pair[1])}` : x.label}</b><span>{x.direction === 'helper' ? 'easier' : 'harder'}{x.pain ? `, ${WINDOWS.find((w) => w.key === x.pain.window).when}` : ''}</span></summary>
              <ul className="fe-why">{x.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
              {testable(x) && !test && <button type="button" className="btn ghost" onClick={() => wantToTry(testable(x))}>Put {lower(testable(x))} to the test</button>}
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
      <p>The trigger finder starts watching once there are two weeks of notes with pain readings in them, and says something is worth testing only after six weeks, so a pattern has room to show and then to show again.</p>
      <div className="fe-progress"><span>Days with a pain reading</span><b>{found.days} of {NEED.days}</b><i style={{ '--p': d }} /></div>
      <div className="fe-progress"><span>Pain readings</span><b>{found.readings} of {NEED.readings}</b><i style={{ '--p': r }} /></div>
      <p className="muted">What helps it most: a pain reading at the check-ins (even a 0), and everything eaten, so a day without something really is a day without it.</p>
    </Card>
  )
}

function Gathering({ found }) {
  return (
    <Card tint={TINT} label="Watching, not alerting yet" glyph="star" className="span-6">
      <p>It’s looking, and anything it notices shows below as “watching”. It says something is worth testing only after six weeks of notes, and only once it has held up again in the days after it was first noticed.</p>
      <div className="fe-progress"><span>Days with a pain reading</span><b>{found.days} of {ALERT.days}</b><i style={{ '--p': Math.min(1, found.days / ALERT.days) }} /></div>
    </Card>
  )
}

function Finding({ x, test }) {
  const t = testable(x)
  return (
    <Card tint={x.direction === 'helper' ? '#4F9D8F' : '#B4593A'} label={x.direction === 'helper' ? 'Seems to help' : 'Worth testing'} glyph="star" tag={x.sure} className="span-6 fe-finding">
      <h2>{headline(x)}</h2>
      <ul className="fe-why">{x.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
      {x.together && <p className="muted">To tell them apart: a day with one and not the other, then keep noting how you feel.</p>}
      {x.kind === 'habit' && x.direction === 'trigger' && <p className="muted">Not a food to test, but worth trying to change for a couple of weeks while you keep noting how you feel.</p>}
      {t && (test
        ? (test.key === keyOf(t) ? <p className="muted">It’s being put to the test now.</p> : <p className="muted">One test at a time: when the {lower(test.label)} test is done, this one can go next.</p>)
        : <div className="form-actions"><button type="button" className="btn" onClick={() => wantToTry(t)}>Put {lower(t)} to the test</button><span className="muted fe-test-how">A few rounds with and without it, in a random order.</span></div>)}
      <p className="muted fe-caveat">A pattern in your own notes, not a diagnosis. A test tells more; your doctor or a dietitian should hear about it before you change what you eat.</p>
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
        <p>Every pain reading is set against your usual: what your pain was in the week either side, and how that time of day usually runs. A flare week, or evenings that are always harder, aren’t blamed on a food. A reading in the few hours after you took something for the pain is left out, since medicine hides what food did.</p>
        <p>Then everything you’ve had on three days or more is checked at three delays (within a few hours, the next day, two days later): each food, the families foods share ({Object.values(FAMILIES).slice(0, 4).map((x) => lower(x.label)).join(', ')} and more), what was in a dish from the cookbook, and habits ({Object.values(HABITS).map((h) => lower(h.label)).join(', ')}).</p>
        <p>To judge whether a difference is real, it slides your food calendar along your pain calendar a day at a time and asks how often a slid calendar looks as striking. Sliding keeps your flares and your leftovers whole, so a few days of leftovers that happen to land on a flare don’t fool it. Several days of leftovers count as one occasion, and the bar is raised for how many things are compared{n ? ` (${n.toLocaleString('en-US')} right now)` : ''}.</p>
        <p>When something first stands out, it is only noticed. It becomes worth testing after six weeks of notes, and only if it held up again on its own in the three weeks and three occasions since: a fluke rarely repeats itself in new days. It must also hold in both halves of your notes and when everything you eat is weighed at once, and be told apart from foods you eat with it.</p>
        <p>Even then, a diary can only suggest. Studies find many suspected triggers don’t hold up in a proper test, which is why each one comes with a way to put it to the test.</p>
        <p>It reads only the foods, amounts, times, pain, words, places and quick notes you keep, never your notes, and it never leaves your phone.</p>
      </details>
      <Link to="/feel/tests" className="fe-link">Put something to the test ›</Link>
    </Card>
  )
}
