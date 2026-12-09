// ============================================
// winter.js -- what a winter painting's own pixels can tell its shows
// ============================================
// Beside a fire, a disc and a reflection (harvest.js, harvestFind.js), a winter painting is read for a night sky with the
// stars or moon she painted, warm windows or lamps glowing in a cold scene, a small red bird, and her snow: where it lies,
// which patches of the painting are lively enough to make a snowflake of, and the frost that grows across a pane. Everything
// is read from a small copy of the painting on the phone; what moves is always a copy of her pixels (a dab, a cut-out, a
// slice), over a painting that stays whole. Nothing is drawn or generated, and nothing leaves the phone.
// Also here: the sums the winter shows move by (a finch's bounding flight, a skater's figure eight, the loop round a frame)
// and the shake of a phone, read from its motion while the app is open and never kept.
// Pure, so tests run it in Node (tests/winter.test.mjs); src/shell/winter/ plays the shows.
import { hsv } from './harvest.js'
import { clusters, fillHoles, morph, piece } from './harvestFind.js'
import { seeded } from './scenes.js'

const round = (x) => Math.round(x * 10000) / 10000
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))

/** Each pixel's hue, saturation and value, once. */
function hsvOf({ data, width: W, height: H }) {
  const n = W * H, h = new Float32Array(n), s = new Float32Array(n), v = new Float32Array(n)
  for (let i = 0; i < n; i++) { const q = hsv(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]); h[i] = q[0]; s[i] = q[1]; v[i] = q[2] }
  return { h, s, v }
}

/** The mean of `arr` over a ring round a cluster's box (the box padded by `pad`, the box itself left out), and the share where `test` holds. */
function ring(arr, W, H, c, pad, test) {
  let sum = 0, n = 0, hit = 0
  for (let y = Math.max(0, c.y0 - pad); y <= Math.min(H - 1, c.y1 + pad); y++) for (let x = Math.max(0, c.x0 - pad); x <= Math.min(W - 1, c.x1 + pad); x++) {
    if (x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1) continue
    const i = y * W + x
    sum += arr[i]; n++
    if (test && test(i)) hit++
  }
  return { mean: n ? sum / n : 1, share: n ? hit / n : 0 }
}

const meanOver = (arr, idx) => { let s = 0; for (const i of idx) s += arr[i]; return idx.length ? s / idx.length : 0 }
const colourOf = ({ data }, idx) => { const c = [0, 0, 0]; for (const i of idx) { c[0] += data[i * 4]; c[1] += data[i * 4 + 1]; c[2] += data[i * 4 + 2] } return c.map((v) => Math.round(v / Math.max(1, idx.length))) }

// ---- A night sky ---------------------------------------------------------------------------------------

/** Each pixel's value less the mean value of the box of radius r round it (summed tables, so it is quick). */
function aboveLocal(v, W, H, r) {
  const S = new Float64Array((W + 1) * (H + 1))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S[(y + 1) * (W + 1) + x + 1] = v[y * W + x] + S[y * (W + 1) + x + 1] + S[(y + 1) * (W + 1) + x] - S[y * (W + 1) + x]
  const out = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(W, x + r + 1), y1 = Math.min(H, y + r + 1)
    out[y * W + x] = v[y * W + x] - (S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0))
  }
  return out
}

/**
 * The stars and moon she painted in a night sky, or null: the top of the painting mostly dark, and in it small specks
 * clearly brighter than the night round them (a star, however small the copy makes it), or one bright round shape (a
 * moon). Snow on the ground is too big to be a star, and a bright day has no dark sky. Read from the larger copy, so
 * small stars survive. { stars: [{ x, y, r, b }], moon: { x, y, r } | null } as fractions of the painting (r of its
 * width), the brightest stars first.
 */
