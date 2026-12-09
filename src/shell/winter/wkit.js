// What winter's shows share (src/shell/winter/): a box that follows the frame and clips what is in it, a snowflake made of
// her painting, a glint of light, a copy of a window she painted, frost's needles, and the loop the subtle part runs on.
// Every piece that moves is a copy of her pixels (or plain light, like the autumn sunbeam), over a painting that stays
// whole; transforms and opacity only. DOM work only: the sums are in src/lib/winter.js, which is tested.
import { lingerGap, LINGER } from '../../lib/leads.js'

export const TAU = Math.PI * 2

/** A point in her painting (fractions of it) in the frame's own pixels. */
export const inFrame = (crop, fx, fy) => ({ x: crop.left + fx * crop.width, y: crop.top + fy * crop.height })

/** Put a piece at a point in its box (the frame's, or a wrap's): transforms and opacity only. */
export function at(node, x, y, q = {}) {
  if (q.op != null) node.el.style.opacity = Math.min(1, Math.max(0, q.op)).toFixed(3)
  node.el.style.transform = `translate3d(${(x - node.w / 2).toFixed(1)}px, ${(y - node.h / 2).toFixed(1)}px, 0) rotate(${(q.rot || 0).toFixed(1)}deg) scale(${(q.kx == null ? (q.k == null ? 1 : q.k) : q.kx).toFixed(3)}, ${(q.ky == null ? (q.k == null ? 1 : q.k) : q.ky).toFixed(3)})`
}

/**
 * The layer for what belongs in the painting (its glass, frost, dusk and stars, a bird and the patch over its place): over the
 * page but under the tab bar and the top of the screen, as the painting itself is, so a show in the frame never covers them.
 * Made once and empty while nothing plays; it never takes a tap and is gone under less motion (winter.css). What travels over
 * the whole page (a lead, a linger) stays in .hv-layer above it.
 */
export function under() {
  let el = document.querySelector('.wn-under')
  if (!el) { el = document.createElement('div'); el.className = 'wn-under'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el) }
  return el
}

/** A box the frame's size in the painting's layer, clipping what is in it to the frame; follow(r) keeps it on the frame. */
export function frameWrap(W, H) {
  const el = document.createElement('div')
  el.className = 'hv-wrap wn-wrap'; el.style.width = `${W}px`; el.style.height = `${H}px`
  under().appendChild(el)
  return { el, follow(r) { el.style.transform = `translate3d(${r.left.toFixed(1)}px, ${r.top.toFixed(1)}px, 0)` }, remove() { el.remove() } }
}

/** An element of a class, in a parent, w by h, hidden until placed. */
export function bit(parent, cls, w, h = w) {
  const el = document.createElement('i')
  el.className = cls; el.style.width = `${w}px`; el.style.height = `${h}px`; el.style.opacity = '0'
  parent.appendChild(el)
  return { el, w, h }
}

/** A glint of light: a soft point with four rays (plain light, as the sunbeam is). */
export const glint = (parent, d = 26) => bit(parent, 'wn-glint', d)

/** A soft glow in a colour of hers ([r, g, b]), d across. */
export function glow(parent, colour, d, strength = 0.75) {
  const g = bit(parent, 'hv-glow', d)
  const [r, gg, b] = colour
  g.el.style.background = `radial-gradient(circle, rgba(${r},${gg},${b},${strength}) 0, rgba(${r},${gg},${b},${(strength * 0.4).toFixed(2)}) 34%, rgba(${r},${gg},${b},0) 70%)`
  return g
}

// Half of one arm of a six-armed snowflake, pointing up from the middle of its box: a stem with two side branches. Twelve of
// them, every other one turned over, make the flake; each shows the same strip of her painting, so the flake is a kaleidoscope
// of it. The clip is fixed; only the flake's transform moves.
const HALF_ARM = 'polygon(50% 50%, 50% 1%, 54% 4%, 54% 11%, 63% 5%, 66% 8%, 55% 19%, 55% 25%, 67% 17%, 70% 21%, 56% 33%, 56% 38%, 61% 42%, 55% 47%, 50% 50%)'

/**
 * A snowflake made of her painting, D across: a patch of it (centred on `patch`, fractions; `span` of its width) seen in
 * twelve slices round the middle, every other one turned over. { el, w, h, halves: [{ el, base }] } so the arms can grow
 * one by one; `base` is each half's own turn.
 */
export function flake(parent, p, patch, D, span = 0.13) {
  const el = document.createElement('i')
  el.className = 'wn-flake'; el.style.width = el.style.height = `${D}px`; el.style.opacity = '0'
  const S = D / span, Sh = S * (p.h / p.w), url = p.small || p.src
  const halves = []
  for (let a = 0; a < 6; a++) for (const turn of [1, -1]) {
    const h = document.createElement('i')
    h.className = 'wn-half'
    Object.assign(h.style, { backgroundImage: `url(${url})`, backgroundSize: `${S.toFixed(1)}px ${Sh.toFixed(1)}px`, backgroundPosition: `${(D / 2 - patch.x * S).toFixed(1)}px ${(D * 0.26 - patch.y * Sh).toFixed(1)}px`, clipPath: HALF_ARM })
    const base = `rotate(${a * 60}deg) scaleX(${turn})`
    h.style.transform = base
    el.appendChild(h)
    halves.push({ el: h, base, arm: a })
  }
  parent.appendChild(el)
  return { el, w: D, h: D, halves }
}

