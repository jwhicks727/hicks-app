// ============================================
// playable.js -- which painting on Home can be played with now, and what a tap does
// ============================================
// Winter's shows can be played with once they have played (decisions log, 2026-12-09): the season's show says so here
// ({ slug, words, hint }), and Home's painting frame (src/parts/PaintingFrame.jsx) turns a tap, a swipe or a key on the
// painting into a "hicks:touch" event for the show. Nothing else takes a tap: the show's own layers never do.
// Pure, so tests run it in Node.

let state = null
const subs = new Set()

/** What can be played with now: { slug, words, hint } or null. */
export const getPlayable = () => state

/** Say what can be played with (or null for nothing). */
export function setPlayable(next) {
  state = next ? { slug: next.slug, words: next.words, hint: Boolean(next.hint) } : null
  subs.forEach((f) => f())
}

/** Nothing can be played with any more (only if it was this painting, when one is named). */
export function clearPlayable(slug) { if (state && (!slug || state.slug === slug)) setPlayable(null) }

/** Hear about changes; returns the way to stop. */
export const subscribe = (f) => { subs.add(f); return () => { subs.delete(f) } }

/**
 * A touch on the painting as the show hears it, from where it landed in the frame's box: { slug, kind, fx, fy, dx, dy,
 * speed, first }, fx and fy as fractions of the frame (a key press lands in the middle).
 */
export function touchOf(slug, kind, box, x, y, extra = {}) {
  const fx = box && box.width ? Math.min(1, Math.max(0, (x - box.left) / box.width)) : 0.5
  const fy = box && box.height ? Math.min(1, Math.max(0, (y - box.top) / box.height)) : 0.5
  return { slug, kind, fx, fy, dx: 0, dy: 0, speed: 0, first: false, ...extra }
}