export function findStars(px, { min = 5 } = {}) {
  const { width: W, height: H } = px, { s, v } = hsvOf(px)
  const top = Math.max(1, Math.floor(H * 0.45))
  let dark = 0
  for (let i = 0; i < W * top; i++) if (v[i] < 0.38) dark++
  if (dark / (W * top) < 0.45) return null
  // The moon: one bright round shape in the night
  const bright = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) if (v[i] > 0.72 && s[i] < 0.5) bright[i] = 1
  const moons = []
  for (const c of clusters(bright, W, H)) {
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1, a = c.n / (W * H)
    if (a < 0.0015 || a > 0.06 || c.n / (bw * bh) < 0.3 || bw / bh <= 0.45 || bw / bh >= 2.2 || c.cy > H * 0.6) continue
    if (ring(v, W, H, c, Math.max(2, Math.round(Math.max(bw, bh) * 0.6))).mean > 0.45) continue
    moons.push({ x: round(c.cx / W), y: round(c.cy / H), r: round(Math.max(bw, bh) / 2 / W), n: c.n, c })
  }
  const moon = moons.sort((a, b) => b.n - a.n)[0] || null
  // The stars: specks brighter than the night round them, however dim the copy has made them
  const lift = aboveLocal(v, W, H, Math.max(3, Math.round(W / 80)))
  const speck = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) if (v[i] > 0.42 && s[i] < 0.55 && lift[i] > 0.18) speck[i] = 1
  const stars = []
  for (const c of clusters(speck, W, H)) {
    if (c.cy > H * 0.75) continue
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1
    if (c.n / (W * H) > 0.0012 || bw > W * 0.045 || bh > H * 0.045) continue
    if (moon && c.cx >= moon.c.x0 - 2 && c.cx <= moon.c.x1 + 2 && c.cy >= moon.c.y0 - 2 && c.cy <= moon.c.y1 + 2) continue
    if (ring(v, W, H, c, Math.max(2, Math.round(Math.max(bw, bh) * 0.8))).mean > 0.45) continue // not in the night
    let b = 0
    for (const i of c.idx) b = Math.max(b, v[i])
    // A star has the night all round it: hardly anything near it is nearly as bright. A glowing sky beside a dark tree, or
    // the bright edge of her land against the night, is not a star
    if (ring(v, W, H, c, Math.max(3, Math.round(Math.max(bw, bh) * 1.2)), (i) => v[i] > b - 0.14).share > 0.12) continue
    stars.push({ x: round(c.cx / W), y: round(c.cy / H), r: round(Math.max(bw, bh, 1.5) / 2 / W), b: round(b) })
  }
  if (stars.length < min && !(moon && stars.length >= 2)) return null
  return { stars: stars.sort((a, b) => b.b - a.b).slice(0, 60), moon: moon && { x: moon.x, y: moon.y, r: moon.r } }
}

// ---- Warm lights in a cold scene ---------------------------------------------------------------------------

/**
 * Windows, lamps, lanterns or candles she painted glowing, or null: small patches of warm bright paint (yellow to amber)
 * clearly brighter than what is round them, in a painting that isn't golden all over. Two or more, or one with deep dark
 * round it (a lantern at night). [{ x, y, w, h, colour }] as fractions of the painting, the biggest first.
 */
export function findLights(px, { most = 14 } = {}) {
  const { width: W, height: H } = px, { h, s, v } = hsvOf(px)
  const warm = new Uint8Array(W * H)
  let all = 0
  for (let i = 0; i < W * H; i++) if (h[i] >= 24 && h[i] <= 62 && s[i] > 0.35 && v[i] > 0.72) { warm[i] = 1; all++ }
  if (all / (W * H) > 0.08) return null // a golden painting: its sun and sky, not windows
  const out = []
  for (const c of clusters(warm, W, H)) {
    const a = c.n / (W * H), bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1
    if (a < 0.00012 || a > 0.02 || bw / bh > 5 || bh / bw > 5) continue
    const lit = meanOver(v, c.idx), round_ = ring(v, W, H, c, Math.max(2, Math.round(Math.max(bw, bh) * 0.5)))
    if (round_.mean > lit - 0.22) continue // not glowing: no darker than it all round
    out.push({ x: round(c.cx / W), y: round(c.cy / H), w: round(bw / W), h: round(bh / H), colour: colourOf(px, c.idx), n: c.n, dark: round_.mean })
  }
  out.sort((a, b) => b.n - a.n)
  if (!out.length || (out.length === 1 && out[0].dark > 0.3)) return null
  return out.slice(0, most).map(({ x, y, w, h: hh, colour }) => ({ x, y, w, h: hh, colour }))
}

// ---- A small red bird --------------------------------------------------------------------------------------

/**
 * A small red bird she painted (a cardinal on a snowy branch), or null: one compact shape of strong red, not a box (a
 * barn), with little red round it, and not one of many alike (berries, ornaments): one bird, or a pair. Each is cut out
 * whole with a soft edge, a copy of her pixels. [{ cx, cy, w, h, piece }] as fractions of the painting; use the larger copy.
 */