/** A copy of one window or lamp she painted (fractions of the painting, from findLights), with a soft edge: a small canvas. */
export function windowPiece(parent, bmp, light, crop) {
  const pad = 0.5, bw = light.w * (1 + pad * 2), bh = light.h * (1 + pad * 2)
  const sx = (light.x - bw / 2) * bmp.width, sy = (light.y - bh / 2) * bmp.height, sw = Math.max(2, bw * bmp.width), sh = Math.max(2, bh * bmp.height)
  const c = document.createElement('canvas'), K = 4
  c.width = Math.ceil(sw * K); c.height = Math.ceil(sh * K)
  const g = c.getContext('2d')
  g.drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height)
  g.globalCompositeOperation = 'destination-in'
  g.save(); g.translate(c.width / 2, c.height / 2); g.scale(c.width / 2, c.height / 2)
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.62, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore()
  const w = bw * crop.width, h = bh * crop.height
  c.className = 'hv-piece'; c.style.width = `${w}px`; c.style.height = `${h}px`; c.style.opacity = '0'
  parent.appendChild(c)
  return { el: c, w, h }
}

/** A needle of frost as a picture: her palest paint at `spot` (fractions) in a thin shape that fades at both ends. */
export function needleSprite(bmp, spot) {
  const c = document.createElement('canvas')
  c.width = 32; c.height = 8
  const g = c.getContext('2d'), sw = Math.max(4, bmp.width * 0.01) // a sliver small enough to be one paint
  g.drawImage(bmp, spot.x * bmp.width - sw / 2, spot.y * bmp.height - sw / 8, sw, sw / 4, 0, 0, 32, 8)
  g.globalCompositeOperation = 'destination-in'
  const gr = g.createLinearGradient(0, 0, 32, 0)
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gr; g.beginPath(); g.ellipse(16, 4, 15.5, 2.4, 0, 0, TAU); g.fill()
  return c
}

/** The palest paint in a painting's px (fractions) and its colour: where frost and ice's light are taken from. */
export function palest(px, y0 = 0, y1 = 1) {
  const { data, width: W, height: H } = px
  let best = -1, bi = 0
  for (let y = Math.floor(y0 * H); y < Math.min(H, Math.ceil(y1 * H)); y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, v = data[i] + data[i + 1] + data[i + 2] - (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2])) * 2
    if (v > best) { best = v; bi = y * W + x }
  }
  return { x: ((bi % W) + 0.5) / W, y: (Math.floor(bi / W) + 0.5) / H, colour: [data[bi * 4], data[bi * 4 + 1], data[bi * 4 + 2]] }
}

/**
 * The loop a show's subtle part runs on, on every screen: travellers come every so often (lingerGap, up to LINGER's most
 * for a sitting) while the app is in front, each stepping until its life is over; pieces that stay are kept until stop.
 */
export function travellers(style) {
  const timers = new Set(), live = [], keep = [], unhooks = []
  let raf = 0, last = 0, t = 0, count = 0, dead = false
  const later = (fn, s) => { const id = setTimeout(() => { timers.delete(id); if (!dead) fn() }, s * 1000); timers.add(id) }
  const loop = (stamp) => {
    raf = 0
    if (dead) return
    const dt = last ? Math.min(0.05, (stamp - last) / 1000) : 0
    last = stamp; t += dt
    for (let i = live.length - 1; i >= 0; i--) {
      const it = live[i], age = t - it.born
      if (age > it.life) { it.nodes.forEach((n) => n.el.remove()); live.splice(i, 1); continue }
      it.step(age, dt)
    }
    if (live.length) raf = requestAnimationFrame(loop)
    else last = 0
  }
  const add = (it) => { it.born = t; live.push(it); if (!raf) raf = requestAnimationFrame(loop) }
  const every = (spawn, first = 6) => {
    const tick = () => {
      if (count >= (LINGER[style] || {}).max) return
      if (document.visibilityState === 'visible' && spawn() !== false) count++
      later(tick, lingerGap(style))
    }
    later(tick, first)
  }
  return {
    later, add, every,
    keep: (n) => keep.push(n),
    unhook: (f) => unhooks.push(f),
    stop() { dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); unhooks.forEach((f) => f()); live.forEach((it) => it.nodes.forEach((n) => n.el.remove())); keep.forEach((n) => (n.el || n).remove()) },
  }
}

/**
 * A toy's loop: runs update(dt, t) while there is something moving, sleeps when it returns false, and wakes again on
 * wake(). The pieces stay where they were left. Returns { wake, stop }.
 */
export function idleLoop(update) {
  let raf = 0, last = 0, t = 0, dead = false
  const step = (stamp) => {
    raf = 0
    if (dead) return
    const dt = last ? Math.min(0.05, (stamp - last) / 1000) : 0
    last = stamp
    if (document.visibilityState === 'visible') t += dt
    if (update(dt, t) === false) { last = 0; return }
    raf = requestAnimationFrame(step)
  }
  return {
    wake() { if (!raf && !dead) raf = requestAnimationFrame(step) },
    stop() { dead = true; cancelAnimationFrame(raf) },
    now: () => t,
  }
}
