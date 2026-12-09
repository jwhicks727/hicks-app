import test from 'node:test'
import assert from 'node:assert/strict'
import { findStars, findLights, findRedBird, snowShare, snowSpots, flakePatches, frostFerns, bounding, figureEight, loopRound, byDistance, shakeMeter, findSky, auroraColours, curtain, surge } from '../src/lib/winter.js'
import { hsv } from '../src/lib/harvest.js'
import { styleFor, STYLES, WHAT, TOUCH, WINTER_STYLES, WINTRY } from '../src/lib/harvest.js'

// Made-up paintings only: Laurie's are private and never come into the repository
const px = (W, H, fn) => { const data = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) data.set([...fn(x, y), 255], (y * W + x) * 4); return { data, width: W, height: H } }
const noise = (x, y) => { const t = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return t - Math.floor(t) }
const SNOW = [236, 238, 244], NIGHT = [20, 28, 62], BARK = [62, 46, 36]

test('a night sky is found with the stars and the moon she painted, and a day or a field of snow is not one', () => {
  const stars = [[12, 10], [30, 22], [52, 8], [70, 30], [95, 14], [110, 40], [140, 12], [150, 34], [20, 50], [60, 55]]
  const night = px(160, 120, (x, y) => {
    if (Math.hypot(x - 122, y - 26) < 8) return [246, 240, 214]
    if (stars.some(([sx, sy]) => Math.abs(x - sx) <= 0 && Math.abs(y - sy) <= 0)) return [252, 250, 236]
    return y < 72 ? NIGHT.map((v) => v + noise(x, y) * 10) : SNOW
  })
  const f = findStars(night)
  assert.ok(f, 'found')
  assert.ok(f.stars.length >= 8, `${f.stars.length} stars`)
  assert.ok(f.stars.every((s) => s.y < 0.6), 'all in the sky, none in the snow')
  assert.ok(f.moon && Math.abs(f.moon.x - 122 / 160) < 0.03 && Math.abs(f.moon.y - 26 / 120) < 0.04, JSON.stringify(f.moon))
  assert.equal(findStars(px(160, 120, (x, y) => (y < 72 ? [150, 190, 232] : SNOW))), null, 'a day sky')
  assert.equal(findStars(px(160, 120, () => SNOW)), null, 'only snow')
  assert.equal(findStars(px(160, 120, (x, y) => (y < 72 ? NIGHT : SNOW))), null, 'a dark sky with nothing in it')
  // Bright snowy hills against the night, their crest ragged from a rough copy: the crest is not stars
  const crest = px(160, 120, (x, y) => (y > 64 + 6 * Math.sin(x / 11) + (noise(x, 3) > 0.7 ? -1 : 0) ? SNOW : NIGHT.map((v) => v + noise(x, y) * 8)))
  const cs = findStars(crest)
  assert.ok(!cs || cs.stars.every((q) => q.y < 0.45), `no stars along the crest: ${JSON.stringify(cs && cs.stars.slice(0, 3))}`)
  // A dusk sky glowing low down, with dark pines standing in it: the glow beside a pine is not a star
  const dusk = px(160, 120, (x, y) => (y > 90 ? SNOW : x % 26 < 5 && y > 40 + (x % 26) * 2 ? [20, 40, 34] : [22 + y * 0.6, 30 + y * 0.3, 70 + y * 0.6]))
  const ds = findStars(dusk)
  assert.ok(!ds || ds.stars.length === 0, `none beside the pines: ${JSON.stringify(ds && ds.stars.slice(0, 3))}`)
  // A faint star, a dab of grey-gold only a little brighter than the night round it, is still one of her stars
  const faint = px(160, 120, (x, y) => (stars.some(([sx, sy]) => x === sx && y === sy) ? (x === 70 ? [150, 148, 132] : [252, 250, 236]) : y < 72 ? NIGHT.map((v) => v + noise(x, y) * 10) : SNOW))
  assert.ok(findStars(faint).stars.some((s) => Math.abs(s.x - 70.5 / 160) < 0.01 && Math.abs(s.y - 30.5 / 120) < 0.01), 'the faint one too')
})