export function findRedBird(px) {
  const { width: W, height: H } = px, { h, s, v } = hsvOf(px)
  const isRed = (i) => (h[i] <= 14 || h[i] >= 340) && s[i] > 0.5 && v[i] > 0.28
  let m = new Uint8Array(W * H), all = 0
  for (let i = 0; i < W * H; i++) if (isRed(i)) { m[i] = 1; all++ }
  if (all / (W * H) > 0.08) return null // a red painting, not a red bird in it
  m = morph(morph(m, W, H, true), W, H, false)
  const found = clusters(m, W, H).filter((c) => {
    const a = c.n / (W * H), bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1, fill = c.n / (bw * bh)
    if (a < 0.0006 || a > 0.04 || fill < 0.35 || fill > 0.88 || bw / bh < 0.4 || bw / bh > 2.6) return false
    return ring(v, W, H, c, Math.max(2, Math.round(Math.max(bw, bh) * 0.5)), isRed).share < 0.12
  }).sort((a, b) => b.n - a.n)
  if (!found.length) return null
  const alike = found.filter((c) => c.n > found[0].n * 0.45)
  if (alike.length >= 3) return null // berries or baubles, not a bird
  return alike.slice(0, 2).map((c) => {
    const pc = piece(px, c.idx.concat(birdParts(px, c)), 2)
    return { cx: round(c.cx / W), cy: round(c.cy / H), w: round((c.x1 - c.x0 + 1) / W), h: round((c.y1 - c.y0 + 1) / H), piece: pc, patch: coverShift(px, pc) }
  })
}

/**
 * The bird's own small parts that touch its red (an eye, a beak, a dark face, its painted edge): paint that clearly differs
 * from what is round the bird, touching the red and ending within a little of it. Paint that runs on past that (the branch
 * it sits on, the snow along it) is the painting's, never the bird's. Indices into the painting.
 */
function birdParts(px, c) {
  const { data, width: W } = px, H = px.height
  const reach = Math.max(2, Math.round(Math.max(c.x1 - c.x0 + 1, c.y1 - c.y0 + 1) * 0.3))
  const x0 = Math.max(0, c.x0 - reach - 2), y0 = Math.max(0, c.y0 - reach - 2), x1 = Math.min(W - 1, c.x1 + reach + 2), y1 = Math.min(H - 1, c.y1 + reach + 2)
  const w = x1 - x0 + 1, h = y1 - y0 + 1, at = (x, y) => (y0 + y) * W + x0 + x
  let red = new Uint8Array(w * h)
  for (const i of c.idx) red[(Math.floor(i / W) - y0) * w + (i % W) - x0] = 1
  let near = red
  for (let k = 0; k < reach; k++) near = morph(near, w, h, true)
  // What is round the bird: the middle colour of the paint just past its reach
  const outside = [[], [], []]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!near[y * w + x]) for (let ch = 0; ch < 3; ch++) outside[ch].push(data[at(x, y) * 4 + ch])
  if (outside[0].length < 8) return []
  const bg = outside.map((a) => a.sort((p, q) => p - q)[a.length >> 1])
  const differs = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = y * w + x, i = at(x, y) * 4
    if (near[j] && !red[j] && Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]) > 60) differs[j] = 1
  }
  const out = [], redN = c.idx.length
  for (const part of clusters(differs, w, h)) {
    if (part.n > redN * 0.6) continue
    let touches = false, runsOn = false
    for (const j of part.idx) {
      const x = j % w, y = (j - x) / w
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) { runsOn = true; continue }
        if (red[yy * w + xx]) touches = true
        if (!near[yy * w + xx]) runsOn = true
      }
      if (runsOn) break
    }
    if (touches && !runsOn) for (const j of part.idx) out.push(at(j % w, Math.floor(j / w)))
  }
  return out
}

/**
 * Where to take the patch of her painting that stands in for the bird while it is away: the shift, in the copy's pixels, to a
 * stretch beside it whose paint carries on best across the edge of the bird's place, and is calm inside. A sky changes from
 * top to bottom, so beside the bird usually wins. { dx, dy }, or null when nothing beside it fits in the painting. `extra`
 * is how far the patch reaches past the bird's shape, over its painted edge.
 */
