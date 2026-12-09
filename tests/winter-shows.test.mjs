import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getPlayable, setPlayable, clearPlayable, subscribe, touchOf } from '../src/lib/playable.js'
import { WINTER_STYLES, TOUCH } from '../src/lib/harvest.js'
import { LEAD_SECONDS, LINGER } from '../src/lib/leads.js'

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const SHOWS = ['globe', 'starlight', 'lamplight', 'cardinal', 'ice', 'frost', 'aurora']

test('only the painting a winter show has played on can be played with, and a touch lands where it was made', () => {
  let heard = 0
  const stop = subscribe(() => heard++)
  setPlayable({ slug: 'snowy', words: TOUCH.globe, hint: 1 })
  assert.deepEqual(getPlayable(), { slug: 'snowy', words: TOUCH.globe, hint: true })
  clearPlayable('another')
  assert.ok(getPlayable(), 'another painting cannot clear it')
  clearPlayable('snowy')
  assert.equal(getPlayable(), null)
  assert.equal(heard, 2); stop()
  const box = { left: 100, top: 50, width: 200, height: 100 }
  assert.deepEqual(touchOf('snowy', 'tap', box, 150, 75), { slug: 'snowy', kind: 'tap', fx: 0.25, fy: 0.25, dx: 0, dy: 0, speed: 0, first: false })
  assert.equal(touchOf('snowy', 'tap', box, 900, -40).fx, 1, 'kept inside the frame')
  assert.equal(touchOf('snowy', 'key', null, 0, 0).fy, 0.5, 'a key press lands in the middle')
})

test('every winter show has a lead, a linger, a way to play and words that say so', () => {
  for (const s of SHOWS) {
    assert.ok(WINTER_STYLES.includes(s), s)
    assert.ok(LEAD_SECONDS[s] > 0 && LINGER[s], s)
    assert.ok(TOUCH[s] && /^Tap/.test(TOUCH[s]), `${s} says how to play`)
    const src = read(`src/shell/winter/${s}.js`)
    for (const part of ['export function act', 'export function toy', 'export function lead', 'export const land', 'export const start']) assert.match(src, new RegExp(part), `${s}: ${part}`)
  }
})

test('the winter shows move by transform and opacity, never take a tap, stay under the tab bar in the painting and still under less motion', () => {
  for (const f of [...SHOWS, 'wkit', 'linger', 'shake', 'index']) {
    const src = read(`src/shell/winter/${f}.js`)
    assert.doesNotMatch(src, /matchMedia/, f); assert.doesNotMatch(src, /style\.(left|top) = /, f)
    assert.doesNotMatch(src, /style\.filter|filter:|blur\(/, f)
  }
  const css = read('src/shell/winter/winter.css'), styles = read('src/styles.css')
  assert.doesNotMatch(css, /filter:\s*blur/)
  assert.match(css, /\.wn-under \{[^}]*pointer-events: none/)
  assert.match(css, /html\[data-motion="less"\] \.wn-under \{ display: none; \}/)
  const under = Number(css.match(/\.wn-under \{[^}]*z-index: (\d+)/)[1]), tabs = Number(styles.match(/\n\.tabs \{[^}]*z-index: (\d+)/)[1])
  assert.ok(under < tabs, 'what is in the painting goes under the tab bar, as the painting does')
  // What is in the painting (its frame-sized box, and the bird with the patch over its place) is in that layer
  assert.match(read('src/shell/winter/wkit.js'), /under\(\)\.appendChild\(el\)/)
  assert.match(read('src/shell/winter/cardinal.js'), /cover\(under\(\), look, b, s\), bird = canvasOf\(under\(\)/)
})

test('a shake is felt only while the app is open and the painting in view, and the phone’s motion is never kept or sent', () => {
  const shake = read('src/shell/winter/shake.js'), show = read('src/shell/HarvestShow.jsx')
  assert.match(shake, /document\.visibilityState !== 'visible'/)
  assert.doesNotMatch(shake, /localStorage|sessionStorage|indexedDB|fetch\(|supabase|navigator\.sendBeacon/)
  assert.match(shake, /removeEventListener\('devicemotion'/)
  assert.match(show, /style === 'globe' \? onShake\(\(power\) => \{ const el = frame\(\); if \(el && inView\(el\)\)/)
  assert.match(show, /if \(style === 'globe' && d\.kind === 'tap'\) askMotion\(\)/, 'an iPhone is asked only from a tap')
})

test('the painting takes a tap only once its winter show has played, as a real button, and the gallery is still a link away', () => {
  const frame = read('src/parts/PaintingFrame.jsx'), card = read('src/parts/PaintingsCard.jsx')
  assert.match(frame, /useSyncExternalStore\(subscribe, getPlayable/)
  assert.match(frame, /<button[^>]*className="pf-touch"/)
  assert.match(frame, /aria-label=\{`\$\{/)
  assert.match(card, /touch=\{/)
  assert.match(card, /Laurie’s Gallery|Laurie's Gallery/)
})
