// ============================================
// phoneTimer.js -- a kitchen timer handed to the phone's own Clock.
// ============================================
// A web app can't ring while the phone is locked or the app is closed, and an
// iPhone gives a page no way to start its Clock's timer. A shortcut can: the
// family makes one on each phone, once, named SHORTCUT_NAME, holding the
// Clock's "Start Timer". A step's timer button opens it (shortcuts://run-shortcut)
// with the timer's name and minutes as one line, "Roast · 20 min": the shortcut
// takes the minutes out of it (Get Numbers from Input) and gives the whole line
// to Start Timer's Label, where the phone's action has one. So the timer is the
// phone's own: it rings and shows on the Lock Screen like any other. On anything that isn't
// an iPhone or iPad, or until the shortcut is made, the app's own timer is
// what's left (src/lib/kitchen/timers.js).

export const SHORTCUT_NAME = 'Team Hicks Timer'

/** An iPhone, iPod or iPad (an iPad says it's a Mac, but has a touch screen). */
export function isApplePhone(nav = typeof navigator === 'undefined' ? null : navigator) {
  if (!nav) return false
  const ua = String(nav.userAgent || '')
  if (/\b(iPhone|iPad|iPod)\b/.test(ua)) return true
  return /\bMacintosh\b/.test(ua) && Number(nav.maxTouchPoints) > 1
}

/** The shortcut asks for this setup: true (minutes only, the first one) is asked to make it again. */
export const PHONE_SETUP = 2

/**
 * What the shortcut is given: the name, then the whole minutes, at least one
 * ("Roast · 20 min"). The minutes are the line's only number, so the name loses
 * any digits it had, and it's kept short enough for the Lock Screen.
 */
export function timerLine(minutes, label) {
  const m = Math.max(1, Math.round(Number(minutes) || 0))
  const name = String(label || '').replace(/[0-9½¼¾⅓⅔⅛]/g, '').replace(/\s+/g, ' ').replace(/^[\s·,.:–-]+|[\s·,.:–-]+$/g, '').slice(0, 40).trim()
  return name ? `${name} · ${m} min` : `${m} min`
}

/** The address that runs the shortcut with the timer's line. */
export function shortcutUrl(minutes, label) {
  return `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}&input=text&text=${encodeURIComponent(timerLine(minutes, label))}`
}

/**
 * Where this device's timers go: 'phone' (the Clock, through the shortcut),
 * 'setup' (an iPhone whose shortcut isn't made yet: show how) or 'app' (the
 * app's own timer: not an iPhone, or someone chose it on this one).
 * `prefs.phoneTimer` is PHONE_SETUP once the try worked, false if they chose the app's.
 */
export function timerRoute(prefs, nav) {
  if (!isApplePhone(nav)) return 'app'
  if (prefs && prefs.phoneTimer === PHONE_SETUP) return 'phone'
  if (prefs && prefs.phoneTimer === false) return 'app'
  return 'setup'
}

// What was sent to the phone, kept on this device only so the step can say
// when it'll be done: never a countdown or a ring of ours (the phone does that).
const SENT = 'teamhicks.sentTimers'
const KEEP_MS = 2 * 3600000

export function readSent(now = Date.now()) {
  try {
    const list = JSON.parse(localStorage.getItem(SENT))
    return Array.isArray(list) ? list.filter((s) => s && Number.isFinite(s.ends) && now - s.ends < KEEP_MS) : []
  } catch { return [] }
}

/**
 * Note that a step's timer went to the phone, replacing an earlier note for the
 * same timer. `then` is the timer after it (chainOf), offered once this one's time is up.
 */
export function noteSent({ key, label, title, recipe, minutes, then }, now = Date.now()) {
  const list = readSent(now).filter((s) => s.key !== key)
  list.push({ key, label, title, recipe, minutes, then: then || null, sent: now, ends: now + Math.max(1, Math.round(minutes)) * 60000 })
  try { localStorage.setItem(SENT, JSON.stringify(list)) } catch { /* noted for now */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('teamhicks:sent'))
  return list
}

/** Forget a timer sent to the phone (stopped there early): no name in the app, nothing offered after it. */
export function forgetSent(key, now = Date.now()) {
  const list = readSent(now).filter((s) => s.key !== key)
  try { localStorage.setItem(SENT, JSON.stringify(list)) } catch { /* for now */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('teamhicks:sent'))
}

/** Turn down what a timer sent to the phone offered next. */
export function markHandled(key, now = Date.now()) {
  const list = readSent(now).map((s) => (s.key === key ? { ...s, handled: true } : s))
  try { localStorage.setItem(SENT, JSON.stringify(list)) } catch { /* for now */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('teamhicks:sent'))
}

/**
 * What to offer next from the timers sent to the phone. The app can't see the
 * Clock's timer stopped, so the next is offered once the first one's time is
 * up, until it's started (from here or its step) or turned down.
 */
export function phoneOffers(list, now) {
  return (list || [])
    .filter((s) => s.then && !s.handled && s.ends <= now && !list.some((x) => x.key === s.then.key && x.sent >= s.sent))
    .map((s) => ({ id: `p:${s.key}`, fromKey: s.key, next: s.then, title: s.title, recipe: s.recipe, at: s.ends }))
}

/** "6:42 PM", the phone's own clock. */
export const doneAt = (ends) => new Date(ends).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
