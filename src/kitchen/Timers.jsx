import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTimers, startTimer, stopTimer, stopTimers, putBack, addTime, useAlarm, useAwake, dropOffer } from '../lib/kitchen/timers.js'
import { stepTimers, timerKey, timerTime, clock, chainOf } from '../lib/kitchen/stepTimers.js'
import { usePath } from '../lib/router.js'
import { Link } from '../shell/Link.jsx'
import { Toast } from '../ui/Toast.jsx'
import { usePrefs } from '../lib/prefs.js'
import { timerRoute, shortcutUrl, noteSent, doneAt, phoneOffers, markHandled, forgetSent } from '../lib/kitchen/phoneTimer.js'
import { useSent, PhoneTimerSheet } from './PhoneTimer.jsx'
import './timers.css'


/**
 * The kitchen's timers, wherever in the app the cook is (it sits in the
 * shell): the ones counting down docked above the tab bar, big; an ended one
 * takes the whole screen and rings until someone stops it or adds time. What
 * comes next in a chain is offered in the dock: once the app's timer is
 * stopped, or once a phone timer's time is up.
 */
export default function Timers() {
  const { running, ringing, quiet, offers: kept } = useTimers()
  const sent = useSent()
  const [prefs] = usePrefs()
  const [undo, setUndo] = useState(null)
  const done = [...ringing, ...quiet]
  const offers = [...kept, ...phoneOffers(sent, Date.now())]
  const onPhone = sent.filter((x) => x.ends > Date.now())
  useAwake(running.length > 0 || ringing.length > 0)
  useAlarm(ringing.length > 0, ringing.length ? `${ringing[0].label}: time’s up` : '')
  return (
    <>
      {(running.length > 0 || offers.length > 0 || onPhone.length > 0) && <Dock running={running} offers={offers} onPhone={onPhone} phone={timerRoute(prefs) === 'phone'} onStop={(t) => { stopTimer(t.id); setUndo(t) }} />}
      {done.length > 0 && <Alarm done={done} ringing={ringing.length > 0} />}
      {undo && <Toast action="Undo" onAction={() => { putBack(undo); setUndo(null) }} onClose={() => setUndo(null)}>Stopped “{undo.label}”.</Toast>}
    </>
  )
}

/** Start what a chain offers next, on the phone or here; or turn it down. */
function startNext(o, phone) {
  const spec = { ...o.next, title: o.title, recipe: o.recipe }
  if (phone) noteSent(spec)
  else startTimer(spec)
  if (o.fromKey) markHandled(o.fromKey)
  else dropOffer(o.id)
}
const notNow = (o) => (o.fromKey ? markHandled(o.fromKey) : dropOffer(o.id))