test('lit windows glow warm against a cold dusk; a golden painting and pale windows in snow are not lights', () => {
  const wins = [[30, 70], [44, 70], [90, 66], [104, 66], [130, 74]]
  const village = px(160, 120, (x, y) => {
    if (wins.some(([wx, wy]) => x >= wx && x < wx + 4 && y >= wy && y < wy + 5)) return [252, 212, 96]
    if ((x > 22 && x < 56 && y > 60 && y < 86) || (x > 84 && x < 116 && y > 58 && y < 84) || (x > 124 && x < 140 && y > 66 && y < 86)) return [74, 48, 38]
    return y < 60 ? [38, 52, 96] : SNOW
  })
  const l = findLights(village)
  assert.ok(l && l.length === 5, JSON.stringify(l))
  assert.ok(l.every((w) => w.colour[0] > 230 && w.colour[2] < 130), 'with each one’s own warm colour')
  assert.equal(findLights(px(160, 120, () => [240, 192, 44])), null, 'a golden painting')
  assert.equal(findLights(px(160, 120, (x, y) => (wins.some(([wx, wy]) => x >= wx && x < wx + 4 && y >= wy && y < wy + 5) ? [250, 224, 130] : SNOW))), null, 'pale yellow on snow is not glowing')
  const lantern = px(160, 120, (x, y) => (Math.hypot(x - 80, y - 70) < 3 ? [250, 196, 80] : [16, 18, 30]))
  assert.equal(findLights(lantern).length, 1, 'one lantern in deep dark is enough')
})

test('a small red bird is cut whole from her pixels, a pair too, but not a barn or a branch of berries', () => {
  const bird = (cx, cy) => (x, y) => ((x - cx) / 9) ** 2 + ((y - cy) / 6) ** 2 < 1
  const branch = (x, y) => Math.abs(y - (60 + x * 0.1)) < 2
  const card = px(160, 120, (x, y) => (bird(70, 52)(x, y) ? [196 + noise(x, y) * 20, 28, 36] : branch(x, y) ? BARK : SNOW))
  const b = findRedBird(card)
  assert.ok(b && b.length === 1, JSON.stringify(b && b.length))
  assert.ok(Math.abs(b[0].cx - 70 / 160) < 0.02 && Math.abs(b[0].cy - 52 / 120) < 0.03)
  const pc = b[0].piece, mid = ((pc.h >> 1) * pc.w + (pc.w >> 1)) * 4
  assert.equal(pc.rgba.length, pc.w * pc.h * 4)
  assert.equal(pc.rgba[mid + 3], 255, 'solid in the middle'); assert.ok(pc.rgba[mid] > 180 && pc.rgba[mid + 1] < 60, 'her red, untouched')
  assert.equal(findRedBird(px(160, 120, (x, y) => (bird(40, 40)(x, y) || bird(110, 70)(x, y) ? [200, 30, 34] : SNOW))).length, 2, 'a pair')
  assert.equal(findRedBird(px(160, 120, (x, y) => (x > 40 && x < 110 && y > 30 && y < 90 ? [180, 34, 30] : SNOW))), null, 'a barn')
  const berries = [[30, 30], [44, 36], [58, 30], [72, 40], [86, 32], [100, 38]]
  assert.equal(findRedBird(px(160, 120, (x, y) => (berries.some(([bx, by]) => Math.hypot(x - bx, y - by) < 4) ? [200, 26, 40] : SNOW))), null, 'berries')
  assert.equal(findRedBird(px(160, 120, () => SNOW)), null)
})