export function coverShift(px, pc, extra = 2) {
  const { data, width: W, height: H } = px
  const P = (x, y, ch) => data[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4 + ch]
  const A = (x, y) => (x >= 0 && y >= 0 && x < pc.w && y < pc.h ? pc.rgba[(y * pc.w + x) * 4 + 3] : 0)
  const inside = [], edge = [], R = extra + 2
  for (let y = -R; y < pc.h + R; y++) for (let x = -R; x < pc.w + R; x++) {
    if (A(x, y) > 0) { inside.push([pc.x + x, pc.y + y]); continue }
    let d = 99
    for (let dy = -R; dy <= R && d > 1; dy++) for (let dx = -R; dx <= R; dx++) if (A(x + dx, y + dy) > 0) d = Math.min(d, Math.max(Math.abs(dx), Math.abs(dy)))
    if (d > extra && d <= R) edge.push([pc.x + x, pc.y + y])
  }
  if (!edge.length || !inside.length) return null
  const mean = [0, 1, 2].map((ch) => edge.reduce((a, [x, y]) => a + P(x, y, ch), 0) / edge.length)
  const diff = (x, y, q) => Math.abs(P(x, y, 0) - q[0]) + Math.abs(P(x, y, 1) - q[1]) + Math.abs(P(x, y, 2) - q[2])
  let best = null
  for (const f of [1.15, 1.6, 2.2]) for (const [ux, uy] of [[1, 0], [-1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const dx = Math.round(ux * pc.w * f), dy = Math.round(uy * pc.h * f)
    if (pc.x - R + dx < 0 || pc.y - R + dy < 0 || pc.x + pc.w + R + dx > W || pc.y + pc.h + R + dy > H) continue
    let seam = 0, calm = 0
    for (const [x, y] of edge) seam += diff(x + dx, y + dy, [P(x, y, 0), P(x, y, 1), P(x, y, 2)])
    for (let k = 0; k < inside.length; k += 2) calm += diff(inside[k][0] + dx, inside[k][1] + dy, mean)
    const score = seam / edge.length + (0.5 * calm) / Math.ceil(inside.length / 2)
    if (!best || score < best.score) best = { dx, dy, score }
  }
  return best && { dx: best.dx, dy: best.dy }
}

// ---- Her snow ------------------------------------------------------------------------------------------------

const snowy = (s, v) => v > 0.78 && s < 0.2

/** The share of a painting that is snow (pale, bright and nearly colourless). */
export function snowShare(px) {
  const { width: W, height: H } = px, { s, v } = hsvOf(px)
  let n = 0
  for (let i = 0; i < W * H; i++) if (snowy(s[i], v[i])) n++
  return n / (W * H)
}

/**
 * Places her snow lies (on drifts, roofs and branches), spread over the painting: the palest snow in each cell of a grid,
 * shuffled by `seed`; a painting with little snow gives its brightest paint instead. With `clean` (a share of the width),
 * only snow that is snow all round to that distance, so a copy of it there is snow and never a fleck of the tree beside it.
 * [{ x, y }] as fractions, at most `n`.
 */
export function snowSpots(px, { n = 60, seed = 1, grid = 12, clean = 0 } = {}) {
  const { width: W, height: H } = px, { s, v } = hsvOf(px)
  const r = Math.ceil(clean * W), S = new Uint32Array((W + 1) * (H + 1))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S[(y + 1) * (W + 1) + x + 1] = (snowy(s[y * W + x], v[y * W + x]) ? 1 : 0) + S[y * (W + 1) + x + 1] + S[(y + 1) * (W + 1) + x] - S[y * (W + 1) + x]
  const allSnow = (i) => {
    const x = i % W, y = (i - x) / W, x0 = x - r, y0 = y - r, x1 = x + r + 1, y1 = y + r + 1
    if (x0 < 0 || y0 < 0 || x1 > W || y1 > H) return false
    return S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0] === (x1 - x0) * (y1 - y0)
  }
  const pick = (ok) => {
    const out = []
    for (let gy = 0; gy < grid; gy++) for (let gx = 0; gx < grid; gx++) {
      let best = -1, bi = -1
      for (let y = Math.floor((gy * H) / grid); y < Math.floor(((gy + 1) * H) / grid); y++) for (let x = Math.floor((gx * W) / grid); x < Math.floor(((gx + 1) * W) / grid); x++) {
        const i = y * W + x, score = v[i] - s[i]
        if (ok(i) && score > best) { best = score; bi = i }
      }
      if (bi >= 0) out.push({ x: round(((bi % W) + 0.5) / W), y: round((Math.floor(bi / W) + 0.5) / H) })
    }
    return out
  }
  let spots = r ? pick(allSnow) : []
  if (spots.length < 12) spots = pick((i) => snowy(s[i], v[i]))
  if (spots.length < 12) spots = pick(() => true)
  const rand = seeded(seed)
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]] }
  return spots.slice(0, n)
}

