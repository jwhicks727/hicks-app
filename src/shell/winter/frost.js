// Frost: a fern of frost grows down the page to the painting, the page following its tip; on the painting's glass, frost
// made of her palest paint (each needle a sliver of it) creeps in from the corners and edges, holds, and melts from the
// middle outwards as if someone breathed on the window. Afterwards a tap frosts the glass again, and then each tap melts a
// round clear spot (a swipe wipes a clear line), until it melts away by itself. All day a faint fringe of her frost
// breathes along the top edge of the screen. The frost is drawn on one canvas over the frame, like the glass it is on.
import { frostFerns, snowSpots } from '../../lib/winter.js'
import { smooth } from '../../lib/leads.js'
import { frameGeometry, boxOf, clamp, ease, stage } from '../harvest/kit.js'
import { frameAt, place, show } from '../harvest/pieces.js'
import { at, bit, frameWrap, idleLoop, needleSprite } from './wkit.js'

/** Needles of her palest paint, a few to choose from: from the places her snow is palest all round, never at the edge of a tree or a fence. */
function needles(look) {
  const { data, width: W, height: H } = look.px
  const darkest = (s) => { let m = 765; const x0 = Math.round(s.x * W), y0 = Math.round(s.y * H); for (let y = y0 - 2; y <= y0 + 2; y++) for (let x = x0 - 2; x <= x0 + 2; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const i = (y * W + x) * 4; m = Math.min(m, data[i] + data[i + 1] + data[i + 2]) } return m }
  return snowSpots(look.px, { n: 30, seed: 9 }).map((s) => ({ s, m: darkest(s) })).sort((a, b) => b.m - a.m).slice(0, 4).map(({ s }) => needleSprite(look.bmp, s))
}

/** The frost on the frame's glass: draw(grow, melt) paints it; melt(x, y) gives how far it has melted at a point (0 to 1). */
function makePane({ el, p, look }) {
  const { W, H } = frameGeometry(el, p), wrap = frameWrap(W, H), dpr = Math.min(2, window.devicePixelRatio || 1)
  const haze = bit(wrap.el, 'wn-haze', W, H)
  const c = document.createElement('canvas')
  c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.className = 'wn-frost'; c.style.width = `${W}px`; c.style.height = `${H}px`
  wrap.el.appendChild(c)
  const g = c.getContext('2d'), sprites = needles(look), seed = (look.px.width * 31 + look.px.height) % 97
  const pts = frostFerns(seed, { count: 1400, step: 0.011 }).map((q, i) => ({ ...q, x: q.x * W, y: q.y * H, len: 8 + q.s * 12, img: sprites[i % sprites.length] }))
  return {
    el, W, H, wrap,
    draw(grow, meltAt, hazeOp) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      for (const q of pts) {
        const on = clamp((grow - q.t) * 14) * (1 - meltAt(q.x, q.y))
        if (on < 0.02) continue
        g.globalAlpha = on * 0.95
        g.save(); g.translate(q.x, q.y); g.rotate((q.a * Math.PI) / 180)
        g.drawImage(q.img, -q.len / 2, -q.len / 8, q.len, q.len / 4)
        g.restore()
      }
      g.globalAlpha = 1
      at(haze, W / 2, H / 2, { op: hazeOp })
    },
    follow() { const r = boxOf(el); if (r) wrap.follow(r); return r },
  }
}

/** A breath: the melt grows out from (x, y) to radius R, with a soft edge. */
const breath = (x, y, R, edge = 46) => (px, py) => clamp((R - Math.hypot(px - x, py - y)) / edge + 0.5)

/** Frost creeps in from the corners, holds, and melts from the middle. */
export function act(ctx) {
  const pane = makePane(ctx), diag = Math.hypot(pane.W, pane.H)
  let done = false
  const stop = stage((dt, t) => {
    if (!pane.follow() || t > 14) { pane.wrap.remove(); if (!done && ctx.onDone) ctx.onDone(); return false }
    const grow = ease(clamp(t / 3.6)), m = ease(clamp((t - 5) / 3)), R = m * diag * 0.62
    pane.draw(grow, breath(pane.W / 2, pane.H / 2, R), 0.75 * grow * (1 - m))
    if (t > 8.2) { if (!done) { done = true; if (ctx.onDone) ctx.onDone() } pane.wrap.remove(); return false }
    return true
  })
  return () => { stop(); pane.wrap.remove() }
}