test('the bird is cut with its own eye and beak but never the branch it sits on, and its place is covered from beside it', () => {
  // A sky lighter towards the ground, a branch under the bird, the bird's black eye at the edge of its head and an orange beak
  const sky = (x, y) => [150 + y, 180 + y * 0.6, 220 + y * 0.2]
  const body = (x, y) => ((x - 70) / 12) ** 2 + ((y - 56) / 7) ** 2 < 1 || Math.hypot(x - 80, y - 47) < 5.5
  const eye = (x, y) => Math.hypot(x - 84, y - 46) < 2.2, beak = (x, y) => x >= 85 && x <= 90 && Math.abs(y - 47) <= (90 - x) * 0.4
  const onBranch = (x, y) => Math.abs(y - (64 + (x - 70) * 0.08)) < 2
  const card = px(160, 120, (x, y) => (eye(x, y) ? [24, 20, 22] : beak(x, y) ? [236, 140, 60] : body(x, y) ? [192, 28, 36] : onBranch(x, y) ? BARK : sky(x, y)))
  const [b] = findRedBird(card)
  const pc = b.piece, alpha = (x, y) => pc.rgba[((y - pc.y) * pc.w + (x - pc.x)) * 4 + 3]
  assert.equal(alpha(84, 46), 255, 'its eye goes with it')
  assert.equal(alpha(88, 47), 255, 'its beak goes with it')
  assert.ok(pc.x + pc.w - 1 >= 90, 'the whole beak is in the cut')
  for (const x of [pc.x + 1, pc.x + pc.w - 2]) {
    const y = Math.round(64 + (x - 70) * 0.08)
    if (y >= pc.y && y < pc.y + pc.h) assert.equal(alpha(x, y), 0, `the branch at ${x} stays in her painting`)
  }
  assert.ok(b.patch && b.patch.dy === 0 && b.patch.dx !== 0, `a sky that changes top to bottom is matched beside the bird: ${JSON.stringify(b.patch)}`)
  const across = px(160, 120, (x, y) => (body(x, y) ? [192, 28, 36] : [120 + x * 0.8, 170, 210]))
  const [c] = findRedBird(across)
  assert.ok(c.patch && c.patch.dx === 0, `paint that changes left to right is matched above or below: ${JSON.stringify(c.patch)}`)
})

test('her open sky is followed down to where her land stands against it, with her flakes and stars in it; no land, no sky', () => {
  // Snowy hills under a sky lighter towards them, snowflakes falling in the sky
  const hill = (x) => 50 + Math.abs(Math.sin(x / 9)) * 14
  const flakes = [[20, 12], [44, 30], [80, 20], [100, 40], [64, 8]]
  const day = px(120, 96, (x, y) => (y > hill(x) ? SNOW : flakes.some(([fx, fy]) => Math.hypot(x - fx, y - fy) < 1.6) ? [250, 252, 255] : [150 + 0.6 * y, 186 + 0.4 * y, 222 + 0.2 * y]))
  const s = findSky(day)
  assert.ok(s, 'found')
  for (const x of [0, 9, 30, 61, 119]) assert.ok(Math.abs(s.line[x] * 96 - Math.ceil(hill(x) + 0.0001)) <= 2.5, `the land at ${x}: ${s.line[x] * 96} against ${hill(x)}`)
  assert.ok(flakes.every(([fx, fy]) => s.mask[fy * 120 + fx] === 1), 'her flakes are in the sky')
  assert.equal(s.dark, false)
  // A night over dark hills, with stars
  const night = px(120, 96, (x, y) => (y > 60 + (x % 30) / 3 ? [24, 34, 30] : flakes.some(([fx, fy]) => fx === x && fy === y) ? [252, 250, 236] : NIGHT))
  const n = findSky(night)
  assert.ok(n && n.dark && Math.abs(n.line[15] * 96 - 66) <= 2, JSON.stringify(n && { dark: n.dark, line: n.line[15] * 96 }))
  // White on white: her sky meets her snow with no edge, and pines stand in it; the pines stay her land
  const pines = [16, 40, 64, 88, 112], inPine = (x, y) => pines.some((cx) => y > 34 && y < 70 && Math.abs(x - cx) < (y - 34) * 0.3)
  const white = px(120, 96, (x, y) => (inPine(x, y) ? [24, 52, 40] : y > 80 ? BARK : [170 + y * 0.7, 200 + y * 0.4, 230 + y * 0.15]))
  const w = findSky(white)
  assert.ok(w, 'found')
  assert.ok(pines.every((cx) => w.mask[60 * 120 + cx] === 0), 'every pine is her land, not sky')
  assert.ok(w.top * 96 > 34 && w.top * 96 < 50, `her land rises highest in the pines’ upper part: ${w.top * 96}`)
  assert.equal(findSky(px(120, 96, (x, y) => [150 + 0.6 * y, 186 + 0.4 * y, 222 + 0.2 * y])), null, 'all sky, no land')
  assert.equal(findSky(px(120, 96, (x, y) => (y < 8 ? [150, 186, 222] : BARK))), null, 'hardly any sky')
  assert.equal(findSky(px(120, 96, (x, y) => [150 + y, 186 + y * 0.55, 222 + y * 0.23])), null, 'a sky that runs into the snow with no edge')
})