/**
 * Lively patches of the painting to make snowflakes of: the cells of a grid where her colours vary most (a branch against
 * the sky, a barn's edge, a bird), never a flat field, so every flake shows something of hers. [{ x, y }] centres as
 * fractions, `n` of them chosen by `seed` from the cells at least a third as lively as the liveliest.
 */
export function flakePatches(px, { n = 6, seed = 1, grid = 10 } = {}) {
  const { data, width: W, height: H } = px, cells = []
  for (let gy = 1; gy < grid - 1; gy++) for (let gx = 1; gx < grid - 1; gx++) {
    const sum = [0, 0, 0], sq = [0, 0, 0]
    let k = 0
    for (let y = Math.floor((gy * H) / grid); y < Math.floor(((gy + 1) * H) / grid); y++) for (let x = Math.floor((gx * W) / grid); x < Math.floor(((gx + 1) * W) / grid); x++) {
      const i = (y * W + x) * 4
      for (let c = 0; c < 3; c++) { sum[c] += data[i + c]; sq[c] += data[i + c] * data[i + c] }
      k++
    }
    const vary = k ? [0, 1, 2].reduce((a, c) => a + sq[c] / k - (sum[c] / k) ** 2, 0) : 0
    cells.push({ x: round((gx + 0.5) / grid), y: round((gy + 0.5) / grid), vary })
  }
  cells.sort((a, b) => b.vary - a.vary)
  let lively = cells.filter((c) => c.vary >= cells[0].vary * 0.3)
  if (lively.length < n) lively = cells.slice(0, n)
  const r = seeded(seed + 101)
  for (let i = lively.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [lively[i], lively[j]] = [lively[j], lively[i]] }
  return lively.slice(0, n).map(({ x, y }) => ({ x, y }))
}

/**
 * Frost growing across a pane from its corners and edges, as ferns do on a cold window: [{ x, y, t, s }] in a unit square
 * (x, y from the top left), t when each crystal appears (0 to 1, the roots first and every branch after the stem it grows
 * from), s its size (bigger near the roots) and a the way it points (degrees). The same for a seed; at most `count`.
 * `roots` ([x, y, angle, length]) grows it from elsewhere: the top edge of the screen, say; `step` is how finely it grows.
 */
export function frostFerns(seed = 1, { count = 240, depth = 2, roots: given = null, step = 0.018 } = {}) {
  const r = seeded(seed + 7), pts = [], rad = (a) => (a * Math.PI) / 180
  const grow = (x, y, ang, len, t0, d) => {
    const steps = Math.max(3, Math.round(len / step))
    let px = x, py = y, a = ang
    for (let i = 1; i <= steps; i++) {
      a += (r() - 0.5) * 10
      px += Math.cos(rad(a)) * (len / steps); py += Math.sin(rad(a)) * (len / steps)
      const t = t0 + (i / steps) * len * 2.2
      if (px < -0.02 || py < -0.02 || px > 1.02 || py > 1.02) break
      pts.push({ x: px, y: py, t, s: (1 - d * 0.28) * (1 - (i / steps) * 0.45), d, a })
      if (d < depth && i % 2 === 0 && i < steps - 1) {
        const side = (i / 2) % 2 ? 1 : -1
        grow(px, py, a + side * (55 + r() * 12), len * (0.38 + r() * 0.14) * (1 - (i / steps) * 0.5), t, d + 1)
      }
    }
  }
  const roots = given || [[0, 0, 45], [1, 0, 135], [0, 1, -45], [1, 1, -135], [0.3 + r() * 0.4, 0, 90], [0, 0.3 + r() * 0.4, 0], [1, 0.3 + r() * 0.4, 180], [0.3 + r() * 0.4, 1, -90]]
  for (const [x, y, a, len] of roots) grow(x, y, a + (r() - 0.5) * 24, len || 0.2 + r() * 0.14, r() * 0.08, 0)
  const tMax = Math.max(...pts.map((p) => p.t)) || 1
  let out = pts.map((p) => ({ x: round(clamp(p.x)), y: round(clamp(p.y)), t: round(p.t / tMax), s: round(p.s), d: p.d, a: Math.round(p.a) }))
  if (out.length > count) { const all = out; out = Array.from({ length: count }, (_, i) => all[Math.floor((i * all.length) / count)]) }
  return out.sort((a, b) => a.t - b.t)
}

