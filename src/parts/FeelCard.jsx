import { Card } from '../ui/Card.jsx'
import { Link } from '../shell/Link.jsx'
import { useFeelGlance } from '../lib/useFeel.js'

// Home's door to Food & Feel, only for someone who keeps it (their own feel_settings row: the database
// returns no one else's). It says only that a pattern is waiting to be read: never a food, a number or a
// word of theirs, so nothing of it shows over a shoulder.
export default function FeelCard({ session, me }) {
  const g = useFeelGlance(session, Boolean(session && me))
  if (!session || !me || !g.loaded || !g.keeps) return null
  return (
    <Card tint="#78772F" label="Food & Feel" glyph="pot" tag="Only you" className="span-2 fe-home">
      {g.unread > 0
        ? <p><b>The trigger finder noticed {g.unread === 1 ? 'something' : `${g.unread} things`}.</b> It’s waiting for you, with why.</p>
        : <p>What you ate and how you feel, a tap away.</p>}
      <div className="form-actions">
        <Link to={g.unread > 0 ? '/feel/patterns' : '/feel'} className="btn">{g.unread > 0 ? 'Read it' : 'Keep one'}</Link>
      </div>
    </Card>
  )
}
