// The cardinal, for a small red bird she painted: it flies down the page as small birds really fly, a few quick wing beats and
// then wings folded in a dip, the page following, and lands on its own branch in her painting. Then it hops out onto the
// frame's top edge, flicks its tail, flies a loop round the painting and hops home to exactly where she painted it. The bird
// is cut from her painting on the phone; while it is away, its place is covered by a patch of her own painting from just
// beside it, cut to the bird's shape (never anything made up), and at rest the painting is hers alone again. Afterwards a tap
// says hello: it comes out, flicks its tail, loops and goes home (a tap on the bird itself, a hop). All day it now and then
// lands on the tab bar, hops twice and flies off.
import { bounding, loopRound } from '../../lib/winter.js'
import { smooth } from '../../lib/leads.js'
import { frameGeometry, boxOf, clamp, ease, stage } from '../harvest/kit.js'
import { canvasOf, pagePoint, place, show } from '../harvest/pieces.js'
import { at, idleLoop, under } from './wkit.js'

/**
 * A patch of her painting from beside the bird, where her paint carries on best across its edge (`bird.patch`, read on the
 * phone; just above or below it if nothing beside fits), cut to the bird's shape and reaching a little past it, over its
 * painted edge: its place while it is away.
 */
function cover(layer, look, bird, s) {
  const pc = bird.piece, kb = look.bmp.width / look.px480.width, E = 2, K = 2
  const sh = bird.patch || { dx: 0, dy: Math.round(pc.y - pc.h * 1.1 >= 0 ? -pc.h * 1.1 : pc.h * 1.1) }
  const w = pc.w + E * 2, h = pc.h + E * 2
  const c = document.createElement('canvas')
  c.width = w * K; c.height = h * K
  const g = c.getContext('2d')
  g.drawImage(look.bmp, (pc.x - E + sh.dx) * kb, (pc.y - E + sh.dy) * kb, w * kb, h * kb, 0, 0, c.width, c.height)
  const shape = document.createElement('canvas'); shape.width = pc.w; shape.height = pc.h
  shape.getContext('2d').putImageData(new ImageData(pc.rgba, pc.w, pc.h), 0, 0)
  // The bird's shape grown by E all round: the shape drawn at every offset within E
  const mask = document.createElement('canvas'); mask.width = c.width; mask.height = c.height
  const mg = mask.getContext('2d')
  for (let oy = -E; oy <= E; oy++) for (let ox = -E; ox <= E; ox++) if (ox * ox + oy * oy <= E * E) mg.drawImage(shape, (E + ox) * K, (E + oy) * K, pc.w * K, pc.h * K)
  g.globalCompositeOperation = 'destination-in'
  g.drawImage(mask, 0, 0)
  c.className = 'hv-piece'; c.style.width = `${w * s}px`; c.style.height = `${h * s}px`; c.style.opacity = '0'
  layer.appendChild(c)
  return { el: c, w: w * s, h: h * s }
}

/** The bird's home: the middle of its cut-out, as fractions of her painting. */
const homeOf = (look) => { const pc = look.bird[0].piece; return { x: (pc.x + pc.w / 2) / look.px480.width, y: (pc.y + pc.h / 2) / look.px480.height } }

// A routine is its moves in order, each { dur, at(u, secs) } giving the bird's pose: { x, y, rot, kx, ky }
const still = (q, dur) => ({ dur, at: () => ({ ...q }) })
const hop = (a, b, dur, height) => ({ dur, at: (u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * height, kx: 1 - 0.06 * Math.sin(u * Math.PI), ky: 1 + 0.1 * Math.sin(u * Math.PI) }) })
const flick = (q, dur) => ({ dur, at: (u, s) => ({ ...q, rot: Math.sin(s * 24) * 13 * (1 - u), ky: 1 - 0.07 * Math.abs(Math.sin(s * 12)) * (1 - u) }) })
const fly = (dur, path) => ({ dur, at: (u, s) => {
  const q = path(u), b = bounding(s, { amp: 9 }), q2 = path(Math.min(1, u + 0.01)), settle = clamp(Math.min(u, 1 - u) * 8)
  return { x: q.x, y: q.y + b.lift * settle, rot: (Math.atan2(q2.y - q.y, q2.x - q.x) * 180 / Math.PI) * 0.12 * settle, kx: b.flap ? 1 : 1.04, ky: b.flap ? 0.8 + 0.2 * Math.abs(Math.cos(s * 42)) : 0.96 }
} })
function routine(moves) {
  const total = moves.reduce((a, m) => a + m.dur, 0)
  return { total, pose(t) { let a = Math.max(0, t); for (const m of moves) { if (a <= m.dur) return m.at(clamp(a / m.dur), a); a -= m.dur } const m = moves[moves.length - 1]; return m.at(1, m.dur) } }
}

