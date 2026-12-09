// Ice, for a pond she painted (what finds a reflection in autumn is ice in winter, so it never ripples): a glint of light
// skates down the page in long curves, carving a line in her ice's own palest colour, the page following; on her ice it skates
// figure eights, the lines curling and fading, ends in a spin, and a sheen slides across. Afterwards a tap makes a skater's
// twirl where it lands and a swipe carves a line where the finger goes. All day a faint skate line curls across the bottom of
// the screen now and then. The light is plain light; the colour of the lines is taken from her painting.
import { figureEight } from '../../lib/winter.js'
import { smooth } from '../../lib/leads.js'
import { frameGeometry, boxOf, clamp, ease, stage } from '../harvest/kit.js'
import { pagePoint, place, show } from '../harvest/pieces.js'
import { at, bit, frameWrap, glint, idleLoop, palest } from './wkit.js'

const LIFE = 2.6

/** A line of skate marks: a ring of short scratches in her ice's colour, each fading; add(x, y, ang, t) lays one, step(t, put) fades them. */
function marks(parent, colour, n = 90) {
  const [r, g, b] = colour, ring = Array.from({ length: n }, () => {
    const m = bit(parent, 'wn-scratch', 14, 2)
    m.el.style.background = `linear-gradient(90deg, rgba(${r},${g},${b},0), rgba(${r},${g},${b},.95) 50%, rgba(${r},${g},${b},0))`
    return { ...m, born: -99, x: 0, y: 0, ang: 0 }
  })
  let k = 0, lx = null, ly = null
  return {
    add(x, y, ang, t, gap = 6) {
      if (lx != null && Math.hypot(x - lx, y - ly) < gap) return
      lx = x; ly = y
      const m = ring[k++ % n]
      m.born = t; m.x = x; m.y = y; m.ang = ang
    },
    lift() { lx = null; ly = null },
    step(t, put) {
      let busy = false
      for (const m of ring) { const a = (t - m.born) / LIFE; if (a < 0 || a > 1) { if (m.el.style.opacity !== '0') m.el.style.opacity = '0'; continue } busy = true; put(m, m.x, m.y, { op: 0.85 * (1 - a), rot: m.ang }) }
      return busy
    },
    nodes: ring,
  }
}

/** The ice in the frame: where it is, her palest colour on it, the marks and a glint. */
function makeRink({ el, p, look }) {
  const geo = frameGeometry(el, p), { W, H, crop } = geo, my = look.mirror.y
  const wrap = frameWrap(W, H)
  const y0 = Math.max(0, crop.top + my * crop.height + 4), y1 = Math.min(H, crop.top + crop.height) - 4
  const colour = palest(look.px, my, 1).colour
  const lines = marks(wrap.el, colour), shine = glint(wrap.el, 24)
  const sheen = bit(wrap.el, 'wn-sheen', W * 0.45, Math.max(10, y1 - y0))
  return { el, W, H, y0, y1, wrap, lines, shine, sheen, onIce: (y) => Math.min(y1 - 3, Math.max(y0 + 3, y)) }
}

/** On her ice: two figure eights, a spin, and a sheen across it. */
export function act(ctx) {
  const rink = makeRink(ctx), { W, y0, y1, lines, shine, sheen } = rink
  if (y1 - y0 < 24) { rink.wrap.remove(); if (ctx.onDone) ctx.onDone(); return () => {} }
  const cx = W / 2, cy = (y0 + y1) / 2, a8 = W * 0.32, b8 = Math.min((y1 - y0) * 0.36, a8 * 0.55)
  let done = false
  const stop = stage((dt, t) => {
    const r = boxOf(rink.el)
    if (!r || t > 15) { rink.wrap.remove(); if (!done && ctx.onDone) ctx.onDone(); return false }
    rink.wrap.follow(r)
    let q
    if (t < 8) { q = figureEight(t / 4, cx, cy, a8, b8) }
    else if (t < 9.3) { const u = (t - 8) / 1.3, rr = 26 * (1 - u) + 3, th = u * Math.PI * 6; q = { x: cx + Math.cos(th) * rr, y: cy + Math.sin(th) * rr * 0.5, ang: (th * 180) / Math.PI + 90 } }
    if (q) { lines.add(q.x, q.y, q.ang, t); at(shine, q.x, q.y, { op: clamp(t * 3) * (t > 9 ? 1 - clamp((t - 9) / 0.5) : 1), rot: t * 80, k: t > 8 ? 1 + (t - 8) * 0.6 : 1 }) }
    const sw = clamp((t - 9.4) / 2.2)
    at(sheen, -W * 0.3 + sw * W * 1.6, (y0 + y1) / 2, { op: Math.sin(sw * Math.PI) * 0.9 })
    const busy = lines.step(t, at)
    if (t > 9.4 && !busy && sw >= 1) { if (!done) { done = true; if (ctx.onDone) ctx.onDone() } rink.wrap.remove(); return false }
    return true
  })
  return () => { stop(); rink.wrap.remove() }
}

