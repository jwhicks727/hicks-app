// The northern lights, for an open sky she painted over her land. A ribbon of light in her own colours (her greens and
// violets, as light: src/lib/winter.js, auroraColours) unfurls down the page, rippling, flecks of her snow falling under it
// and the page following. At the painting dusk falls, and curtains of light open out across her sky from where the ribbon
// landed, rippling and shimmering there behind her own hills and trees: a copy of her land, cut along her skyline from her
// own pixels (findSky), stands in front of the light, so her painting is whole and untouched beneath it all. Her snow glows
// with them, a surge of light runs along them, and then they fade and morning comes back. Afterwards a tap wakes them again,
// a surge running out both ways from where it lands; a swipe sways them along. All day a faint ribbon of them shimmers along
// the top of the screen now and then.
import { auroraColours, curtain, snowSpots, surge } from '../../lib/winter.js'
import { hsv } from '../../lib/harvest.js'
import { smooth } from '../../lib/leads.js'
import { clipPathOf } from '../../lib/shapes.js'
import { frameGeometry, boxOf, clamp, ease, stage } from '../harvest/kit.js'
import { dab, pagePoint, place, show } from '../harvest/pieces.js'
import { at, bit, frameWrap, idleLoop } from './wkit.js'

const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const NIGHT = 'rgb(16,24,58)' // the dusk's own colour (winter.css, .wn-veil), for her land as night falls on it

/** A ray of light: its foot at (x, base), reaching up k of its height; transforms and opacity only. */
function ray(n, x, base, k, op) {
  n.el.style.opacity = clamp(op).toFixed(3)
  n.el.style.transform = `translate3d(${(x - n.w / 2).toFixed(1)}px, ${(base - n.h).toFixed(1)}px, 0) scaleY(${k.toFixed(3)})`
}

/** The rays of a curtain in a parent: brightest at the foot in her green, fading up into her violet. */
function rays(parent, N, w, h, { low, high }, upper = false) {
  const bg = upper
    ? `radial-gradient(ellipse 50% 100% at 50% 100%, ${rgba(high, 0.5)} 0%, ${rgba(high, 0.24)} 32%, ${rgba(high, 0)} 100%)`
    : `radial-gradient(ellipse 50% 100% at 50% 100%, ${rgba(low, 0.92)} 0%, ${rgba(low, 0.5)} 15%, ${rgba(low, 0.22)} 34%, ${rgba(high, 0.2)} 58%, ${rgba(high, 0)} 100%)`
  return Array.from({ length: N }, () => { const n = bit(parent, 'wn-ray', w, h); n.el.style.background = bg; return n })
}

/**
 * A canvas the painting's size from a mask the copy's size (1 where it shows), filled with a colour or with her pixels; with
 * fade, strongest at the share fade.from of the height and dimming to fade.to at the foot.
 */
function cutOut(parent, look, crop, p, keep, fill, hiRes, fade = null) {
  const mw = look.px480.width, mh = look.px480.height
  const m = document.createElement('canvas'); m.width = mw; m.height = mh
  const md = new ImageData(mw, mh)
  for (let i = 0; i < mw * mh; i++) if (keep(i)) md.data[i * 4 + 3] = 255
  m.getContext('2d').putImageData(md, 0, 0)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const cw = hiRes ? Math.max(1, Math.round(Math.min(crop.width * dpr, look.bmp.width))) : mw, ch = hiRes ? Math.max(1, Math.round((cw * crop.height) / crop.width)) : mh
  const c = document.createElement('canvas'); c.width = cw; c.height = ch
  const g = c.getContext('2d')
  if (fill) { g.fillStyle = fill; g.fillRect(0, 0, cw, ch) } else g.drawImage(look.bmp, 0, 0, cw, ch)
  g.globalCompositeOperation = 'destination-in'
  g.drawImage(m, 0, 0, cw, ch)
  if (fade) {
    const down = g.createLinearGradient(0, ch * fade.from, 0, ch)
    down.addColorStop(0, '#000'); down.addColorStop(1, `rgba(0,0,0,${fade.to})`)
    g.fillStyle = down; g.fillRect(0, 0, cw, ch)
  }
  c.className = 'wn-cut'; c.style.width = `${crop.width}px`; c.style.height = `${crop.height}px`; c.style.opacity = '0'
  const clip = clipPathOf(p.shape)
  if (clip) c.style.clipPath = clip // a round or many-sided canvas shows only what she painted
  parent.appendChild(c)
  return { el: c, w: crop.width, h: crop.height }
}

/** Where the curtain hangs in the frame: its foot at her highest land, reaching up nearly to the top of the frame. */
function hang(crop, sky) {
  const base = crop.top + crop.height * sky.top * 1.02, H0 = (base - Math.max(0, crop.top)) * 0.94
  return { base, H0 }
}

