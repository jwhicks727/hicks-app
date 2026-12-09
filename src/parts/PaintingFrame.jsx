import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '../shell/Link.jsx'
import { cropFor, boxIn, flightPoints, birdAt, leadTo, followAt } from '../lib/paintings.js'
import { reducedMotion } from '../lib/motion.js'
import { todayAt } from '../lib/cal/dates.js'
import { HOME_TOWN } from '../lib/sky.js'
import { cleanShape, clipPathOf } from '../lib/shapes.js'
import { getPlayable, subscribe, touchOf } from '../lib/playable.js'
import './paintings.css'

/**
 * A painting's wooden frame, following its canvas's shape: a plain frame for a rectangle; for a round, many-sided or
 * pointed canvas, the frame takes that shape (a clip of the wood and of her painting inside it, with a shadow of the same
 * shape behind). Her painting itself is never altered: the shape only hides the wall in the corners of its photo.
 */
export function Framed({ shape, className = '', style, children }) {
  const c = cleanShape(shape)
  if (!c) return <span className={'gallery-frame ' + className} style={style}>{children}</span>
  return (
    <span className={'gallery-shaped ' + className} style={{ ...style, '--clip': clipPathOf(c) }} data-shape={c.kind}>
      <span className="gallery-frame">{children}</span>
    </span>
  )
}

// One of Laurie's paintings, cropped to `focus` and filling its frame. If the
// painting has a flyer (its crow), the bird can leave the painting, fly round
// the screen, loop, and come home to its place, small and far off at first
// and growing as it nears. With `auto` it does that once a day, a moment after
// the page opens, wherever the painting is: if it is further down, the page
// glides down with the bird and arrives as it lands (unless the person scrolls
// or touches first). The small bird button sends it
// again, and so does a "hicks:fly" event naming its painting (the Home
// card's Play again, which also drops the season's leaves). At rest the painting is always her painting, whole and unaltered:
// while the bird is away, a patch of her own sky covers its place; when it
// lands, the patch fades and the cut-out lifts away, leaving the painting.

const FLIGHT_MS = 9000 // slower than it was (5600, then 7000)
const KEY = 'teamhicks.flights'
const playedToday = (slug, day) => { try { return (JSON.parse(localStorage.getItem(KEY)) || {})[slug] === day } catch { return false } }
const markPlayed = (slug, day) => { try { const m = JSON.parse(localStorage.getItem(KEY)) || {}; m[slug] = day; localStorage.setItem(KEY, JSON.stringify(m)) } catch { /* fine */ } }