test('her northern lights take her own greens and violets, as light, or the sky’s own when she used none', () => {
  const teal = [30, 110, 104], violet = [96, 70, 130]
  const c = auroraColours(px(80, 60, (x, y) => (x < 20 ? teal : x < 30 ? violet : SNOW)))
  const [hl, sl, vl] = hsv(...c.low), [hh, , vh] = hsv(...c.high)
  assert.ok(Math.abs(hl - hsv(...teal)[0]) < 8 && vl === 1 && sl > 0.5, `her teal, lit: ${c.low}`)
  assert.ok(Math.abs(hh - hsv(...violet)[0]) < 8 && vh === 1, `her violet, lit: ${c.high}`)
  const none = auroraColours(px(80, 60, () => SNOW))
  assert.ok(Math.abs(hsv(...none.low)[0] - 148) < 3 && Math.abs(hsv(...none.high)[0] - 288) < 3, 'the sky’s own green and violet')
})

test('a curtain of northern lights sways, folds and shimmers within itself, and a surge runs out from where it was woken', () => {
  let tall = 0, short = 0
  for (let t = 0; t < 30; t += 0.37) for (let i = 0; i < 40; i += 3) {
    const r = curtain(i, 40, t, t * 0.1)
    assert.ok(Math.abs(r.dx) <= 0.079 && Math.abs(r.dy) <= 0.101, 'it sways only a little')
    assert.ok(r.k >= 0.5 && r.k <= 0.98 && r.o >= 0 && r.o <= 1, `${r.k} ${r.o}`)
    if (r.blaze > 0.6) { tall++; assert.ok(r.k > 0.72, 'where it folds its rays reach high') } else if (r.blaze < 0.1) short++
  }
  assert.ok(tall > 20 && short > 20, `it blazes where it folds and lies dim where it opens: ${tall} ${short}`)
  assert.deepEqual(curtain(5, 40, 3.2, 1), curtain(5, 40, 3.2, 1), 'the same on every phone')
  assert.notDeepEqual(curtain(5, 40, 3.2, 0).dx, curtain(5, 40, 3.2, 1).dx, 'a swipe moves the folds')
  assert.ok(surge(100, 100, 0) > 0.99 && surge(100, 100, -0.1) === 0, 'it starts where the tap landed')
  assert.ok(surge(100 + 260, 100, 1) > surge(100, 100, 1) && surge(100 - 260, 100, 1) > 0.5, 'and runs out both ways')
  assert.ok(surge(360, 100, 6) < 0.03, 'and fades')
})

test('her snow is measured and its places found, spread out and the same for a seed', () => {
  const half = px(120, 120, (x, y) => (y > 60 ? SNOW : [70, 100, 60]))
  assert.ok(Math.abs(snowShare(half) - 0.49) < 0.03)
  const spots = snowSpots(half, { n: 40, seed: 3 })
  assert.ok(spots.length >= 30 && spots.every((s) => s.y > 0.5), 'all on the snow')
  assert.deepEqual(snowSpots(half, { n: 40, seed: 3 }), spots, 'the same for a seed')
  assert.ok(snowSpots(px(120, 120, () => [70, 100, 60]), { n: 20 }).length === 20, 'no snow: her brightest paint instead')
  // Snow with dark trees standing in it: clean spots keep clear of the trees, so a copy there is only snow
  const trees = px(120, 120, (x, y) => (y > 40 && (x % 20 < 4) ? [30, 70, 50] : SNOW))
  const clean = snowSpots(trees, { n: 60, seed: 3, clean: 0.03 })
  assert.ok(clean.length >= 12, `${clean.length}`)
  assert.ok(clean.every((q) => { const x = Math.floor(q.x * 120), y = Math.floor(q.y * 120); return y <= 40 - 4 || (x % 20 >= 4 + 4 && x % 20 <= 19 - 4) }), 'clear of every tree')
})