// ---- Her open sky ------------------------------------------------------------------------------------------

/** A softened copy of the colours (each pixel the mean of the three by three round it): brushwork and specks fade. */
function soften(data, W, H) {
  const out = new Float32Array(W * H * 3)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, n = 0
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue
      const i = (yy * W + xx) * 4
      r += data[i]; g += data[i + 1]; b += data[i + 2]; n++
    }
    const o = (y * W + x) * 3
    out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n
  }
  return out
}

/**
 * Her open sky, or null: the sky at the top of the painting, followed down from the top edge for as long as her paint
 * changes only gently (a gradient and soft brushwork are sky; specks inside it, snow or stars or a moon, are its own), to
 * where her land stands against it: hills, trees, roofs. A painting that is nearly all sky or hardly any, or whose sky has
 * no land under it, has none. { mask: 1 for sky in the copy's pixels, line: where her land starts in each column (a share of
 * the height), top: where her land rises highest (most columns' land starts below it), share, dark, colour }, all read
 * from her pixels, nothing guessed.
 */
export function findSky(px) {
  const { data, width: W, height: H } = px
  const sm = soften(data, W, H), rows = Math.max(2, Math.round(H * 0.04)), band = [0, 0, 0]
  for (let y = 0; y < rows; y++) for (let x = 0; x < W; x++) for (let ch = 0; ch < 3; ch++) band[ch] += sm[(y * W + x) * 3 + ch]
  for (let ch = 0; ch < 3; ch++) band[ch] /= rows * W
  const far = (i) => Math.abs(sm[i * 3] - band[0]) + Math.abs(sm[i * 3 + 1] - band[1]) + Math.abs(sm[i * 3 + 2] - band[2])
  const step = (i, j) => Math.abs(sm[i * 3] - sm[j * 3]) + Math.abs(sm[i * 3 + 1] - sm[j * 3 + 1]) + Math.abs(sm[i * 3 + 2] - sm[j * 3 + 2])
  // How sharply her paint changes across each pixel (two pixels apart, on the softened copy): a gradient or soft brushwork
  // hardly at all; the edge of a hill or a tree, however dark against a dark sky, clearly, all the way along it
  const edge = (i) => {
    const x = i % W, y = (i - x) / W, a = x > 0 ? i - 1 : i, b = x < W - 1 ? i + 1 : i, c = y > 0 ? i - W : i, d = y < H - 1 ? i + W : i
    return step(a, b) + step(c, d)
  }
  let sky = new Uint8Array(W * H)
  const stack = []
  for (let x = 0; x < W; x++) if (far(x) < 120 && edge(x) < 14) { sky[x] = 1; stack.push(x) }
  while (stack.length) {
    const i = stack.pop(), x = i % W
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
      if (j < 0 || j >= W * H || sky[j]) continue
      if (edge(j) < 14 && far(j) < 260) { sky[j] = 1; stack.push(j) }
    }
  }
  // Back over the edge's own band, wherever her paint there is still the sky's colour, so the line hugs her land
  const raw = (i, j) => Math.abs(data[i * 4] - data[j * 4]) + Math.abs(data[i * 4 + 1] - data[j * 4 + 1]) + Math.abs(data[i * 4 + 2] - data[j * 4 + 2])
  for (let k = 0; k < 3; k++) {
    const grown = sky.slice()
    for (let i = 0; i < W * H; i++) {
      if (sky[i]) continue
      const x = i % W
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && sky[j] && raw(i, j) < 20) { grown[i] = 1; break }
    }
    sky = grown
  }
  // Her stars and snowflakes are in the sky: the small shapes it closes round. A tree or a house it closes round (her snow
  // and sky can meet with no edge at all) stays her land
  const closed = fillHoles(sky, W, H), holes = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) holes[i] = closed[i] && !sky[i] ? 1 : 0
  for (const h of clusters(holes, W, H)) if (h.n <= W * H * 0.004) for (const i of h.idx) sky[i] = 1
  const line = new Float32Array(W)
  let n = 0
  for (let x = 0; x < W; x++) { let y = 0; while (y < H && sky[y * W + x]) y++; line[x] = round(y / H) }
  for (let i = 0; i < W * H; i++) n += sky[i]
  const share = n / (W * H), landed = line.filter((y) => y > 0.1 && y < 0.92).length / W
  if (share < 0.2 || share > 0.72 || landed < 0.6) return null
  const v = Math.max(band[0], band[1], band[2]) / 255
  const top = round([...line].sort((a, b) => a - b)[Math.floor(W * 0.2)])
  return { mask: sky, line, top, share: round(share), dark: v < 0.4, colour: band.map(Math.round) }
}

