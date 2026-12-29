// The tab bar stays at the bottom of the screen when an iPhone's keyboard leaves the page shifted
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dockDrop, holdTabBar, keyboardUp, takesTyping } from '../src/lib/tabDock.js'

const full = { typing: false, offsetTop: 0, height: 844, scale: 1, innerHeight: 844 }

test('only a real shift left behind is made up', () => {
  assert.equal(dockDrop(full), 0)
  assert.equal(dockDrop({ ...full, offsetTop: 300 }), 300)
  assert.equal(dockDrop({ ...full, offsetTop: 300, typing: true }), 0)
  assert.equal(dockDrop({ ...full, offsetTop: 300, scale: 1.5 }), 0)
  assert.equal(dockDrop({ ...full, offsetTop: 24, height: 820 }), 0, 'still level with the bottom')
  assert.equal(dockDrop({ ...full, offsetTop: -40 }), 0, 'a pull at the top')
})

test('the keyboard is up only when someone is typing and the screen is short', () => {
  assert.equal(keyboardUp({ ...full, typing: true, height: 500 }), true)
  assert.equal(keyboardUp({ ...full, typing: true }), false)
  assert.equal(keyboardUp({ ...full, height: 500 }), false, 'stuck short after the keyboard: the bar must show')
  assert.equal(takesTyping({ tagName: 'INPUT', type: 'text' }), true)
  assert.equal(takesTyping({ tagName: 'INPUT', type: 'checkbox' }), false)
  assert.equal(takesTyping({ tagName: 'BODY' }), false)
})

function phone({ healsOnNudge }) {
  const props = {}, classes = new Set(), timers = [], on = {}
  const listen = (n, f) => { (on[n] ||= []).push(f) }
  const vv = { offsetTop: 0, height: 844, scale: 1, addEventListener: listen }
  const body = { tagName: 'BODY' }
  const doc = { activeElement: body, addEventListener: listen, documentElement: { style: { setProperty: (k, v) => { props[k] = v }, removeProperty: (k) => { delete props[k] } }, classList: { toggle: (c, yes) => (yes ? classes.add(c) : classes.delete(c)) } } }
  const win = { visualViewport: vv, document: doc, innerHeight: 844, scrollY: 200, addEventListener: listen, setTimeout: (f) => timers.push(f), clearTimeout: () => { timers.length = 0 }, requestAnimationFrame: (f) => f(),
    scrollTo: ({ top }) => { win.scrollY = top; if (healsOnNudge) vv.offsetTop = 0 } }
  holdTabBar(win)
  return { win, vv, doc, body, props, classes, fire: (n) => on[n].forEach((f) => f()), rest: () => { const f = timers.pop(); if (f) f() } }
}

for (const healsOnNudge of [true, false]) {
  test(`after the keyboard the bar is back at the bottom (${healsOnNudge ? 'the nudge is enough' : 'the shift stays, and is made up'})`, () => {
    const p = phone({ healsOnNudge })
    p.doc.activeElement = { tagName: 'TEXTAREA' }; p.vv.height = 500; p.vv.offsetTop = 300
    p.fire('resize'); p.rest()
    assert.ok(p.classes.has('keyboard-up'))
    assert.equal(p.props['--dock-drop'], undefined)
    p.doc.activeElement = p.body; p.vv.height = 844 // the field is taken away, no focusout
    p.fire('resize')
    assert.ok(!p.classes.has('keyboard-up'))
    p.rest()
    assert.equal(p.win.scrollY, 200, 'the page is where it was')
    assert.equal(p.props['--dock-drop'], healsOnNudge ? undefined : '300px')
    p.vv.offsetTop = 0; p.fire('scroll')
    assert.equal(p.props['--dock-drop'], undefined, 'let go at once when iOS puts it right')
  })
}

test('the bar follows the drop, the page padding does not', () => {
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')
  assert.match(css, /--tab-bottom: calc\(var\(--tab-rest\) - var\(--dock-drop, 0px\)\)/)
  assert.match(css, /\.tabs \{ position: fixed;[^}]*bottom: var\(--tab-bottom\)/)
  assert.doesNotMatch(css, /padding:[^;]*--tab-bottom/)
  assert.match(readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8'), /^holdTabBar\(\)$/m)
})
