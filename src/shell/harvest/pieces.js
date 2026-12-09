// The pieces every show's parts are made of, and where they go: a soft round dab of her painting, a cut-out as a canvas,
// a point in her painting on the page, and a piece placed at a page point. Copies of her pixels; transforms and opacity only.
import { cropFor } from '../../lib/paintings.js'
import { clamp } from './kit.js'

/** A point in her painting (fractions of it) on the page, through the frame's crop. */
export function pagePoint(el, p, fx, fy) {
  const r = el.getBoundingClientRect(), c = cropFor(p, el.clientWidth, el.clientHeight, p.focus)
  return { x: r.left + c.left + fx * c.width, y: r.top + window.scrollY + c.top + fy * c.height }
}
export const frameAt = (el, fx, fy) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width * fx, y: r.top + window.scrollY + r.height * fy } }

/** A piece at a page point: translate to the screen, then turn; transforms only. */
export function place(node, x, y, q = {}) {
  node.el.style.transform = `translate3d(${(x - node.w / 2).toFixed(1)}px, ${(y - window.scrollY - node.h / 2).toFixed(1)}px, 0) rotate(${(q.rot || 0).toFixed(1)}deg) rotateX(${(q.tilt || 0).toFixed(1)}deg) rotateY(${(q.yaw || 0).toFixed(1)}deg) scale(${(q.k == null ? 1 : q.k).toFixed(3)})`
}
export const show = (node, op) => { node.el.style.opacity = clamp(op).toFixed(3) }

/** A soft round piece of the painting (its water, its flame), as a small canvas: her pixels under a round soft edge. */
export function dab(layer, bmp, fx, fy, size, d) {
  const c = document.createElement('canvas'), S = 40
  c.width = c.height = S
  const g = c.getContext('2d')
  g.drawImage(bmp, fx * bmp.width - size / 2, fy * bmp.height - size / 2, size, size, 0, 0, S, S)
  g.globalCompositeOperation = 'destination-in'
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gr; g.fillRect(0, 0, S, S)
  c.className = 'hv-piece'; c.style.width = c.style.height = `${d}px`; c.style.opacity = '0'
  layer.appendChild(c)
  return { el: c, w: d, h: d }
}
export const canvasOf = (layer, pc, s) => {
  const c = document.createElement('canvas'); c.width = pc.w; c.height = pc.h
  c.getContext('2d').putImageData(new ImageData(pc.rgba, pc.w, pc.h), 0, 0)
  c.className = 'hv-piece'; c.style.width = `${pc.w * s}px`; c.style.height = `${pc.h * s}px`; c.style.opacity = '0'
  layer.appendChild(c)
  return { el: c, w: pc.w * s, h: pc.h * s }
}