/**
 * A copy of the part of her sky in view, down to her highest land (the tips of her trees in it, as she painted them), its edges
 * soft: the piece of night the lead carries down the page, which settles exactly over her sky as it lands. Over a painting by
 * day it carries the dusk on it. { el, w, h, cx, cy } with its middle as a share of the painting.
 */
function skyPiece(layer, look, crop, W, H) {
  const sky = look.sky, bmp = look.bmp
  const fx0 = clamp(-crop.left / crop.width), fx1 = clamp((W - crop.left) / crop.width), fy0 = clamp(-crop.top / crop.height)
  const fy1 = Math.min(clamp((H - crop.top) / crop.height), Math.max(fy0 + 0.08, sky.top * 1.02))
  const w = Math.max(1, (fx1 - fx0) * crop.width), h = Math.max(1, (fy1 - fy0) * crop.height)
  const dpr = Math.min(2, window.devicePixelRatio || 1), cw = Math.max(1, Math.round(Math.min(w * dpr, bmp.width * (fx1 - fx0)))), ch = Math.max(1, Math.round((cw * h) / w))
  const c = document.createElement('canvas'); c.width = cw; c.height = ch
  const g = c.getContext('2d')
  g.drawImage(bmp, fx0 * bmp.width, fy0 * bmp.height, (fx1 - fx0) * bmp.width, (fy1 - fy0) * bmp.height, 0, 0, cw, ch)
  g.globalCompositeOperation = 'destination-in'
  g.save(); g.translate(cw / 2, ch / 2); g.scale(cw / 2, ch / 2) // a soft oval: a glimpse of her night, no corners
  const soft = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  soft.addColorStop(0, '#000'); soft.addColorStop(0.5, '#000'); soft.addColorStop(0.72, 'rgba(0,0,0,.7)'); soft.addColorStop(0.88, 'rgba(0,0,0,.25)'); soft.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = soft; g.fillRect(-2, -2, 4, 4); g.restore()
  if (!sky.dark) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(16,24,58,0.74)'; g.fillRect(0, 0, cw, ch) }
  c.className = 'wn-aura'; c.style.width = `${w}px`; c.style.height = `${h}px`; c.style.opacity = '0'
  layer.appendChild(c)
  return { el: c, w, h, cx: (fx0 + fx1) / 2, cy: (fy0 + fy1) / 2 }
}

/**
 * The northern lights in the frame: dusk, the curtains, the glow along their foot, her land in front of them (a copy of her
 * own pixels, and the dusk on it) and her snow catching their light. dusk(v), wake(t, u), level(v), pulse(t, x), sway(t, x, dx),
 * update(dt, t) → whether anything is still moving, remove().
 */
