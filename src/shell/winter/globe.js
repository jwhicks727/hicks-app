// The snow globe: a snowflake made of her painting twirls down the page to it, the page following; the frame becomes a
// globe, and with a shake flecks of her own snow (soft round copies of her pixels, each from where it lies in the painting)
// swirl round inside it and settle back, one by one, exactly where they lay. Afterwards the globe is hers to shake: a tap,
// a swipe across it, or a shake of the phone. All day a small flake of her painting forms in a corner of the screen, arm by
// arm, glints and melts. The snow stays inside the painting's globe: nothing pretends it is snowing at home.
import { snowSpots, flakePatches } from '../../lib/winter.js'
import { smooth } from '../../lib/leads.js'
import { frameGeometry, boxOf, clamp, ease, stage } from '../harvest/kit.js'
import { dab, frameAt, place, show } from '../harvest/pieces.js'
import { at, bit, flake, frameWrap, glint, idleLoop, inFrame } from './wkit.js'

const FLECKS = 64

/** Her snow in the globe: flecks at home, a kick to swirl them, and update(dt, t) to move them; false once all are home and calm. */
function makeSnow({ el, p, look }) {
  const geo = frameGeometry(el, p), { W, H, crop } = geo, bmp = look.bmp
  const wrap = frameWrap(W, H)
  const glass = bit(wrap.el, 'wn-glass', W, H)
  const spots = snowSpots(look.px, { n: FLECKS, seed: 11, clean: 0.025 })
  const flecks = spots.map((s, i) => {
    const d = 5 + ((i * 37) % 9), home = inFrame(crop, s.x, s.y)
    const node = dab(wrap.el, bmp, s.x, s.y, Math.max(2, (d / crop.width) * bmp.width), d)
    return { ...node, hx: home.x, hy: home.y, x: home.x, y: home.y, vx: 0, vy: 0, away: false, op: 0, ph: i * 1.7, pull: 0.6 + ((i * 53) % 10) / 12 }
  })
  let energy = 0, dir = 1, wobble = 0, glassOp = 0, glassWant = 0
  const cx = W / 2, cy = H / 2
  return {
    el, W, H,
    kick(power, side = 1) {
      energy = Math.min(1.6, energy + power); dir = side || 1; wobble = 1
      for (const f of flecks) {
        f.away = true
        f.vy -= (70 + Math.random() * 170) * power
        f.vx += ((Math.random() - 0.5) * 140 + dir * 50) * power
      }
    },
    glass(want) { glassWant = want },
    calm: () => energy < 0.02 && flecks.every((f) => !f.away),
    update(dt, t) {
      const r = boxOf(el)
      if (!r) return false
      wrap.follow(r)
      energy *= Math.exp(-dt / 2.4)
      wobble *= Math.exp(-dt * 3)
      const calm = clamp((0.32 - energy) / 0.32)
      let moving = false
      for (const f of flecks) {
        if (!f.away) { if (f.op > 0) { f.op = Math.max(0, f.op - dt * 2.5); at(f, f.hx, f.hy, { op: f.op }) } continue }
        moving = true
        const dx = f.x - cx, dy = f.y - cy, dist = Math.max(20, Math.hypot(dx, dy)), tang = energy * 260 * dir
        f.vx += ((-dy / dist) * tang + Math.sin(t * 1.7 + f.ph) * 34 * energy) * dt
        f.vy += ((dx / dist) * tang + 32 * (1 - Math.min(1, energy))) * dt
        const drag = Math.exp(-dt * 1.7)
        f.vx *= drag; f.vy *= drag
        f.x += f.vx * dt; f.y += f.vy * dt
        if (f.x < 3) { f.x = 3; f.vx = Math.abs(f.vx) * 0.4 } else if (f.x > W - 3) { f.x = W - 3; f.vx = -Math.abs(f.vx) * 0.4 }
        if (f.y < 3) { f.y = 3; f.vy = Math.abs(f.vy) * 0.4 } else if (f.y > H - 3) { f.y = H - 3; f.vy = -Math.abs(f.vy) * 0.4 }
        if (calm > 0) {
          const k = 1 - Math.exp(-dt * (0.5 + calm * 2.4) * f.pull)
          f.x += (f.hx - f.x) * k * calm; f.y += (f.hy - f.y) * k * calm
          if (calm > 0.97 && Math.hypot(f.x - f.hx, f.y - f.hy) < 0.7) { f.away = false; f.x = f.hx; f.y = f.hy; f.vx = f.vy = 0 }
        }
        f.op = Math.min(1, f.op + dt * 8)
        at(f, f.x, f.y, { op: f.op, rot: t * 40 + f.ph * 30 })
      }
      glassOp += ((Math.max(glassWant, clamp(energy * 1.4) * 0.9)) - glassOp) * Math.min(1, dt * 3)
      at(glass, W / 2 + Math.sin(t * 18) * wobble * 3, H / 2, { op: glassOp })
      return moving || glassOp > 0.01 || energy > 0.02
    },
    remove() { wrap.remove() },
  }
}

