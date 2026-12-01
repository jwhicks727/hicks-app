import { useEffect, useState } from 'react'
import { goBack } from '../../lib/router.js'
import { reducedMotion } from '../../lib/motion.js'
import { usePaintings } from '../../parts/PaintingsProvider.jsx'
import { Framed } from '../../parts/PaintingFrame.jsx'
import { seasonFor } from '../../lib/seasons.js'
import { dayAt } from '../../lib/feel.js'

// /feel/breathe: a minute to breathe, for a hard moment. One of Laurie's paintings, shown whole as
// she painted it, swells a little as you breathe in (four counts) and settles as you breathe out
// (six), six times. Under less motion it holds still and only the words change. Back, ✕ or Escape
// leaves; nothing is kept.
const IN = 4000, OUT = 6000, ROUNDS = 6

export default function Breathe() {
  const { list } = usePaintings()
  const [round, setRound] = useState(0), [phase, setPhase] = useState('in')
  const still = reducedMotion()
  // One of the season's paintings (a different one each day), else any of hers
  const day = Math.floor(Date.now() / 864e5), season = seasonFor(dayAt(Date.now())).key
  const pool = list.filter((x) => (x.seasons || []).includes(season)).length ? list.filter((x) => (x.seasons || []).includes(season)) : list
  const p = pool.length ? pool[day % pool.length] : null
  useEffect(() => {
    if (round >= ROUNDS) return undefined
    const t = setTimeout(() => {
      if (phase === 'in') setPhase('out')
      else { setPhase('in'); setRound((r) => r + 1) }
    }, phase === 'in' ? IN : OUT)
    return () => clearTimeout(t)
  }, [phase, round])
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape') goBack('/feel') }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const done = round >= ROUNDS
  return (
    <div className={'fe-breathe' + (still ? ' still' : '') + (done ? ' done' : '')} role="dialog" aria-label="A minute to breathe">
      <button type="button" className="icon-btn fe-breathe-x" onClick={() => goBack('/feel')} aria-label="Leave">✕</button>
      <div className={'fe-breathe-art ' + (done ? '' : phase)}>
        {p ? <Art p={p} /> : <span className="fe-breathe-orb" aria-hidden="true" />}
      </div>
      <p className="fe-breathe-word" aria-live="polite">{done ? 'Well done.' : phase === 'in' ? 'Breathe in…' : '…and slowly out'}</p>
      <p className="fe-breathe-sub">{done ? 'Stay as long as you like.' : `${ROUNDS - round} ${ROUNDS - round === 1 ? 'breath' : 'breaths'}`}</p>
      {p && <p className="fe-breathe-cap">{p.named && p.title ? `“${p.title}”, by Laurie` : 'One of Laurie’s paintings'}</p>}
    </div>
  )
}

/** Her painting whole, in its frame (shaped to its canvas): only framed, never altered. */
function Art({ p }) {
  return <Framed shape={p.shape} className="fe-breathe-frame"><img src={p.small || p.src} alt="" draggable="false" /></Framed>
}