function Dock({ running, offers, onPhone, phone, onStop }) {
  const path = usePath()
  const ref = useRef(null)
  // The names are here too, with the time left to match against the Clock's countdowns,
  // for a phone whose Start Timer has no Label to give them to.
  const [now, setNow] = useState(() => Date.now())
  const phoneCount = onPhone.length
  useEffect(() => {
    if (!phoneCount) return undefined
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [phoneCount])
  // the page keeps room for the dock under its last card, however many rows it takes
  useEffect(() => {
    const el = ref.current, root = document.documentElement
    if (!el) return undefined
    const size = () => root.style.setProperty('--kt-dock', `${Math.ceil(el.getBoundingClientRect().height)}px`)
    size()
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(size) : null
    if (ro) ro.observe(el)
    root.classList.add('kt-docked')
    return () => { if (ro) ro.disconnect(); root.classList.remove('kt-docked'); root.style.removeProperty('--kt-dock') }
  }, [])
  return createPortal(
    <section className="kt-dock" ref={ref} aria-label="Kitchen timers">
      {offers.map((o) => (
        <div key={o.id} className="kt-next" role="status">
          <span className="kt-next-k">Next</span>
          <span className="kt-what"><span className="kt-label">{o.next.label}</span>{o.title && <span className="kt-dish">{o.title}</span>}</span>
          <b className="kt-next-t">{timerTime(o.next)}</b>
          <span className="kt-next-acts">
            {phone
              ? <a className="btn" href={shortcutUrl(o.next.minutes, o.next.label)} onClick={() => startNext(o, true)}>Start on the phone</a>
              : <button type="button" className="btn" onClick={() => startNext(o, false)}>Start it</button>}
            <button type="button" className="btn ghost" onClick={() => notNow(o)}>Not now</button>
          </span>
        </div>
      ))}
      {onPhone.length > 0 && (
        <div className="kt-phone" aria-label="Timers on your phone">
          <span className="kt-phone-k">On your phone</span>
          {onPhone.map((x) => {
            const left = Math.max(0, Math.ceil((x.ends - now) / 1000))
            return (
              <span key={x.key} className="kt-pill">
                <b>{x.label}</b><span role="timer" aria-label={`${x.label}: ${clock(left)} left, done about ${doneAt(x.ends)}`}>{clock(left)}</span>
                <button type="button" className="kt-pill-x" onClick={() => forgetSent(x.key)} aria-label={`Forget ${x.label} (stopped on the phone)`}>
                  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
                </button>
              </span>
            )
          })}
        </div>
      )}
      {running.map((t) => {
        const total = Math.max(1, (t.ends - (t.started || t.ends - t.minutes * 60000)) / 1000)
        const soon = t.left <= 60
        const there = t.recipe && path.startsWith(`/kitchen/recipe/${t.recipe}`)
        const what = <><span className="kt-label">{t.label}</span>{t.title && <span className="kt-dish">{t.title}</span>}</>
        return (
          <div key={t.id} className={'kt-timer' + (soon ? ' soon' : '')}>
            {t.recipe && !there ? <Link className="kt-what" to={`/kitchen/recipe/${t.recipe}`} aria-label={`${t.label}: open ${t.title || 'the recipe'}`}>{what}</Link> : <span className="kt-what">{what}</span>}
            <b className="kt-left" role="timer" aria-label={`${t.label}: ${clock(t.left)} left`}>{clock(t.left)}</b>
            <button type="button" className="kt-add" onClick={() => addTime(t.id, 1)} aria-label={`One more minute on ${t.label}`}>+1</button>
            <button type="button" className="kt-x" onClick={() => onStop(t)} aria-label={`Stop the ${t.label} timer`}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
            </button>
            <span className="kt-bar" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, t.left / total)})` }} /></span>
          </div>
        )
      })}
    </section>,
    document.body,
  )
}

/** Time's up: the whole screen, ringing, until each is stopped or given more time. */
function Alarm({ done, ringing }) {
  const stop = useRef(null)
  useEffect(() => { stop.current?.focus() }, [done.length])
  useEffect(() => {
    // Escape stops them, before anything underneath (a sheet) hears it
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); stopTimers(done.map((t) => t.id)) } }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [done])
  const one = done.length === 1
  return createPortal(
    <div className={'kt-alarm' + (ringing ? ' ringing' : '')} role="alertdialog" aria-modal="true" aria-labelledby="kt-alarm-h">
      <span className="kt-rings" aria-hidden="true"><i /><i /><i /></span>
      <div className="kt-alarm-in">
        <p className="kt-alarm-k" id="kt-alarm-h">{one ? 'Time’s up' : `${done.length} timers are up`}</p>
        {done.map((t, k) => {
          const rest = t.upTo && t.upTo > t.minutes ? Math.round(t.upTo - t.minutes) : 0
          return (
            <section key={t.id} className={'kt-up' + (one ? ' one' : '')}>
              <h2>{t.label}</h2>
              {t.title && <p className="kt-dish">{t.title}</p>}
              <p className="kt-over">{t.over < 5 ? 'Just now' : `Ended ${clock(t.over)} ago`}</p>
              {rest > 0 && <p className="kt-hint">The recipe says {timerTime(t)}: check it now.</p>}
              {t.then && <p className="kt-hint">Next: {t.then.label}, {timerTime(t.then)}. Stop this one and it’s offered.</p>}
              <div className="kt-acts">
                <button type="button" className="kt-stop" ref={k === 0 ? stop : undefined} onClick={() => stopTimer(t.id)}>Stop</button>
                {rest > 1 && <button type="button" onClick={() => addTime(t.id, rest)}>+{rest} min</button>}
                <button type="button" onClick={() => addTime(t.id, 1)}>+1 min</button>
                {!rest && <button type="button" onClick={() => addTime(t.id, 5)}>+5 min</button>}
              </div>
            </section>
          )
        })}
      </div>
    </div>,
    document.body,
  )
}

/** A timer button, with "then" kept beside it when it follows the one before. */
function Pair({ then, children }) {
  return then ? <span className="kt-pair"><span className="kt-then" aria-hidden="true">then</span>{children}</span> : children
}

/**
 * A step's own timers, one for each wait its words name (stepTimers). On an
 * iPhone with the shortcut, a tap hands the timer to the phone's Clock
 * (phoneTimer.js) and the step says when it'll be done; until the shortcut is
 * made, a tap shows how. Anywhere else the app keeps its own timer, and the
 * button counts it down.
 */
export function StepTimers({ step, recipe, title, big = false }) {
  const timers = stepTimers(step)
  const { running, ringing, quiet } = useTimers()
  const [prefs] = usePrefs()
  const sent = useSent()
  const [asking, setAsking] = useState(null)
  if (!timers.length) return null
  const route = timerRoute(prefs)
  const clockIcon = <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M12 9v4l2.5 2M10 2.5h4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
  const keyOf = (i) => timerKey(recipe, step.n, i)
  const spec = (t, key) => ({ key, label: t.label, title, recipe, minutes: t.minutes, upTo: t.upTo, then: t.then != null ? chainOf(timers, t.then, keyOf) : null })
  const inApp = (t, key) => startTimer(spec(t, key))
  return (
    <div className={'kt-step' + (big ? ' big' : '')}>
      {timers.map((t, j) => {
        const key = keyOf(t.i)
        const length = timerTime(t)
        const then = j > 0 && timers[j - 1].then === j
        const live = running.find((x) => x.key === key)
        const up = !live && [...ringing, ...quiet].find((x) => x.key === key)
        if (live) {
          return (
            <Pair key={key} then={then}>
              <button type="button" className="kt-start on" aria-disabled="true" aria-label={`${t.label}: ${clock(live.left)} left`}>
                <span className="kt-dot" aria-hidden="true" /><span>{t.label}</span><b>{clock(live.left)}</b>
              </button>
            </Pair>
          )
        }
        if (route === 'phone') {
          const note = sent.find((x) => x.key === key)
          return (
            <Pair key={key} then={then}>
              <a className={'kt-start' + (note ? ' sent' : '')} href={shortcutUrl(t.minutes, t.label)} onClick={() => noteSent(spec(t, key))}
                aria-label={note ? `${t.label} is on your phone’s timer, done about ${doneAt(note.ends)}. Tap to start it again.` : `Start a ${length} timer on your phone: ${t.label}`}>
                {clockIcon}<span>{t.label}</span>
                <b>{note ? `done ${doneAt(note.ends)}` : length}</b>
              </a>
            </Pair>
          )
        }
        return (
          <Pair key={key} then={then}>
            <button type="button" className={'kt-start' + (up ? ' up' : '')}
              onClick={() => (route === 'setup' ? setAsking({ t, key, length }) : inApp(t, key))}
              aria-label={`Start a ${length} timer: ${t.label}`}>
              {clockIcon}<span>{t.label}</span><b>{length}</b>
            </button>
          </Pair>
        )
      })}
      {asking && (
        <PhoneTimerSheet timer={asking.t} length={asking.length} onClose={() => setAsking(null)}
          onSend={() => noteSent(spec(asking.t, asking.key))}
          onApp={() => inApp(asking.t, asking.key)} />
      )}
    </div>
  )
}