/** Afterwards: a tap twirls where it lands, and a swipe carves a line where the finger goes. */
export function toy(ctx) {
  let rink = null
  const twirls = []
  let lastSwipe = -9, fx = 0, fy = 0
  const loop = idleLoop((dt, t) => {
    if (!rink) return false
    const r = boxOf(rink.el)
    if (!r) return false
    rink.wrap.follow(r)
    let gl = Math.max(0, 1 - (t - lastSwipe) / 0.6), gx = fx, gy = fy
    for (let k = twirls.length - 1; k >= 0; k--) {
      const w = twirls[k], u = (t - w.t0) / 0.9
      if (u > 1) { twirls.splice(k, 1); continue }
      const th = u * Math.PI * 2.6, rr = 3 + 18 * u
      gx = w.x + Math.cos(th) * rr; gy = rink.onIce(w.y + Math.sin(th) * rr * 0.5)
      rink.lines.add(gx, gy, (th * 180) / Math.PI + 90, t, 4)
      gl = Math.max(gl, Math.sin(u * Math.PI))
    }
    at(rink.shine, gx, gy, { op: gl, rot: t * 90 })
    const busy = rink.lines.step(t, at)
    return busy || twirls.length > 0 || gl > 0
  })
  const ready = () => {
    const el = ctx.frame()
    if (!el) return null
    if (!rink || rink.el !== el || rink.W !== el.clientWidth || rink.H !== el.clientHeight) { if (rink) rink.wrap.remove(); rink = makeRink({ ...ctx, el }) }
    return rink.y1 - rink.y0 < 24 ? null : rink
  }
  return {
    touch(ev) {
      const rk = ready()
      if (!rk) return
      const now = loop.now(), x = ev.fx * rk.W, y = rk.onIce(ev.fy * rk.H)
      if (ev.kind === 'swipe') {
        if (ev.first) rk.lines.lift()
        const ang = (Math.atan2(ev.dy, ev.dx) * 180) / Math.PI
        rk.lines.add(x, y, ang, now, 4); fx = x; fy = y; lastSwipe = now
      } else { rk.lines.lift(); twirls.push({ x, y, t0: now }) }
      loop.wake()
    },
    stop() { loop.stop(); if (rink) rink.wrap.remove() },
  }
}

/** Where its lead lands: out on her ice. */
export const land = (el, p, look) => pagePoint(el, p, 0.5, look.mirror.y + (1 - look.mirror.y) * 0.45)
export const start = 0.2

/** The lead: a glint skates down the page in long curves, carving a line that fades behind it. */
export function lead(env) {
  const { layer, look, vw, S } = env
  if (!look.mirror || !look.px) return null
  const lines = marks(layer, palest(look.px, look.mirror.y, 1).colour, 70), shine = glint(layer, 32)
  env.nodes.push(...lines.nodes, shine)
  const pathAt = (u, E) => ({ x: vw / 2 + (S.x - vw / 2) * (1 - u) + (E.x - vw / 2) * u + Math.sin(u * Math.PI * 3) * vw * 0.34 * (1 - u * 0.6), y: S.y + (E.y - S.y) * u })
  return {
    update(t, dt, now, E) {
      const u = smooth(t), q = pathAt(u, E), q2 = pathAt(Math.min(1, u + 0.005), E)
      lines.add(q.x, q.y, (Math.atan2(q2.y - q.y, q2.x - q.x) * 180) / Math.PI, now, 7)
      lines.step(now, (m, x, y, o) => { show(m, o.op); place(m, x, y, { rot: o.rot }) })
      show(shine, clamp(t * 10)); place(shine, q.x, q.y, { rot: now * 80 })
    },
    leadY: (t, E) => pathAt(smooth(t), E).y,
  }
}

/** All day: a faint skate line curls across the bottom of the screen now and then, with a loop in the middle. */
export function linger(api, { look }) {
  if (!look.mirror || !look.px) return
  const colour = palest(look.px, look.mirror.y, 1).colour
  api.every(() => {
    const lines = marks(api.layer, colour, 50), shine = glint(api.layer, 22)
    const vw = window.innerWidth, y0 = window.innerHeight - 128 - Math.random() * 40, ltr = Math.random() < 0.5
    let clock = 0
    api.add({ nodes: [...lines.nodes, shine], life: 7.6, step: (a, dt) => {
      clock += dt
      const u = clamp(a / 5), x = ltr ? -20 + (vw + 40) * u : vw + 20 - (vw + 40) * u, loopU = clamp((u - 0.45) / 0.12)
      const lx = loopU > 0 && loopU < 1 ? Math.sin(loopU * Math.PI * 2) * 18 * (ltr ? 1 : -1) : 0, ly = loopU > 0 && loopU < 1 ? (1 - Math.cos(loopU * Math.PI * 2)) * -14 : 0
      const qx = x + lx, qy = y0 + Math.sin(u * Math.PI * 2) * 10 + ly
      if (a < 5) lines.add(qx, qy, ltr ? 0 : 180, clock, 6)
      lines.step(clock, (m, mx, my, o) => at(m, mx, my, { op: o.op * 0.55, rot: o.rot }))
      at(shine, qx, qy, { op: a < 5 ? 0.6 * Math.sin(u * Math.PI) : 0, rot: a * 80 })
    } })
  }, 16)
}