/** Out of the painting to its top edge, a flick, a loop round the frame (`loop` its size: 1 the act's, smaller a hello) and home. */
function outAndHome(home, W, H, bh, loop = 1) {
  const perch = { x: clamp(home.x, 30, W - 30), y: -bh * 0.32 }, mid = { x: (home.x + perch.x) / 2 + (home.x < W / 2 ? 12 : -12), y: (home.y + perch.y) / 2 }
  const up = (a, b) => 16 + Math.hypot(b.x - a.x, b.y - a.y) * 0.22
  return routine([
    still(home, 0.4), hop(home, mid, 0.42, up(home, mid)), still(mid, 0.16), hop(mid, perch, 0.42, up(mid, perch)),
    flick(perch, 0.9), still(perch, 0.35), flick(perch, 0.7),
    fly(loop === 1 ? 5.4 : 3.6, (u) => loopRound(u, W, H, perch.x, perch.y, { out: loop === 1 ? 28 : 18 })),
    flick(perch, 0.6), hop(perch, mid, 0.4, up(perch, mid) * 0.8), hop(mid, home, 0.42, up(mid, home) * 0.7), still(home, 0.4),
  ])
}
const hopInPlace = (home) => routine([hop(home, home, 0.5, 16), flick(home, 0.7), still(home, 0.3)])

/** The bird and its cover in the frame, and a routine to play: update(dt, t) moves them. */
function makeBird({ el, p, look }) {
  const geo = frameGeometry(el, p), { W, H, crop } = geo, s = crop.width / look.px480.width, b = look.bird[0]
  // In the painting's layer: it slips under the tab bar as the painting does, and its patch never covers the tab bar
  const lid = cover(under(), look, b, s), bird = canvasOf(under(), b.piece, s), h = homeOf(look)
  const home = { x: crop.left + h.x * crop.width, y: crop.top + h.y * crop.height }
  let plan = null, t0 = 0
  return {
    el, W, H, home, bird,
    play(r, t) { plan = r; t0 = t },
    busy: () => Boolean(plan),
    update(dt, t) {
      const r = boxOf(el)
      if (!r) return false
      if (!plan) { bird.el.style.opacity = '0'; lid.el.style.opacity = '0'; return false }
      const a = t - t0, q = plan.pose(a), end = a > plan.total - 0.35 ? ease(clamp((a - (plan.total - 0.35)) / 0.35)) : 0
      at(lid, r.left + home.x, r.top + home.y, { op: 1 - end })
      at(bird, r.left + q.x, r.top + q.y, { op: 1 - end, rot: q.rot || 0, kx: q.kx || 1, ky: q.ky || 1 })
      if (a > plan.total) { plan = null; bird.el.style.opacity = '0'; lid.el.style.opacity = '0'; return false }
      return true
    },
    remove() { bird.el.remove(); lid.el.remove() },
  }
}

/** It hops out onto the frame, flicks its tail, loops round the painting and hops home. */
export function act(ctx) {
  const b = makeBird(ctx)
  b.play(outAndHome(b.home, b.W, b.H, b.bird.h), 0)
  let done = false
  const stop = stage((dt, t) => {
    if (!b.update(dt, t) || t > 20) { if (!done) { done = true; if (ctx.onDone) ctx.onDone() } b.remove(); return false }
    return true
  })
  return () => { stop(); b.remove() }
}

