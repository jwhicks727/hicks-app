// Starlight, for a night she painted: one of her own stars streaks down the page as a shooting star, a tail of fading copies
// behind it, the page following; at the painting her stars wake one after another and twinkle (each a copy of the star she
// painted, swelling, with a glint of light), her moon glows, and a second shooting star crosses her sky. Afterwards a tap
// sends a ripple of twinkles out from where it lands and a little burst of starlight; a swipe, or every fifth tap, a shooting
// star. All day one of her stars glints at the top of the screen now and then.
import { byDistance } from '../../lib/winter.js'
import { smooth } from '../../lib/leads.js'
import { frameGeometry, boxOf, clamp, ease, stage } from '../harvest/kit.js'
import { dab, pagePoint, place, show } from '../harvest/pieces.js'
import { at, frameWrap, glint, glow, idleLoop, inFrame } from './wkit.js'

const sizeOf = (s, bmp) => Math.max(4, s.r * bmp.width * 3.5)

/** Her stars in the frame: a copy of each where she painted it (hidden until it twinkles) with a glint; and twinkle(i, t0), comet(), burst(). */
function makeSky({ el, p, look }) {
  const geo = frameGeometry(el, p), { W, H, crop } = geo, bmp = look.bmp, sky = look.stars
  const wrap = frameWrap(W, H)
  const made = new Map()
  const stars = sky.stars.map((s, i) => ({ ...s, i, fx: s.x, fy: s.y, ...inFrame(crop, s.x, s.y) })) // x, y in the frame; fx, fy in her painting
  const node = (i) => {
    if (!made.has(i)) {
      const s = stars[i], size = sizeOf(s, bmp), d = (size / bmp.width) * crop.width
      made.set(i, { star: dab(wrap.el, bmp, s.fx, s.fy, size, d), shine: glint(wrap.el, Math.max(18, d * 3.2)) })
    }
    return made.get(i)
  }
  const twinkles = [], comets = [], sparks = []
  const moon = sky.moon && { ...inFrame(crop, sky.moon.x, sky.moon.y), r: sky.moon.r * crop.width }
  let moonGlow = null, moonT = -9
  const brightest = stars[0], skyBottom = Math.max(...stars.map((s) => s.y)) + 8
  return {
    el, W, H, stars, moon,
    twinkle(i, t0, big = 1) { twinkles.push({ i, t0, big }) },
    glowMoon(t0) { if (!moon) return; if (!moonGlow) { const [r, g, b] = [246, 238, 210]; moonGlow = glow(wrap.el, [r, g, b], moon.r * 7, 0.5) } moonT = t0 },
    comet(t0, from, to) {
      const head = dab(wrap.el, bmp, brightest.fx, brightest.fy, sizeOf(brightest, bmp) * 1.3, 10), shine = glint(wrap.el, 30)
      const tail = Array.from({ length: 12 }, (_, j) => dab(wrap.el, bmp, brightest.fx, brightest.fy, sizeOf(brightest, bmp), 9 - j * 0.5))
      // A shooting star stays in her sky, however low the swipe that sent it
      const inSky = (q) => ({ x: q.x, y: clamp(q.y, 8, skyBottom) })
      comets.push({ t0, from: inSky(from || { x: W * 0.08, y: H * 0.12 }), to: inSky(to || { x: W * 0.86, y: H * 0.42 }), head, shine, tail, dur: 1.15 })
    },
    burst(t0, x, y) {
      const s = byDistance(stars, x, y)[0] || brightest
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + Math.random() * 0.5, v = 40 + Math.random() * 50; sparks.push({ n: dab(wrap.el, bmp, s.fx, s.fy, sizeOf(s, bmp), 5 + Math.random() * 3), t0, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v }) }
    },
    update(dt, t) {
      const r = boxOf(el)
      if (!r) return false
      wrap.follow(r)
      let busy = false
      for (let k = twinkles.length - 1; k >= 0; k--) {
        const tw = twinkles[k], a = (t - tw.t0) / 1.5, n = node(tw.i), s = stars[tw.i]
        if (a < 0) { busy = true; continue }
        if (a > 1) { at(n.star, s.x, s.y, { op: 0 }); at(n.shine, s.x, s.y, { op: 0 }); twinkles.splice(k, 1); continue }
        busy = true
        const pulse = Math.sin(a * Math.PI)
        at(n.star, s.x, s.y, { op: clamp(pulse * 3), k: 1 + pulse * 1.3 * tw.big })
        at(n.shine, s.x, s.y, { op: pulse * 0.95, rot: a * 50, k: (0.4 + pulse * 0.8) * tw.big })
      }
      if (moonGlow) {
        const a = (t - moonT) / 5, on = a >= 0 && a <= 1 ? Math.sin(a * Math.PI) : 0
        if (on > 0) busy = true
        at(moonGlow, moon.x, moon.y, { op: on * 0.9, k: 0.9 + on * 0.15 })
      }
      for (let k = comets.length - 1; k >= 0; k--) {
        const c = comets[k], a = (t - c.t0) / c.dur
        if (a < 0) { busy = true; continue }
        if (a > 1.6) { c.head.el.remove(); c.shine.el.remove(); c.tail.forEach((d) => d.el.remove()); comets.splice(k, 1); continue }
        busy = true
        const pt = (u) => ({ x: c.from.x + (c.to.x - c.from.x) * u, y: c.from.y + (c.to.y - c.from.y) * u + Math.sin(u * Math.PI) * 10 })
        const u = ease(clamp(a)), q = pt(u), fade = 1 - clamp((a - 1) / 0.5)
        at(c.head, q.x, q.y, { op: fade })
        at(c.shine, q.x, q.y, { op: fade * 0.9, rot: t * 90 })
        c.tail.forEach((d, j) => { const qq = pt(clamp(u - (j + 1) * 0.022)); at(d, qq.x, qq.y, { op: fade * (1 - j / 12) * 0.85 * (u > (j + 1) * 0.022 ? 1 : 0), k: 1 - j * 0.05 }) })
      }
      for (let k = sparks.length - 1; k >= 0; k--) {
        const sp = sparks[k], a = (t - sp.t0) / 0.9
        if (a > 1) { sp.n.el.remove(); sparks.splice(k, 1); continue }
        busy = true
        at(sp.n, sp.x + sp.vx * a, sp.y + sp.vy * a + 14 * a * a, { op: 1 - a, k: 1.2 - a * 0.6 })
      }
      return busy
    },
    remove() { wrap.remove() },
  }
}

