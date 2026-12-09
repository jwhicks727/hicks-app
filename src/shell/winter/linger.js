// The subtle part of a winter show, on every screen all day: each show's linger(api, ctx) is handed the loop its travellers
// run on (src/shell/winter/wkit.js), with the most for a sitting and the gaps between them from LINGER (src/lib/leads.js).
import { WINTER } from './index.js'
import { travellers } from './wkit.js'

/** Run a winter show's subtle part; returns its stop. */
export function runWinterLinger(style, { layer, p, look, parts }) {
  const api = { ...travellers(style), layer }
  WINTER[style].linger(api, { p, look, parts })
  return () => api.stop()
}