test('snowflakes are made from the liveliest patches of the painting, never a flat field', () => {
  const p = px(120, 120, (x, y) => (x > 60 && y < 60 ? ((x >> 2) + (y >> 2)) % 2 ? [200, 40, 40] : [30, 60, 140] : [210, 214, 220]))
  const patches = flakePatches(p, { n: 6, seed: 2 })
  assert.equal(patches.length, 6)
  assert.ok(patches.filter((q) => q.x > 0.5 && q.y < 0.5).length >= 5, JSON.stringify(patches))
})

test('frost grows from the corners and edges inward, every branch after its stem, the same for a seed', () => {
  const f = frostFerns(4)
  assert.ok(f.length > 120 && f.length <= 240, `${f.length}`)
  assert.deepEqual(frostFerns(4), f)
  assert.ok(f.every((q) => q.x >= 0 && q.x <= 1 && q.y >= 0 && q.y <= 1 && q.t >= 0 && q.t <= 1 && q.s > 0))
  for (let i = 1; i < f.length; i++) assert.ok(f[i].t >= f[i - 1].t, 'in the order it appears')
  const edge = (q) => Math.min(q.x, q.y, 1 - q.x, 1 - q.y)
  const early = f.filter((q) => q.t < 0.12), late = f.filter((q) => q.t > 0.7)
  assert.ok(early.length && early.every((q) => edge(q) < 0.16), 'it starts at the edges')
  assert.ok(late.reduce((a, q) => a + edge(q), 0) / late.length > early.reduce((a, q) => a + edge(q), 0) / early.length, 'and reaches in')
})

test('a finch bounds, a skater makes eights, a bird loops round the frame and comes home', () => {
  for (let t = 0; t < 3; t += 0.05) { const b = bounding(t); assert.ok(Math.abs(b.lift) <= 14.001) }
  assert.equal(bounding(0.1).flap, true); assert.equal(bounding(0.6).flap, false)
  const a = figureEight(0, 100, 50, 60, 30), b = figureEight(0.5, 100, 50, 60, 30), c = figureEight(0.25, 100, 50, 60, 30)
  assert.ok(Math.abs(a.x - 100) < 1e-6 && Math.abs(b.x - 100) < 1e-6 && Math.abs(c.x - 160) < 1e-6)
  for (let u = 0; u <= 1; u += 0.02) { const q = figureEight(u, 100, 50, 60, 30); assert.ok(Math.abs(q.y - 50) <= 15.001) }
  const home = loopRound(0, 300, 200, 90, 120), back = loopRound(1, 300, 200, 90, 120), mid = loopRound(0.5, 300, 200, 90, 120)
  assert.ok(Math.hypot(home.x - 90, home.y - 120) < 1 && Math.hypot(back.x - 90, back.y - 120) < 1, 'from home, and home again')
  assert.ok(Math.hypot(mid.x - 90, mid.y - 120) > 100, 'far round the frame half way')
  for (let u = 0; u <= 1; u += 0.02) { const q = loopRound(u, 300, 200, 90, 120); assert.ok(q.x > -27 && q.x < 327 && q.y > -27 && q.y < 227) }
  assert.deepEqual(byDistance([{ x: 5, y: 5 }, { x: 1, y: 1 }], 0, 0).map((q) => q.x), [1, 5])
})

