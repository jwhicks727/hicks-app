// A shake of the phone, for the snow globe: read from the phone's motion while the app is open and Home's painting is
// in view, compared and forgotten at once (src/lib/winter.js, shakeMeter); never kept, never sent. An iPhone or iPad
// asks first whether a page may feel the phone move, and only from a tap, so the first tap on the globe asks (once a
// launch); a tap and a swipe shake it either way.
import { shakeMeter } from '../../lib/winter.js'

let asked = false

/** Ask, from a tap, whether the app may feel the phone move (iPhone and iPad only; elsewhere nothing to ask). */
export function askMotion() {
  if (asked || typeof window === 'undefined') return
  asked = true
  const D = window.DeviceMotionEvent
  if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(() => {})
}

/** Hear shakes of the phone: fn(strength) for each; returns the way to stop. */
export function onShake(fn) {
  if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return () => {}
  const feel = shakeMeter()
  const on = (e) => {
    if (document.visibilityState !== 'visible') return
    const a = e.accelerationIncludingGravity
    const power = feel(a ? { x: a.x, y: a.y, z: a.z } : null, e.timeStamp / 1000)
    if (power) fn(power)
  }
  window.addEventListener('devicemotion', on)
  return () => window.removeEventListener('devicemotion', on)
}