/** Afterwards a tap says hello (out, a flick, a small loop, home); a tap on the bird itself, a hop. */
export function toy(ctx) {
  let b = null
  const loop = idleLoop((dt, t) => (b ? b.update(dt, t) : false))
  const ready = () => {
    const el = ctx.frame()
    if (!el) return null
    if (!b || b.el !== el || b.W !== el.clientWidth || b.H !== el.clientHeight) { if (b) b.remove(); b = makeBird({ ...ctx, el }) }
    return b
  }
  return {
    touch(ev) {
      const bb = ready()
      if (!bb || bb.busy() || (ev.kind === 'swipe' && !ev.first)) return
      const onIt = Math.hypot(ev.fx * bb.W - bb.home.x, ev.fy * bb.H - bb.home.y) < Math.max(28, bb.bird.w * 0.9)
      bb.play(onIt ? hopInPlace(bb.home) : outAndHome(bb.home, bb.W, bb.H, bb.bird.h, 0.6), loop.now())
      loop.wake()
    },
    stop() { loop.stop(); if (b) b.remove() },
  }
}

/** Where its lead lands: its own place in her painting. */
export const land = (el, p, look) => { const h = homeOf(look); return pagePoint(el, p, h.x, h.y) }
export const start = 0.12

/** The lead: the bird flies down the page in a finch's bounding flight, sweeping side to side, and lands home. */
export function lead(env) {
  const { layer, look, el, p, vw, S } = env
  if (!look.bird || !look.bmp) return null
  const s = (el.clientWidth ? frameGeometry(el, p).crop.width : 300) / look.px480.width
  // The patch over its place is in the painting's layer (under the tab bar); the bird flies over the page
  const lid = cover(under(), look, look.bird[0], s), bird = canvasOf(layer, look.bird[0].piece, s)
  env.nodes.push(lid, bird)
  const pathAt = (u, E) => ({ x: S.x + (E.x - S.x) * u + Math.sin(u * Math.PI * 2.5) * vw * 0.3 * (1 - u), y: S.y + (E.y - S.y) * u })
  return {
    update(t, dt, now, E) {
      const u = smooth(t), q = pathAt(u, E), b = bounding(now, { amp: 12 }), land = clamp((1 - t) * 8)
      show(lid, 1); place(lid, E.x, E.y)
      show(bird, clamp(t * 10))
      place(bird, q.x, q.y + b.lift * land, { tilt: b.flap ? (24 + 18 * Math.abs(Math.sin(now * 40))) * land : 0, rot: Math.sin(now * 1.3) * 6 * land })
    },
    leadY: (t, E) => pathAt(smooth(t), E).y,
  }
}

/** All day: now and then it lands on the tab bar, hops twice and flies off. */
export function linger(api, { look }) {
  if (!look.bird) return
  api.every(() => {
    const pc = look.bird[0].piece, s = 34 / Math.max(pc.w, pc.h), bird = canvasOf(api.layer, pc, s)
    const vw = window.innerWidth, vh = window.innerHeight, bar = document.querySelector('nav.tabs'), rr = bar && bar.getBoundingClientRect()
    const edge = rr && rr.width > 100 && rr.top > vh * 0.5 ? rr : { left: 20, right: vw - 20, top: vh - 16 }
    const y = edge.top - bird.h * 0.42, x0 = edge.left + 40 + Math.random() * Math.max(10, edge.right - edge.left - 140), fromLeft = Math.random() < 0.5
    const r = routine([
      fly(2.2, (u) => ({ x: (fromLeft ? -40 : vw + 40) + (x0 - (fromLeft ? -40 : vw + 40)) * ease(u), y: y - 160 * (1 - ease(u)) })),
      flick({ x: x0, y }, 0.6), hop({ x: x0, y }, { x: x0 + 22, y }, 0.36, 12), hop({ x: x0 + 22, y }, { x: x0 + 44, y }, 0.36, 12), flick({ x: x0 + 44, y }, 0.5),
      fly(2.2, (u) => ({ x: x0 + 44 + ((fromLeft ? vw + 40 : -40) - x0 - 44) * ease(u), y: y - 220 * ease(u) })),
    ])
    api.add({ nodes: [bird], life: r.total, step: (a) => { const q = r.pose(a); at(bird, q.x, q.y, { op: 1, rot: q.rot || 0, kx: q.kx || 1, ky: q.ky || 1 }) } })
  }, 20)
}