/** Her stars wake one after another from where the shooting star landed, her moon glows, and another star shoots across. */
export function act(ctx) {
  const sky = makeSky(ctx)
  const order = byDistance(sky.stars, sky.stars[0].x, sky.stars[0].y).slice(0, 30)
  order.forEach((s, k) => sky.twinkle(s.i, 0.4 + k * (5.5 / Math.max(order.length, 6)), k === 0 ? 1.4 : 1))
  for (let k = 0; k < 8; k++) sky.twinkle(Math.floor(Math.random() * sky.stars.length), 6.2 + k * 0.45)
  sky.glowMoon(1.5)
  sky.comet(5.4)
  let done = false
  const stop = stage((dt, t) => {
    const going = sky.update(dt, t)
    if ((!going && t > 6) || t > 16) { if (!done) { done = true; if (ctx.onDone) ctx.onDone() } sky.remove(); return false }
    return true
  })
  return () => { stop(); sky.remove() }
}

/** Afterwards: a tap sends twinkles rippling out from where it lands, with a burst of starlight; a swipe or every fifth tap, a shooting star. */
export function toy(ctx) {
  let sky = null, taps = 0
  const loop = idleLoop((dt, t) => (sky ? sky.update(dt, t) : false))
  const ready = () => {
    const el = ctx.frame()
    if (!el) return null
    if (!sky || sky.el !== el || sky.W !== el.clientWidth || sky.H !== el.clientHeight) { if (sky) sky.remove(); sky = makeSky({ ...ctx, el }) }
    return sky
  }
  return {
    touch(ev) {
      const s = ready()
      if (!s) return
      const now = loop.now(), x = ev.fx * s.W, y = ev.fy * s.H
      if (ev.kind === 'swipe') {
        if (!ev.first) return
        const len = Math.max(1, Math.hypot(ev.dx, ev.dy)), ux = ev.dx / len, uy = ev.dy / len
        s.comet(now, { x, y }, { x: x + ux * s.W * 0.7, y: y + uy * s.W * 0.7 })
      } else {
        taps++
        byDistance(s.stars, x, y).slice(0, 10).forEach((st, k) => s.twinkle(st.i, now + st.d / 320 + k * 0.03, k === 0 ? 1.3 : 1))
        s.burst(now, x, y)
        if (s.moon && Math.hypot(s.moon.x - x, s.moon.y - y) < Math.max(30, s.moon.r * 2)) s.glowMoon(now)
        if (taps % 5 === 0) s.comet(now + 0.4)
      }
      loop.wake()
    },
    stop() { loop.stop(); if (sky) sky.remove() },
  }
}

