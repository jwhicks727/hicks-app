// Lamplight, for windows, lamps or candles she painted glowing in a cold scene: a lantern (a copy of one of her windows in a
// glow of its own colour) is carried down the page, swinging, its light catching the top edge of each card it passes, the
// page following; at the painting dusk falls (a deep-blue veil over the frame: her painting stays whole beneath it), her
// windows light up one after another and glow, her stars come out if she painted any, and then morning lifts the veil.
// Afterwards a tap brings dusk back and lights the window nearest it; it is morning again once nobody has tapped for a
// while. All day, after the real sunset at home, a little light of hers comes on in a corner now and then and goes out.
import SunCalc from 'suncalc'
import { HOME_TOWN } from '../../lib/sky.js'
import { byDistance } from '../../lib/winter.js'
import { smooth } from '../../lib/leads.js'
import { frameGeometry, boxOf, clamp, ease, stage } from '../harvest/kit.js'
import { dab, pagePoint, place, show } from '../harvest/pieces.js'
import { at, bit, frameWrap, glow, idleLoop, inFrame, windowPiece } from './wkit.js'

const flicker = (t, k) => 0.86 + 0.09 * Math.sin(t * 7.1 + k * 1.3) * Math.sin(t * 3.3 + k * 2.1) + 0.05 * Math.sin(t * 17 + k)

/** Her windows in the frame under a veil of dusk: dusk(want), light(i, t), dark(i, t), update(dt, t). */
function makeNight({ el, p, look }) {
  const geo = frameGeometry(el, p), { W, H, crop } = geo, bmp = look.bmp
  const wrap = frameWrap(W, H)
  const veil = bit(wrap.el, 'wn-veil', W, H)
  const stars = (look.stars ? look.stars.stars.slice(0, 30) : []).map((s, k) => ({ ...inFrame(crop, s.x, s.y), k, n: dab(wrap.el, bmp, s.x, s.y, Math.max(4, s.r * bmp.width * 3.5), Math.max(4, s.r * crop.width * 3.5)) }))
  const wins = look.lights.map((l, k) => {
    const c = inFrame(crop, l.x, l.y), d = Math.max(44, Math.max(l.w * crop.width, l.h * crop.height) * 7)
    const g = glow(wrap.el, l.colour, d, 0.7), piece = windowPiece(wrap.el, bmp, l, crop)
    return { ...c, k, g, piece, on: -9, off: -9, surge: -9 }
  })
  let veilOp = 0, want = 0
  return {
    el, W, H, wins,
    dusk(v) { want = v },
    light(i, t) { const w = wins[i]; if (w.on > w.off) w.surge = t; else { w.on = t; w.surge = t } },
    dark(i, t) { const w = wins[i]; if (w.on > w.off) w.off = t },
    lit: (i) => wins[i].on > wins[i].off,
    update(dt, t) {
      const r = boxOf(el)
      if (!r) return false
      wrap.follow(r)
      veilOp += (want - veilOp) * Math.min(1, dt * 1.6)
      at(veil, W / 2, H / 2, { op: veilOp })
      let busy = Math.abs(want - veilOp) > 0.01
      for (const w of wins) {
        const lit = w.on > w.off, a = lit ? ease(clamp((t - w.on) / 0.5)) : 1 - ease(clamp((t - w.off) / 1.2)), surge = Math.max(0, 1 - (t - w.surge) / 1.4)
        if (a > 0.001 || lit) busy = busy || a < 1 || surge > 0 || veilOp > 0.01
        const f = a * flicker(t, w.k)
        at(w.g, w.x, w.y, { op: f * (0.75 + 0.25 * surge) * Math.max(0.35, veilOp / 0.8), k: 0.85 + 0.15 * f + 0.35 * surge * Math.sin(Math.min(1, t - w.surge) * Math.PI) })
        at(w.piece, w.x, w.y, { op: a })
      }
      for (const s of stars) at(s.n, s.x, s.y, { op: veilOp * (0.65 + 0.35 * Math.sin(t * 2.3 + s.k * 1.7)), k: 1.1 })
      return busy || veilOp > 0.01
    },
    remove() { wrap.remove() },
  }
}

/** Dusk falls, her windows light one by one, then morning comes back. */
export function act(ctx) {
  const night = makeNight(ctx), n = night.wins.length
  const order = [...night.wins].sort((a, b) => a.x - b.x).map((w) => w.k)
  const lit = new Set(), dawn = 1.8 + n * 0.55 + 2.8
  let done = false
  const stop = stage((dt, t) => {
    night.dusk(t < dawn ? 0.82 : 0)
    order.forEach((i, j) => { if (!lit.has(i) && t > 1.6 + j * 0.55) { lit.add(i); night.light(i, t) } })
    if (t > dawn) for (const i of order) night.dark(i, t)
    const going = night.update(dt, t)
    if ((t > dawn + 0.5 && !going) || t > dawn + 6) { if (!done) { done = true; if (ctx.onDone) ctx.onDone() } night.remove(); return false }
    return true
  })
  return () => { stop(); night.remove() }
}

