import { useState } from 'react'
import { Card } from '../ui/Card.jsx'
import { Link } from '../shell/Link.jsx'
import { useFeelGlance, keepPainNow } from '../lib/useFeel.js'
import { checkInDue, painColour, inkOn, PAIN_WORDS, dayAt } from '../lib/feel.js'
import { planStatus, stepWords } from '../lib/feelTests.js'

// Home's door to Food & Feel, only for someone who keeps it (their own feel_settings row: the database
// returns no one else's). It says only that a pattern is waiting, what a test asks of today, and offers
// the check-in's one tap: never a food she ate, a pain number or a word of hers from before.
export default function FeelCard({ session, me }) {
  const g = useFeelGlance(session, Boolean(session && me))
  const [said, setSaid] = useState(null)
  if (!session || !me || !g.loaded || !g.keeps) return null
  const due = !said && checkInDue(g.lastPain ? [{ at: g.lastPain, pain: 0 }] : [])
  const plan = g.test && g.test.days ? g.test : null
  const status = plan ? planStatus(plan, [], dayAt(Date.now())) : null
  const step = status && status.phase === 'running' ? stepWords(status.step, plan.label) : null
  return (
    <Card tint="#78772F" label="Food & Feel" glyph="pot" tag="Only you" className="span-2 fe-home">
      {g.unread > 0 && <p><b>The trigger finder noticed {g.unread === 1 ? 'something' : `${g.unread} things`} worth testing.</b> It’s waiting for you, with why.</p>}
      {step && <p><b>Today’s test:</b> {step}</p>}
      {due && (
        <div className="fe-home-check">
          <p>How’s the pain right now?</p>
          <div className="fe-scale" role="group" aria-label="Pain right now, 0 to 10">
            {Array.from({ length: 11 }, (_, n) => <button key={n} type="button" style={{ '--pc': painColour(n), '--pi': inkOn(n) }} aria-label={`${n}: ${PAIN_WORDS[n]}`} onClick={async () => { const r = await keepPainNow(n); setSaid(r.error || 'Kept. Thank you.'); if (!r.error) g.reload() }}>{n}</button>)}
          </div>
        </div>
      )}
      {said && <p className="muted" role="status">{said}</p>}
      {!g.unread && !step && !due && !said && <p>What you ate and how you feel, a tap away.</p>}
      <div className="form-actions">
        <Link to={g.unread > 0 ? '/feel/patterns' : step ? '/feel/tests' : '/feel'} className="btn">{g.unread > 0 ? 'Read it' : step ? 'Open the test' : 'Keep one'}</Link>
      </div>
    </Card>
  )
}