/** Where its lead lands: her brightest star. */
export const land = (el, p, look) => pagePoint(el, p, look.stars.stars[0].x, look.stars.stars[0].y)
export const start = 0.85

/** The lead: her brightest star as a shooting star, sweeping down the page in long arcs with its tail, shedding sparks. */
export function lead(env) {
  const { layer, look, vw, S } = env
  if (!look.stars || !look.bmp) return null
  const s0 = look.stars.stars[0], size = sizeOf(s0, look.bmp) * 1.4
  const head = dab(layer, look.bmp, s0.x, s0.y, size, 16), shine = glint(layer, 46)
  const tail = Array.from({ length: 18 }, (_, j) => dab(layer, look.bmp, s0.x, s0.y, size, 14 - j * 0.55))
  const sparks = Array.from({ length: 16 }, () => ({ ...dab(layer, look.bmp, s0.x, s0.y, size, 5 + Math.random() * 3), born: -9, x: 0, y: 0, vx: 0 }))
  env.nodes.push(head, shine, ...tail, ...sparks.map((s) => s))
  const pathAt = (u, E) => ({ x: S.x + (E.x - S.x) * u + Math.sin(u * Math.PI * 1.6) * vw * 0.32 * (1 - u), y: S.y + (E.y - S.y) * u })
  let nextSpark = 0
  return {
    update(t, dt, now, E) {
      const u = smooth(t), q = pathAt(u, E), end = clamp((t - 0.9) / 0.1)
      show(head, clamp(t * 12)); place(head, q.x, q.y, { k: 1 + end * 0.8 })
      show(shine, clamp(t * 12) * (0.8 + 0.2 * Math.sin(now * 9))); place(shine, q.x, q.y, { rot: now * 70, k: 1 + end * 1.2 })
      tail.forEach((d, j) => { const qq = pathAt(clamp(u - (j + 1) * 0.012), E); show(d, (u > (j + 1) * 0.012 ? 1 : 0) * (1 - j / 18) * 0.85 * (1 - end)); place(d, qq.x, qq.y) })
      if (now > nextSpark && t < 0.92) {
        const sp = sparks.find((x) => now - x.born > 1.3)
        if (sp) { sp.born = now; sp.x = q.x; sp.y = q.y; sp.vx = (Math.random() - 0.5) * 30 }
        nextSpark = now + 0.09
      }
      for (const sp of sparks) { const a = (now - sp.born) / 1.3; if (a < 0 || a > 1) { show(sp, 0); continue } show(sp, (1 - a) * 0.9); place(sp, sp.x + sp.vx * a, sp.y + 26 * a) }
    },
    leadY: (t, E) => pathAt(smooth(t), E).y,
  }
}

/** All day: one of her stars glints at the top of the screen now and then. */
export function linger(api, { look }) {
  if (!look.stars || !look.bmp) return
  const st = look.stars.stars
  api.every(() => {
    const s = st[Math.floor(Math.random() * Math.min(st.length, 12))], star = dab(api.layer, look.bmp, s.x, s.y, sizeOf(s, look.bmp), 8), shine = glint(api.layer, 32)
    const x = window.innerWidth * (0.08 + Math.random() * 0.84), y = 40 + Math.random() * 50
    api.add({ nodes: [star, shine], life: 2.8, step: (a) => { const on = Math.sin((a / 2.8) * Math.PI); at(star, x, y, { op: on, k: 0.8 + on * 0.6 }); at(shine, x, y, { op: on * 0.9, rot: a * 40, k: 0.5 + on * 0.7 }) } })
  }, 10)
}