export default function PaintingFrame({ painting: p, focus, auto = false, linkTo, label, className = '', style, touch = false }) {
  const frame = useRef(null)
  const [size, setSize] = useState(null)
  useLayoutEffect(() => {
    const el = frame.current
    const read = () => setSize((s) => (s && s.W === el.clientWidth && s.H === el.clientHeight ? s : { W: el.clientWidth, H: el.clientHeight }))
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const flyer = p.flyer
  const day = todayAt(HOME_TOWN.tz, new Date())
  // waiting: today's flight hasn't happened yet (the bird is away, its sky patch on)
  const [waiting, setWaiting] = useState(() => Boolean(auto && flyer && !reducedMotion() && !playedToday(p.slug, day)))
  const [flying, setFlying] = useState(false)
  const [home, setHome] = useState(false) // landed: the patch fading out under the bird
  const [blink, setBlink] = useState(false) // under less motion: the bird fades away and back
  const away = waiting || (flying && !home) || blink

  // Fly a moment after the page opens, once the bird's picture is ready: from the top, leading down to the painting
  const [lead, setLead] = useState(false)
  useEffect(() => {
    if (!waiting || !flyer) return undefined
    let live = true
    const img = new Image()
    img.src = flyer.sprite
    const ready = new Promise((ok) => { img.onload = ok; img.onerror = ok; setTimeout(ok, 2500) })
    const timer = setTimeout(async () => { await ready; if (live) { setLead(true); setWaiting(false); setFlying(true) } }, 1200)
    return () => { live = false; clearTimeout(timer) }
  }, [waiting]) // eslint-disable-line react-hooks/exhaustive-deps -- reads the bird's picture once

  const crop = size ? cropFor(p, size.W, size.H, focus) : null
  const target = () => {
    const r = frame.current.getBoundingClientRect(), c = cropFor(p, frame.current.clientWidth, frame.current.clientHeight, focus), b = boxIn(c, flyer.at)
    return { left: r.left + b.left, top: r.top + b.top, width: b.width, height: b.height }
  }
  const fly = () => {
    if (flying || waiting || blink) return
    if (reducedMotion()) { setBlink(true); setTimeout(() => setBlink(false), 1200); return }
    setLead(false); setHome(false); setFlying(true)
  }
  const flyRef = useRef(fly)
  flyRef.current = fly
  // Again, on request from outside the frame
  useEffect(() => {
    if (!flyer) return undefined
    const on = (e) => { if (!e.detail || e.detail.slug === p.slug) flyRef.current() }
    window.addEventListener('hicks:fly', on)
    return () => window.removeEventListener('hicks:fly', on)
  }, [flyer, p.slug])
  const landed = () => {
    markPlayed(p.slug, day)
    setHome(true)
    setTimeout(() => { setFlying(false); setHome(false) }, 320)
  }

  return (
    <div className={'pf ' + className} ref={frame} style={style} data-art-slug={p.slug}>
      {crop && <img className="pf-img" src={p.src} alt={label || `${p.title}, a painting by Laurie`} draggable="false" style={{ width: crop.width, height: crop.height, left: crop.left, top: crop.top, clipPath: clipPathOf(p.shape) || undefined }} />}
      {crop && flyer && <img className={'pf-sky' + (away ? ' on' : '')} src={flyer.sky} alt="" draggable="false" style={boxIn(crop, flyer.skyAt)} />}
      {linkTo && <Link className="pf-link" to={linkTo} aria-label={`${p.title}: open Laurie’s Gallery`} />}
      {touch && <Touch slug={p.slug} title={p.title} />}
      {flyer && (
        <button type="button" className="pf-fly" onClick={fly} aria-label={`Let ${flyer.name} fly`} disabled={flying || blink}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 14c3-1 5-3 6.5-6 1 2.5 2.2 3.8 4 4.2L19 8l-1.2 4.6L21 14l-4 .6c-1.6 2.6-4.5 3.9-8 3.4l-2.5 2 .6-3C5 16.4 3.7 15.4 3 14z" fill="currentColor" /></svg>
        </button>
      )}
      {flying && <Flight flyer={flyer} target={target} onLanded={landed} lead={lead} />}
    </div>
  )
}

/**
 * Once a winter show has played, its painting on Home is there to play with (decisions log, 2026-12-09): a tap, a swipe
 * across it or a key goes to the show as a "hicks:touch" event (src/lib/playable.js), in place of opening the gallery (the
 * card's own link still does). It only appears while the show says so, never under less motion (no show plays then), and
 * a vertical drag still scrolls the page. A line says what a tap does when the show has just finished.
 */
function Touch({ slug, title }) {
  const playable = useSyncExternalStore(subscribe, getPlayable, () => null)
  const btn = useRef(null), drag = useRef(null), swiped = useRef(0)
  const [hint, setHint] = useState(false)
  const mine = playable && playable.slug === slug
  useEffect(() => {
    if (!mine || !playable.hint) return undefined
    setHint(true)
    const t = setTimeout(() => setHint(false), 5200)
    return () => clearTimeout(t)
  }, [mine, playable])
  if (!mine) return null
  const send = (d) => window.dispatchEvent(new CustomEvent('hicks:touch', { detail: d }))
  const box = () => btn.current.getBoundingClientRect()
  const onClick = (e) => {
    if (Date.now() - swiped.current < 450) return // the end of a swipe, not a tap
    setHint(false)
    const b = box(), key = e.detail === 0
    send(touchOf(slug, 'tap', b, key ? b.left + b.width / 2 : e.clientX, key ? b.top + b.height / 2 : e.clientY))
  }
  const onDown = (e) => { drag.current = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: e.timeStamp, on: false } }
  const onMove = (e) => {
    const d = drag.current
    if (!d || (e.pointerType === 'mouse' && !e.buttons)) return
    if (!d.on && Math.abs(e.clientX - d.x) > 14 && Math.abs(e.clientX - d.x) > Math.abs(e.clientY - d.y)) d.on = 'first'
    if (!d.on) return
    const dt = Math.max(1, e.timeStamp - d.lt), dx = e.clientX - d.lx, dy = e.clientY - d.ly
    send(touchOf(slug, 'swipe', box(), e.clientX, e.clientY, { dx, dy, speed: (Math.hypot(dx, dy) / dt) * 1000, first: d.on === 'first' }))
    d.on = true; d.lx = e.clientX; d.ly = e.clientY; d.lt = e.timeStamp
    setHint(false)
  }
  const onUp = () => { if (drag.current && drag.current.on) swiped.current = Date.now(); drag.current = null }
  return (
    <button ref={btn} type="button" className="pf-touch" aria-label={`${playable.words}: ${title}`} onClick={onClick} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <svg className="pf-touch-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6.5l2.5-2M9.5 19.5 12 17.5l2.5 2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {hint && <span className="pf-hint">{playable.words}</span>}
    </button>
  )
}

/** The bird in flight, drawn over everything (a portal), moved by transforms only. */
function Flight({ flyer, target, onLanded, lead }) {
  const el = useRef(null)
  useEffect(() => {
    const vw = window.innerWidth, vh = window.innerHeight
    const t0 = target()
    let to0 = { x: t0.left + t0.width / 2, y: t0.top + t0.height / 2 }
    // Leading down: if its place is further down the page, the page follows the bird there,
    // so the path is drawn to where the place will be; a scroll or a touch ends the following
    const y0 = window.scrollY
    const y1 = lead ? leadTo(y0, to0.y, vh, Math.max(0, document.documentElement.scrollHeight - vh)) : y0
    const follows = y1 !== y0
    if (follows) to0 = { x: to0.x, y: to0.y - (y1 - y0) }
    let taken = false
    const take = () => { taken = true }
    const EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown']
    if (follows) EVENTS.forEach((ev) => window.addEventListener(ev, take, { passive: true }))
    const pts = flightPoints(vw, vh, to0)
    const ratio = t0.height / t0.width
    let raf = 0, start = 0, done = false
    const step = (now) => {
      if (!start) start = now
      const t = Math.min(1, (now - start) / FLIGHT_MS)
      if (follows && !taken) window.scrollTo({ top: y0 + (y1 - y0) * followAt(t), left: 0, behavior: 'instant' })
      const box = target(), to = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      const b = birdAt(pts, t, { ms: FLIGHT_MS, land: box.width, faces: flyer.faces })
      // If the page scrolls on the way, the path bends to where its place is now
      const x = b.x + (to.x - to0.x) * t * t, y = b.y + (to.y - to0.y) * t * t
      const w = t < 1 ? b.size : box.width, h = t < 1 ? w * ratio : box.height
      if (el.current) {
        el.current.style.width = `${w}px`
        el.current.style.height = `${h}px`
        el.current.style.transform = t < 1 ? `translate(${x - w / 2}px, ${y - h / 2}px) rotate(${b.tilt}deg) scale(${b.dir}, ${b.flap})` : `translate(${box.left}px, ${box.top}px)`
        el.current.style.opacity = '1'
      }
      if (t < 1) raf = requestAnimationFrame(step)
      else if (!done) { done = true; onLanded() }
    }
    raf = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf); EVENTS.forEach((ev) => window.removeEventListener(ev, take)) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(<img ref={el} className="pf-flight" src={flyer.sprite} alt="" draggable="false" />, document.body)
}