/** The globe's own show: the glass appears, a shake, the snow swirls and settles home, and the glass goes. */
export function act(ctx) {
  const snow = makeSnow(ctx)
  let kicked = false, done = false
  const stop = stage((dt, t) => {
    snow.glass(t < 0.9 ? ease(t / 0.9) * 0.9 : 0)
    if (!kicked && t > 0.9) { kicked = true; snow.kick(1.1, ctx.side || 1) }
    const going = snow.update(dt, t)
    if (!going && kicked && !done) { done = true; snow.remove(); if (ctx.onDone) ctx.onDone(); return false }
    if (t > 22) { snow.remove(); if (!done && ctx.onDone) ctx.onDone(); return false }
    return true
  })
  return () => { stop(); snow.remove() }
}

/** Afterwards the globe is hers to shake: a tap, a swipe across it, or a shake of the phone. */
export function toy(ctx) {
  let snow = null
  const loop = idleLoop((dt, t) => (snow ? snow.update(dt, t) : false))
  const ready = () => {
    const el = ctx.frame()
    if (!el) return null
    if (!snow || snow.el !== el || snow.W !== el.clientWidth || snow.H !== el.clientHeight) { if (snow) snow.remove(); snow = makeSnow({ ...ctx, el }) }
    return snow
  }
  return {
    touch(ev) {
      const s = ready()
      if (!s) return
      if (ev.kind === 'swipe') s.kick(clamp(Math.abs(ev.speed || 600) / 1400, 0.25, 0.9), Math.sign(ev.dx) || 1)
      else s.kick(0.85, ev.fx < 0.5 ? 1 : -1)
      loop.wake()
    },
    shake(power) {
      const s = ready()
      if (!s) return
      s.kick(power * 1.3, Math.random() < 0.5 ? -1 : 1)
      loop.wake()
    },
    stop() { loop.stop(); if (snow) snow.remove() },
  }
}

/** Where its lead lands: the middle of the painting. */
export const land = (el) => frameAt(el, 0.5, 0.45)
export const start = 0.5

/** The lead: a big snowflake made of her painting twirls down the page with crystals of her snow round it, and bursts into the globe's snow. */
export function lead(env) {
  const { layer, look, p, vw, S } = env
  if (!look.px || !look.bmp) return null
  const D = Math.min(vw * 0.44, 180), patch = flakePatches(look.px, { n: 1, seed: new Date().getDate() })[0] || { x: 0.5, y: 0.5 }
  const big = flake(layer, p, patch, D)
  const spots = snowSpots(look.px, { n: 22, seed: 5 })
  const crystals = spots.map((s, i) => ({ ...dab(layer, look.bmp, s.x, s.y, look.bmp.width * 0.03, 6 + (i % 5)), a: (i / spots.length) * Math.PI * 2, rr: 0.55 + (i % 4) * 0.12, burst: 0.6 + (i % 7) * 0.25 }))
  env.nodes.push(big, ...crystals)
  const pathAt = (u, E) => {
    const sway = Math.sin(u * Math.PI * 2.2) * vw * 0.22 * (1 - u), x0 = S.x + (E.x - S.x) * u + sway
    return { x: x0, y: S.y + (E.y - S.y) * u }
  }
  return {
    update(t, dt, now, E) {
      const u = smooth(t), q = pathAt(u, E), end = clamp((t - 0.86) / 0.14)
      show(big, Math.min(clamp(t * 10), 1 - end))
      place(big, q.x, q.y, { rot: now * 26, k: (1 + 0.05 * Math.sin(now * 1.4)) * (1 + end * 0.8) })
      for (const c of crystals) {
        const ang = c.a + now * 0.7, r = D * c.rr * (1 + end * 2.6 * c.burst)
        show(c, Math.min(clamp(t * 6), (0.55 + 0.45 * Math.sin(now * 5 + c.a * 3)) * (1 - end)))
        place(c, q.x + Math.cos(ang) * r, q.y + Math.sin(ang) * r * 0.9 + end * 30)
      }
    },
    leadY: (t, E) => pathAt(smooth(t), E).y,
  }
}

/** All day: a small flake of her painting forms in a corner of the screen, arm by arm, glints and melts. */
export function linger(api, { p, look }) {
  if (!look.px) return
  const patches = flakePatches(look.px, { n: 12, seed: 3 })
  let k = 0
  api.every(() => {
    const D = 58, layer = api.layer, patch = patches[k++ % patches.length]
    const f = flake(layer, p, patch, D), g = glint(layer, 30)
    const vw = window.innerWidth, vh = window.innerHeight, left = Math.random() < 0.5
    const x = left ? 18 + Math.random() * vw * 0.12 : vw - 18 - Math.random() * vw * 0.12, y = vh * (0.16 + Math.random() * 0.42)
    f.el.style.opacity = '1'
    f.halves.forEach((h) => { h.el.style.opacity = '0' })
    api.add({ nodes: [f, g], life: 7.2, step: (a) => {
      const melt = ease(clamp((a - 5.2) / 1.8))
      at(f, x, y, { rot: -14 + a * 4, k: 1 - melt * 0.45, op: 1 - melt })
      for (const h of f.halves) {
        const grow = ease(clamp((a - h.arm * 0.26) / 0.4))
        h.el.style.opacity = grow.toFixed(3)
        h.el.style.transform = `${h.base} scale(${(0.25 + 0.75 * grow).toFixed(3)})`
      }
      const gl = clamp((a - 2.2) / 0.5) * (1 - clamp((a - 2.9) / 0.6))
      at(g, x + D * 0.12, y - D * 0.12, { op: gl, rot: a * 60, k: 0.6 + gl * 0.6 })
    } })
  }, 14)
}