function makeLights({ el, p, look }) {
  const geo = frameGeometry(el, p), { W, H, crop } = geo, sky = look.sky, colours = auroraColours(look.px)
  const { base, H0 } = hang(crop, sky)
  if (H0 < 36) return null // too little of her sky in view for the lights
  const wrap = frameWrap(W, H)
  const veil = bit(wrap.el, 'wn-veil', W, H)
  const aura = bit(wrap.el, 'wn-aura', W * 1.2, H0 * 0.9)
  aura.el.style.background = `radial-gradient(ellipse 50% 50% at 50% 50%, ${rgba(colours.low, 0.34)}, ${rgba(colours.low, 0.12)} 45%, ${rgba(colours.low, 0)} 70%)`
  const N = 56, N2 = 24, x0 = -40, x1 = W + 40, span = x1 - x0
  const upper = rays(wrap.el, N2, (span / N2) * 2.6, H0 * 1.1, colours, true)
  const main = rays(wrap.el, N, (span / N) * 2.4, H0, colours)
  const mw = look.px480.width, mh = look.px480.height, m = sky.mask
  const isLand = (i) => { const x = i % mw; return !m[i] || (x > 0 && !m[i - 1]) || (x < mw - 1 && !m[i + 1]) || (i >= mw && !m[i - mw]) || (i < mw * (mh - 1) && !m[i + mw]) }
  const d = look.px480.data, below = Math.floor(sky.top * mh) * mw
  const snowy = (i) => { const [, s, v] = hsv(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); return v > 0.7 && s < 0.25 && (isLand(i) || i >= below) }
  const land = cutOut(wrap.el, look, crop, p, isLand, null, true) // her land, her own pixels, in front of the light
  const shade = cutOut(wrap.el, look, crop, p, isLand, NIGHT, false) // the dusk on her land
  const shine = cutOut(wrap.el, look, crop, p, snowy, rgba(colours.low, 1), false, { from: sky.top, to: 0.3 }) // her snow, catching the light (most nearest it)
  const mid = { x: crop.left + crop.width / 2, y: crop.top + crop.height / 2 }
  let veilOp = 0, veilWant = 0, lvl = 0, lvlWant = 0, drift = 0, opened = null
  const pulses = [], pushes = []
  return {
    el, W, H, base, H0,
    dusk(v) { veilWant = v },
    level(v) { lvlWant = v },
    wake(t, u = 0.5) { if (!opened || lvl < 0.05) opened = { t0: t, u } },
    pulse(t, x) { pulses.push({ t, x }) },
    sway(t, x, dx) { drift += (dx / W) * 2.6; pushes.push({ t, x, a: clamp(dx, -40, 40) * 0.7 }) },
    update(dt, t) {
      const r = boxOf(el)
      if (!r) return false
      wrap.follow(r)
      veilOp += (veilWant - veilOp) * Math.min(1, dt * 1.6)
      lvl += (lvlWant - lvl) * Math.min(1, dt * (lvlWant > lvl ? 1.5 : 0.9))
      for (let k = pulses.length - 1; k >= 0; k--) if (t - pulses[k].t > 5) pulses.splice(k, 1)
      for (let k = pushes.length - 1; k >= 0; k--) if (t - pushes[k].t > 4) pushes.splice(k, 1)
      const on = (u) => (opened ? ease(clamp((t - opened.t0) * 1.1 - Math.abs(u - opened.u) * 1.6)) : 0)
      const boostAt = (x) => pulses.reduce((a, q) => a + surge(x, q.x, t - q.t), 0)
      const pushAt = (x) => pushes.reduce((a, q) => a + q.a * Math.exp(-(((x - q.x) / 80) ** 2)) * Math.exp(-(t - q.t) / 1.1), 0)
      let sum = 0
      main.forEach((n, i) => {
        const c = curtain(i, N, t, drift), x = x0 + c.u * span + c.dx * span, b = boostAt(x), a = on(c.u) * lvl
        sum += a * c.o
        ray(n, x + pushAt(x), base + c.dy * H0, Math.min(1.25, c.k + b * 0.45), a * Math.min(1, c.o + b * 0.6))
      })
      upper.forEach((n, i) => {
        const c = curtain(i + 7, N2 + 14, t * 0.7 + 3, drift * 0.6), x = x0 + (i / (N2 - 1)) * span + c.dx * span, b = boostAt(x)
        ray(n, x + pushAt(x) * 0.6, base - H0 * 0.22 + c.dy * H0, c.k, on(i / (N2 - 1)) * lvl * (c.o * 0.6 + b * 0.3))
      })
      const glowing = sum / N
      at(veil, W / 2, H / 2, { op: veilOp })
      at(aura, W / 2, base - H0 * 0.12, { op: glowing * 1.4 })
      const showing = veilOp > 0.005 || lvl > 0.005
      at(land, mid.x, mid.y, { op: showing ? 1 : 0 })
      at(shade, mid.x, mid.y, { op: veilOp * 0.66 })
      at(shine, mid.x, mid.y, { op: glowing * 0.85 })
      return showing || Math.abs(veilWant - veilOp) > 0.01 || Math.abs(lvlWant - lvl) > 0.01 || pulses.length > 0
    },
    remove() { wrap.remove() },
  }
}

/** Dusk falls; the lights open out from where the ribbon landed, ripple, surge, fade; morning comes back. */
export function act(ctx) {
  const lights = makeLights(ctx)
  if (!lights) { if (ctx.onDone) ctx.onDone(); return () => {} }
  const { W } = lights
  let done = false, surged = 0
  lights.dusk(0.8); lights.level(1); lights.wake(0.25, 0.5)
  const stop = stage((dt, t) => {
    if (surged === 0 && t > 4.4) { surged = 1; lights.pulse(t, W * 0.5) }
    if (surged === 1 && t > 6.6) { surged = 2; lights.pulse(t, W * (0.2 + Math.random() * 0.6)) }
    if (t > 8.8) lights.level(0)
    if (t > 9.6) lights.dusk(0)
    const going = lights.update(dt, t)
    if ((t > 10 && !going) || t > 16) { if (!done) { done = true; if (ctx.onDone) ctx.onDone() } lights.remove(); return false }
    return true
  })
  return () => { stop(); lights.remove() }
}

/** Afterwards: a tap wakes the lights (dusk falls) with a surge from where it lands; a swipe sways them; morning after a quiet while. */
export function toy(ctx) {
  let lights = null, last = -99
  const loop = idleLoop((dt, t) => {
    if (!lights) return false
    if (t - last > 8) { lights.level(0); lights.dusk(0) }
    return lights.update(dt, t)
  })
  const ready = () => {
    const el = ctx.frame()
    if (!el) return null
    if (!lights || lights.el !== el || lights.W !== el.clientWidth || lights.H !== el.clientHeight) { if (lights) lights.remove(); lights = makeLights({ ...ctx, el }) }
    return lights
  }
  return {
    touch(ev) {
      const l = ready()
      if (!l) return
      const now = loop.now(), x = ev.fx * l.W
      last = now
      l.dusk(0.76); l.level(1); l.wake(now, ev.fx)
      if (ev.kind === 'swipe') l.sway(now, x, ev.dx)
      else l.pulse(now, x)
      loop.wake()
    },
    stop() { loop.stop(); if (lights) lights.remove() },
  }
}