/** Afterwards: a tap brings dusk back and lights the window nearest it (or makes a lit one glow brighter); morning after a quiet while. */
export function toy(ctx) {
  let night = null, last = -99
  const loop = idleLoop((dt, t) => {
    if (!night) return false
    if (t - last > 7) { night.dusk(0); night.wins.forEach((w) => night.dark(w.k, t)) }
    return night.update(dt, t)
  })
  const ready = () => {
    const el = ctx.frame()
    if (!el) return null
    if (!night || night.el !== el || night.W !== el.clientWidth || night.H !== el.clientHeight) { if (night) night.remove(); night = makeNight({ ...ctx, el }) }
    return night
  }
  return {
    touch(ev) {
      const n = ready()
      if (!n || (ev.kind === 'swipe' && !ev.first)) return
      const now = loop.now()
      last = now
      n.dusk(0.78)
      const near = byDistance(n.wins, ev.fx * n.W, ev.fy * n.H), dark = near.find((w) => !n.lit(w.k))
      n.light((dark && dark.d < near[0].d + n.W * 0.25 ? dark : near[0]).k, now)
      loop.wake()
    },
    stop() { loop.stop(); if (night) night.remove() },
  }
}

/** Where its lead lands: her first window. */
export const land = (el, p, look) => pagePoint(el, p, look.lights[0].x, look.lights[0].y)
export const start = 0.14

/** The lead: a lantern of her window's light carried down the page, swinging, lighting the edges of the cards it passes. */
export function lead(env) {
  const { layer, look, vw, S, cards } = env
  if (!look.lights || !look.bmp) return null
  const l = look.lights[0], [r, g, b] = l.colour
  const halo = glow(layer, l.colour, 150, 0.6), core = glow(layer, l.colour, 46, 0.95)
  const sc = 20 / Math.max(l.w, l.h), flame = windowPiece(layer, look.bmp, l, { width: sc, height: sc * (env.p.h / env.p.w) })
  const pools = cards.slice(0, 10).map((c) => { const n = bit(layer, 'wn-pool', 240, 64); n.el.style.background = `radial-gradient(closest-side, rgba(${r},${g},${b},.55), rgba(${r},${g},${b},.18) 55%, rgba(${r},${g},${b},0))`; return { n, c } })
  env.nodes.push(halo, ...pools.map((q) => q.n), core, flame)
  const pathAt = (u, E) => ({ x: S.x + (E.x - S.x) * u + Math.sin(u * Math.PI * 2.4) * vw * 0.26 * (1 - u), y: S.y + (E.y - S.y) * u })
  return {
    update(t, dt, now, E) {
      const u = smooth(t), q = pathAt(u, E), swing = Math.sin(now * 2.6) * 0.32 * (1 - clamp((t - 0.85) / 0.15)), L = 26
      const x = q.x + Math.sin(swing) * L, y = q.y - Math.abs(Math.sin(now * 4.2)) * 4 * (1 - t) + (Math.cos(swing) - 1) * L
      const f = flicker(now, 0), on = clamp(t * 8)
      show(halo, on * f * 0.9); place(halo, x, y, { k: 0.9 + 0.12 * f })
      show(core, on * f); place(core, x, y)
      show(flame, on); place(flame, x, y, { rot: (swing * 180) / Math.PI })
      for (const pq of pools) {
        const near = clamp(1 - Math.abs(y - pq.c.y0) / 130) * clamp(1 - Math.max(0, pq.c.x0 - x, x - pq.c.x1) / 80)
        show(pq.n, near * 0.85 * f); place(pq.n, Math.min(pq.c.x1 - 60, Math.max(pq.c.x0 + 60, x)), pq.c.y0)
      }
    },
    leadY: (t, E) => pathAt(smooth(t), E).y,
  }
}

/** Whether it is after sunset at home (and before sunrise). */
export function nightAtHome(now = new Date()) {
  const t = SunCalc.getTimes(now, HOME_TOWN.lat, HOME_TOWN.lng)
  return now >= t.sunset || now < t.sunrise
}

/** All day, after sunset at home: a little light of hers comes on in a corner now and then, glows, and goes out. */
export function linger(api, { p, look }) {
  if (!look.lights || !look.bmp) return
  let k = 0
  api.every(() => {
    if (!nightAtHome()) return false
    const l = look.lights[k++ % look.lights.length], scale = 26 / Math.max(l.w, l.h) / 3
    const g = glow(api.layer, l.colour, 110, 0.6), piece = windowPiece(api.layer, look.bmp, l, { width: scale, height: scale * (p.h / p.w) })
    const vw = window.innerWidth, vh = window.innerHeight, left = Math.random() < 0.5
    const x = left ? vw * (0.05 + Math.random() * 0.08) : vw * (0.87 + Math.random() * 0.08), y = vh * (0.3 + Math.random() * 0.4)
    api.add({ nodes: [g, piece], life: 8, step: (a) => { const on = ease(clamp(a / 1.2)) * (1 - ease(clamp((a - 6.5) / 1.5))), f = flicker(a, k); at(g, x, y, { op: on * f * 0.85 }); at(piece, x, y, { op: on }) } })
  }, 12)
}