/** Afterwards: a tap frosts the glass; then each tap melts a clear spot and a swipe wipes a line; it melts away after a quiet while. */
export function toy(ctx) {
  let pane = null, grow0 = -9, clears = [], last = -99, meltT = -9, drawn = -99
  const loop = idleLoop((dt, t) => {
    if (!pane || !pane.follow()) return false
    if (t - last > 9 && meltT < 0 && grow0 >= 0) meltT = t
    const grow = grow0 < 0 ? 0 : ease(clamp((t - grow0) / 1.6)), m = meltT >= 0 ? ease(clamp((t - meltT) / 2.4)) : 0
    const changing = (grow0 >= 0 && grow < 1) || clears.some((s) => t - s.t0 < 0.6) || meltT >= 0
    if (changing || drawn !== last) {
      // Only drawn while something changes (and once more after), so the frost waits still and costs nothing
      const R = m * Math.hypot(pane.W, pane.H) * 0.62, centre = breath(pane.W / 2, pane.H / 2, R)
      const spots = clears.map((s) => breath(s.x, s.y, s.r * ease(clamp((t - s.t0) / 0.5)), 16))
      pane.draw(grow, (x, y) => Math.max(centre(x, y), ...spots.map((f) => f(x, y)), 0), 0.75 * grow * (1 - m))
      if (!changing) drawn = last
    }
    if (m >= 1) { grow0 = -9; meltT = -9; clears = []; pane.draw(0, () => 1, 0); return false }
    return changing || t - last <= 9.05
  })
  const ready = () => {
    const el = ctx.frame()
    if (!el) return null
    if (!pane || pane.el !== el || pane.W !== el.clientWidth || pane.H !== el.clientHeight) { if (pane) pane.wrap.remove(); pane = makePane({ ...ctx, el }); grow0 = -9; clears = []; meltT = -9 }
    return pane
  }
  return {
    touch(ev) {
      const pn = ready()
      if (!pn) return
      const now = loop.now(), x = ev.fx * pn.W, y = ev.fy * pn.H
      last = now
      if (grow0 < 0 || meltT >= 0) { grow0 = now; meltT = -9; clears = [] }
      else if (now - grow0 > 1) clears.push({ x, y, r: ev.kind === 'swipe' ? 22 : 46, t0: now })
      loop.wake()
    },
    stop() { loop.stop(); if (pane) pane.wrap.remove() },
  }
}

/** Where its lead lands: the top of the painting, where the frost reaches the glass. */
export const land = (el) => frameAt(el, 0.5, 0.12)
export const start = 0.5

/** The lead: a fern of frost grows down the page, branching as it goes, its tip leading the page down to the glass. */
export function lead(env) {
  const { layer, look, vw, S } = env
  if (!look.px || !look.bmp) return null
  const sprites = needles(look).map((c) => c.toDataURL())
  const STEM = 46, pathAt = (u, E) => ({ x: S.x + (E.x - S.x) * u + Math.sin(u * Math.PI * 2) * vw * 0.18 * (1 - u), y: S.y + (E.y - S.y) * u })
  const needle = (len, i) => { const n = bit(layer, 'hv-piece wn-needle', len, len / 4); n.el.style.backgroundImage = `url(${sprites[i % sprites.length]})`; return n }
  const stem = Array.from({ length: STEM }, (_, i) => ({ n: needle(22, i), u: (i + 1) / STEM }))
  const twigs = []
  stem.forEach((s, i) => { if (i % 2 === 0 && i < STEM - 2) for (let k = 1; k <= 3; k++) twigs.push({ n: needle(18 - k * 3, i + k), u: s.u, side: (i / 2) % 2 ? 1 : -1, k }) })
  env.nodes.push(...stem.map((s) => s.n), ...twigs.map((s) => s.n))
  return {
    update(t, dt, now, E) {
      const head = smooth(t)
      for (const s of stem) {
        const q = pathAt(s.u, E), q2 = pathAt(Math.min(1, s.u + 0.01), E), ang = (Math.atan2(q2.y - q.y, q2.x - q.x) * 180) / Math.PI
        show(s.n, clamp((head - s.u) * 30) * 0.95); place(s.n, q.x, q.y, { rot: ang })
      }
      for (const w of twigs) {
        const q = pathAt(w.u, E), q2 = pathAt(Math.min(1, w.u + 0.01), E), base = Math.atan2(q2.y - q.y, q2.x - q.x) + w.side * 1.05
        const d = 10 + w.k * 9, x = q.x + Math.cos(base) * d, y = q.y + Math.sin(base) * d
        show(w.n, clamp((head - w.u - w.k * 0.012) * 26) * 0.85); place(w.n, x, y, { rot: (base * 180) / Math.PI })
      }
    },
    leadY: (t, E) => pathAt(smooth(t), E).y,
  }
}

/** All day: a faint fringe of her frost along the top edge of the screen, breathing slowly. */
export function linger(api, { look }) {
  if (!look.px || !look.bmp) return
  const vw = window.innerWidth, Hh = 72, dpr = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas')
  c.width = Math.round(vw * dpr); c.height = Math.round(Hh * dpr); c.className = 'wn-fringe'
  const g = c.getContext('2d'), sprites = needles(look), n = Math.max(6, Math.round(vw / 46))
  const roots = Array.from({ length: n }, (_, i) => [(i + 0.5) / n, 0, 90 + (i % 2 ? 22 : -22), 0.09 + (i % 3) * 0.03])
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  frostFerns(5, { count: 900, roots, step: 0.008 }).forEach((q, i) => {
    const x = q.x * vw, y = q.y * vw
    if (y > Hh - 4) return
    const len = 8 + q.s * 12
    g.globalAlpha = 0.85 * (1 - y / Hh)
    g.save(); g.translate(x, y); g.rotate((q.a * Math.PI) / 180); g.drawImage(sprites[i % sprites.length], -len / 2, -len / 8, len, len / 4); g.restore()
  })
  api.layer.appendChild(c)
  api.keep(c)
}