/** Where its lead lands: the middle of her sky, at the foot of the curtain. */
export const land = (el, p, look) => pagePoint(el, p, 0.5, look.sky.top)
export const start = 0.5

/** The lead: a ribbon of the lights unfurls down the page, rippling and narrowing to her sky, flecks of her snow under it. */
export function lead(env) {
  const { layer, look, el, p, vw, S } = env
  if (!look.sky || !look.bmp) return null
  const colours = auroraColours(look.px), geo = frameGeometry(el, p), crop = geo.crop, end = hang(crop, look.sky)
  const N = 40, h = 150, w = (vw / N) * 2.6
  // The ribbon unfurls in a piece of her own night sky, which settles over her sky exactly as it lands
  const night = skyPiece(layer, look, crop, geo.W, geo.H), sx = (vw * 1.2) / night.w, sy = (h * 1.5) / night.h
  const ribbon = rays(layer, N, w, h, colours)
  const flecks = snowSpots(look.px, { n: 16, seed: 5, clean: 0.02 }).map((s, k) => ({ n: dab(layer, look.bmp, s.x, s.y, 14, 4 + (k % 3) * 2), fx: Math.random(), dy: 30 + Math.random() * 200, k }))
  env.nodes.push(night, ...ribbon, ...flecks.map((f) => f.n))
  const yAt = (u, E) => S.y + (E.y - S.y) * u
  return {
    update(t, dt, now, E) {
      const u = smooth(t), y = yAt(u, E) - window.scrollY, over = ease(clamp(u * 1.2)) // over her painting a little before it lands
      const half = vw * 0.62 + (Math.min(geo.W || crop.width, crop.width) * 0.42 - vw * 0.62) * over, cx = vw / 2 + (E.x - vw / 2) * over
      const late = ease(clamp((u - 0.6) / 0.25)), foot = y + (E.y - window.scrollY - y) * late // on her skyline as it settles
      const tall = 1 + ((Math.max(end.H0, 40) / h) - 1) * Math.max(u, late), on = clamp(t * 7)
      // It settles onto her sky itself (where the painting is now), not onto the ribbon, a little before the ribbon lands
      const e = clamp(u * 1.2) ** 2, kx = sx + (1 - sx) * e, ky = sy + (1 - sy) * e
      const nx = cx + (E.x + (night.cx - 0.5) * crop.width - cx) * e
      const ny = y - night.h * ky * 0.4 + (E.y - window.scrollY + (night.cy - look.sky.top) * crop.height - (y - night.h * ky * 0.4)) * e
      at(night, nx, ny, { op: on * (1 - ease(clamp((u - 0.9) / 0.1))), kx, ky })
      ribbon.forEach((n, i) => {
        const c = curtain(i, N, now * 1.4)
        ray(n, cx + (c.u - 0.5) * 2 * half + c.dx * 2 * half, foot + c.dy * h * (2.2 - u) * (1 - late * 0.6), c.k * tall, on * c.o)
      })
      for (const f of flecks) {
        const fall = (now * 22 + f.dy) % 230, x = cx + (f.fx - 0.5) * 2 * half + Math.sin(now * 1.3 + f.k) * 8
        show(f.n, on * (1 - fall / 230) * 0.9 * (1 - u * 0.6)); place(f.n, x, y + window.scrollY + 10 + fall)
      }
    },
    leadY: (t, E) => yAt(smooth(t), E),
  }
}

/** All day: now and then a faint ribbon of the lights shimmers along the top of the screen, and fades. */
export function linger(api, { look }) {
  if (!look.sky) return
  const colours = auroraColours(look.px)
  api.every(() => {
    const vw = window.innerWidth, N = 22, h = 74, ribbon = rays(api.layer, N, (vw / N) * 2.6, h, colours), from = Math.random() < 0.5 ? 0 : 1
    api.add({
      nodes: ribbon, life: 10,
      step: (a) => {
        const fade = 1 - ease(clamp((a - 7.5) / 2.5))
        ribbon.forEach((n, i) => {
          const c = curtain(i, N, a + 11), opened = ease(clamp(a * 0.7 - Math.abs(c.u - from) * 1.4 + 0.2))
          ray(n, c.u * vw + c.dx * vw, 64 + c.dy * h, c.k, opened * fade * c.o * 0.32)
        })
      },
    })
  }, 16)
}