test('a shake of the phone is three strong swings; holding it, walking or a tap is not', () => {
  const run = (fn, secs = 2) => { const feel = shakeMeter(); let n = 0; for (let t = 0; t < secs; t += 1 / 60) if (feel(fn(t), t) > 0) n++; return n }
  assert.equal(run(() => ({ x: 0.1, y: 9.8, z: 0.2 })), 0, 'held still')
  assert.equal(run((t) => ({ x: 3 * Math.sin(t * 2 * Math.PI * 2), y: 9.8 + 2.5 * Math.sin(t * 4 * Math.PI * 2), z: 0 }), 4), 0, 'walking')
  assert.equal(run((t) => ({ x: Math.abs(t - 1) < 0.02 ? 25 : 0, y: 9.8, z: 0 })), 0, 'a tap')
  const shakes = run((t) => ({ x: t > 0.5 && t < 1.5 ? 20 * Math.sin(t * 2 * Math.PI * 5) : 0, y: 9.8, z: 0 }))
  assert.ok(shakes >= 1 && shakes <= 2, `${shakes} shakes felt in a second of shaking, resting between`)
  const feel = shakeMeter(); let strength = 0
  for (let t = 0; t < 1; t += 1 / 60) strength = Math.max(strength, feel({ x: 34 * Math.sin(t * 2 * Math.PI * 5), y: 9.8, z: 0 }, t))
  assert.ok(strength > 0.7 && strength <= 1, 'a hard shake is a strong one')
})

test('in winter (and Advent and Christmas) a painting gets winter’s shows, read from it; other seasons are unchanged', () => {
  const d = '2027-01-12'
  for (const season of WINTRY) {
    assert.equal(styleFor({ lights: [{}], stars: {}, fire: {} }, 'a', d, season), 'lamplight')
    assert.equal(styleFor({ stars: {}, fire: {} }, 'a', d, season), 'starlight')
    assert.equal(styleFor({ fire: {}, bird: [{}] }, 'a', d, season), 'embers')
    assert.equal(styleFor({ bird: [{}], mirror: {} }, 'a', d, season), 'cardinal')
    assert.equal(styleFor({ mirror: {}, disc: {} }, 'a', d, season), 'ice')
    assert.equal(styleFor({ disc: {} }, 'a', d, season), 'wheel')
    assert.equal(styleFor({ sky: { dark: true }, mirror: null }, 'a', d, season), 'aurora', 'an empty dark sky over her land: the northern lights')
    assert.equal(styleFor({ way: {}, gold: 0.5, fruit: 4 }, 'a', d, season) === 'globe' || styleFor({ way: {}, gold: 0.5, fruit: 4 }, 'a', d, season) === 'frost', true, 'no leaves in winter')
  }
  const seen = new Set(['a', 'bb', 'ccc', 'dddd', 'snowy-barn'].flatMap((slug) => ['2027-01-12', '2027-01-14'].map((day) => styleFor({}, slug, day, 'winter'))))
  assert.deepEqual([...seen].sort(), ['frost', 'globe'], 'a snow globe or frost for the rest')
  const open = new Set(['a', 'bb', 'ccc', 'dddd', 'snowy-barn'].flatMap((slug) => ['2027-01-12', '2027-01-14', '2027-01-16'].map((day) => styleFor({ sky: { dark: false } }, slug, day, 'winter'))))
  assert.deepEqual([...open].sort(), ['aurora', 'frost', 'globe'], 'an open sky over her land can have the northern lights in turn')
  assert.ok(['wind', 'beam', 'whirl', 'garland'].includes(styleFor({ sky: { dark: true } }, 'a', '2026-11-24', 'thanksgiving')), 'never outside winter')
  assert.equal(styleFor({}, 'a', d, 'winter'), styleFor({}, 'a', d, 'winter'), 'the same on every phone')
  assert.ok(['wind', 'beam', 'whirl', 'garland'].includes(styleFor({ stars: {}, lights: [{}] }, 'a', '2026-11-24', 'thanksgiving')), 'autumn never gets winter’s')
  assert.deepEqual(Object.keys(WHAT).sort(), [...STYLES].sort())
  assert.deepEqual(Object.keys(TOUCH).sort(), [...WINTER_STYLES].sort(), 'every winter show says what a tap does')
})
