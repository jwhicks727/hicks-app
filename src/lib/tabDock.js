// ============================================
// tabDock.js -- the tab bar stays at the bottom of the screen
// ============================================
// On an iPhone the keyboard slides the visible part of the page (the visual
// viewport) up the page, and iOS 26 can leave it there once the keyboard has
// gone (WebKit bug 297779): everything fixed to the bottom, the tab bar first,
// is then drawn partway up the screen. So:
// - while the keyboard is up the tab bar steps aside (html.keyboard-up);
// - once it has gone, the page is moved a pixel and back, which makes iOS lay
//   the screen out again;
// - whatever is still out of place is measured and made up (--dock-drop, taken
//   off --tab-bottom in styles.css, so all that floats above the bar follows).
// Started once, in main.jsx.

const KEYBOARD = 120 // px: shorter than any keyboard, taller than a browser's own bars
const SETTLED = 250 // ms with nothing moving before anything is measured
const NOT_TYPED = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'])

/** Whether an element brings the keyboard up. */
export function takesTyping(el) {
  if (!el || !el.tagName) return false
  if (el.isContentEditable) return true
  const tag = el.tagName.toLowerCase()
  return tag === 'textarea' || (tag === 'input' && !NOT_TYPED.has(el.type))
}

/** The keyboard is up: someone is in a field, and much less of the page shows than there is room for. */
export function keyboardUp({ typing, height, scale = 1, innerHeight }) {
  return Boolean(typing) && Math.abs(scale - 1) < 0.01 && innerHeight - height > KEYBOARD
}

/** How far above the bottom of the screen a fixed bar is drawn, in px: 0 when all is well, while typing, or zoomed in. */
export function dockDrop({ typing, offsetTop, height, scale = 1, innerHeight }) {
  if (typing || Math.abs(scale - 1) >= 0.01) return 0
  const gap = Math.round(offsetTop + height - innerHeight)
  return gap > 1 ? Math.min(gap, Math.round(innerHeight * 0.6)) : 0
}

export function holdTabBar(win = window) {
  const vv = win.visualViewport, doc = win.document, root = doc.documentElement
  if (!vv) return
  let timer = 0, drop = 0, typed = false
  const read = () => ({ typing: takesTyping(doc.activeElement), offsetTop: vv.offsetTop, height: vv.height, scale: vv.scale, innerHeight: win.innerHeight })
  const setDrop = (px) => {
    if (px === drop) return
    drop = px
    if (px) root.style.setProperty('--dock-drop', `${px}px`)
    else root.style.removeProperty('--dock-drop')
  }
  // A pixel and back, unless someone has begun to scroll in between
  const nudge = (then) => {
    const y = win.scrollY, to = y > 0 ? y - 1 : 1
    win.scrollTo({ top: to, left: 0, behavior: 'instant' })
    win.requestAnimationFrame(() => {
      if (Math.abs(win.scrollY - to) < 0.6) win.scrollTo({ top: y, left: 0, behavior: 'instant' })
      win.requestAnimationFrame(then)
    })
  }
  const settle = () => {
    const now = read()
    if (now.typing) return
    if (typed || dockDrop(now) > drop) { typed = false; nudge(() => setDrop(dockDrop(read()))) } else setDrop(dockDrop(now))
  }
  const look = () => {
    const now = read()
    if (now.typing) typed = true
    root.classList.toggle('keyboard-up', keyboardUp(now))
    // Back in place by itself: let go at once, so the bar is never pushed off the screen
    const px = dockDrop(now)
    if (px < drop) setDrop(px)
    win.clearTimeout(timer)
    timer = win.setTimeout(settle, SETTLED)
  }
  for (const name of ['resize', 'scroll']) vv.addEventListener(name, look)
  for (const name of ['scroll', 'resize', 'pageshow', 'hicks:navigate', 'popstate']) win.addEventListener(name, look, { passive: true })
  // A field taken off the page while it's in use sends no focusout on an iPhone: the resize above catches that
  for (const name of ['focusin', 'focusout', 'visibilitychange']) doc.addEventListener(name, look)
}