/** A colour from its hue, saturation and value (0 to 360, 0 to 1, 0 to 1). */
function rgbOf(h, s, v) {
  const f = (k) => { const q = (k + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(q, 4 - q, 1)))) }
  return [f(5), f(3), f(1)]
}

/**
 * The colours her northern lights take, from her own paint: the green to teal she used most strongly for the curtains'
 * lower edge, and her violet to blue for their tops, each as light (full brightness). A painting with none of a colour
 * gives the sky's own: a green and a violet. { low, high } as [r, g, b].
 */
export function auroraColours(px) {
  const { data, width: W, height: H } = px
  const heaviest = (lo, hi) => {
    const bins = new Float64Array(36), hues = new Float64Array(36)
    for (let i = 0; i < W * H; i += 2) {
      const [h, s, v] = hsv(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
      if (h < lo || h > hi || s < 0.2 || v < 0.1) continue
      const b = Math.floor(h / 10), w = s * s * (0.3 + v)
      bins[b] += w; hues[b] += h * w
    }
    let best = -1
    for (let b = 0; b < 36; b++) if (bins[b] > 0 && (best < 0 || bins[b] > bins[best])) best = b
    return best >= 0 && bins[best] > W * H * 0.0004 ? hues[best] / bins[best] : null
  }
  const g = heaviest(95, 195), vi = heaviest(235, 325)
  return { low: rgbOf(g == null ? 148 : g, 0.62, 1), high: rgbOf(vi == null ? 288 : vi, 0.5, 1) }
}

// ---- How the winter shows move --------------------------------------------------------------------------------

/**
 * A small bird's bounding flight, as finches and cardinals fly: a few quick wing beats that lift it, then wings folded in
 * a dip. At t seconds: { lift } (px up, about ±amp), { flap } (true while it beats its wings).
 */
export function bounding(t, { beat = 0.42, glide = 0.36, amp = 14 } = {}) {
  const cycle = beat + glide, u = ((t % cycle) + cycle) % cycle
  if (u < beat) return { lift: -amp + 2 * amp * Math.sin((u / beat) * Math.PI * 0.5), flap: true }
  const g = (u - beat) / glide
  return { lift: amp * Math.cos(g * Math.PI), flap: false }
}

/** A skater's figure eight round (cx, cy), a across and b high, at u (0 to 1 is once round): { x, y, ang } with its heading in degrees. */
export function figureEight(u, cx, cy, a, b) {
  const th = u * Math.PI * 2, at = (q) => ({ x: cx + a * Math.sin(q), y: cy + b * Math.sin(q) * Math.cos(q) })
  const p = at(th), q = at(th + 0.01)
  return { x: p.x, y: p.y, ang: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI }
}

/**
 * A loop round a frame W by H for a bird to fly, from its home (hx, hy) out over the top, round the far side, under the
 * bottom and home again: { x, y } at u (0 to 1), never more than `out` px outside the frame.
 */
export function loopRound(u, W, H, hx, hy, { out = 26 } = {}) {
  const cx = W / 2, cy = H / 2, rx = W / 2 + out * 0.6, ry = H / 2 + out * 0.6
  const a0 = Math.atan2(hy - cy, hx - cx), th = a0 - u * Math.PI * 2 // anticlockwise on the screen: up and over first
  const blend = Math.min(1, Math.sin(Math.PI * clamp(u)) * 3) // leaves home, and comes back to it
  const ox = cx + Math.cos(th) * rx, oy = cy + Math.sin(th) * ry
  return { x: hx + (ox - hx) * blend, y: hy + (oy - hy) * blend }
}

/** Points sorted by how near they are to (x, y), each with its distance d (in the same units). */
export const byDistance = (pts, x, y) => pts.map((p) => ({ ...p, d: Math.hypot(p.x - x, p.y - y) })).sort((a, b) => a.d - b.d)

/**
 * One ray of a curtain of northern lights at time t (seconds): where it sways (dx, a share of the curtain's width), how far
 * its foot rises and falls (dy, a share of its height), how tall it reaches (k) and how bright it is (o). Slow folds travel
 * along the curtain, brighter where the rays crowd together, and every ray shimmers on its own; `drift` moves the folds
 * along (a swipe). The same for the same arguments.
 */
export function curtain(i, N, t, drift = 0) {
  const u = N > 1 ? i / (N - 1) : 0.5, T = Math.PI * 2, fold = T * u * 1.3 + t * 0.35 + drift, ripple = T * u * 3.1 - t * 0.6
  // Seen from below, a curtain folds back and forth: where it turns, its rays crowd together edge on and blaze, tall and
  // bright; where it lies open to us, they thin out, dim and short
  const turn = Math.abs(1 + 0.06 * T * 1.3 * Math.cos(fold) + 0.018 * T * 3.1 * Math.cos(ripple))
  const blaze = Math.min(1, Math.max(0, (1 / Math.max(0.3, turn) - 0.55) / 1.6))
  return { u, dx: 0.06 * Math.sin(fold) + 0.018 * Math.sin(ripple),
    dy: 0.07 * Math.sin(T * u * 0.9 + t * 0.5 + drift * 0.7) + 0.03 * Math.sin(T * u * 2.3 - t * 0.8),
    k: 0.5 + 0.38 * blaze + 0.1 * (0.5 + 0.5 * Math.sin(T * u * 1.7 - t * 0.9 + i * 0.37)),
    o: (0.3 + 0.7 * blaze) * (0.72 + 0.28 * Math.sin(T * u * 2.2 + t * 0.7)) * (0.86 + 0.14 * Math.sin(t * 6.3 + i * 2.1)), blaze }
}
export const surge = (x, from, age, { speed = 260, width = 30, fade = 1.6 } = {}) => (age < 0 ? 0 : Math.exp(-(((Math.abs(x - from) - speed * age) / width) ** 2)) * Math.exp(-age / fade))

// ---- A shake of the phone ----------------------------------------------------------------------------------------

/**
 * Reads a phone's motion (accelerationIncludingGravity, m/s²) for a shake: what stays (gravity, a slow tilt) is followed
 * slowly and set aside; a shake is three strong swings back and forth within `within` seconds. Walking, a tap or setting the
 * phone down is not. feed(a, t) gives the shake's strength (0.3 to 1) when one is felt, else 0, and rests a moment after.
 * Nothing is kept: each reading is forgotten once it has been looked at.
 */
export function shakeMeter({ threshold = 11, swings = 3, within = 0.7, rest = 0.6 } = {}) {
  let mean = null, peaks = [], fired = -9
  return (a, t) => {
    if (!a || a.x == null || a.y == null || a.z == null) return 0
    if (!mean) { mean = { x: a.x, y: a.y, z: a.z }; return 0 }
    const d = { x: a.x - mean.x, y: a.y - mean.y, z: a.z - mean.z }
    mean.x += d.x * 0.06; mean.y += d.y * 0.06; mean.z += d.z * 0.06
    const k = ['x', 'y', 'z'].reduce((m, q) => (Math.abs(d[q]) > Math.abs(d[m]) ? q : m), 'x'), val = d[k]
    if (Math.abs(val) > threshold) {
      const last = peaks[peaks.length - 1], sign = Math.sign(val)
      if (!last || last.sign !== sign) peaks.push({ t, sign, mag: Math.abs(val) })
      else if (Math.abs(val) > last.mag) last.mag = Math.abs(val)
    }
    peaks = peaks.filter((p) => t - p.t <= within)
    if (peaks.length >= swings && t - fired > rest) {
      const mag = Math.max(...peaks.map((p) => p.mag))
      fired = t; peaks = []
      return round(clamp(0.3 + (mag - threshold) / 25, 0.3, 1))
    }
    return 0
  }
}
