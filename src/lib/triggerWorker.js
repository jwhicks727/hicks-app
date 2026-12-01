// The trigger finder off the main thread, so typing and scrolling never wait on it (src/lib/useTriggers.js).
// It gets the keeper's own entries from the page and sends the findings back; nothing leaves the phone.
import { findTriggers } from './triggers.js'

self.onmessage = (e) => {
  const { id, entries, now, noticed, confirmed, recipes } = e.data || {}
  try { self.postMessage({ id, result: findTriggers(entries || [], { now, noticed, confirmed, recipes }) }) } catch (err) { self.postMessage({ id, error: String((err && err.message) || err) }) }
}
