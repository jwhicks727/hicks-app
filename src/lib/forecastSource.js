// ============================================
// forecastSource.js -- ask for a forecast, and never wait forever
// ============================================
// 1. Open-Meteo (the full forecast: three weeks back, sixteen days ahead, UV,
//    clouds, rain amounts), 2. if it can't be reached in time or sends
//    something that isn't a forecast, the National Weather Service's hourly
//    forecast (src/lib/nws.js; the United States only, less detail).
// Every request has a timeout: a request that just hangs used to leave the
// weather card on "Looking at the sky…" for good.
// The backup is kept only a couple of minutes and never replaces the last good
// full forecast on the device, and parts of a screen that ask together share one
// request (`shared`): Home alone has six parts that read the forecast.

import { forecastUrl, placesNowUrl } from './weather.js'
import { nwsPointUrl, hourlyUrlFrom, nwsToForecast } from './nws.js'

export const TIMEOUT_MS = 8000
/** Open-Meteo's forecast is kept a quarter hour; the backup's two minutes, so the full one (rain amounts, the days gone by) is back as soon as Open-Meteo answers. */
export const KEEP_MS = 15 * 60 * 1000, BACKUP_MS = 2 * 60 * 1000
export const keepFor = (source) => (source === 'nws' ? BACKUP_MS : KEEP_MS)
/** How long the last good home forecast may stand in when nothing answers. */
export const STALE_MS = 6 * 60 * 60 * 1000

/**
 * The copy to keep as the last good forecast, from what is kept ({ at, json, source } or null) and what just came
 * (`got`): Open-Meteo's answer always; the backup's only when no Open-Meteo copy younger than `staleMs` is kept, so
 * one slow moment never throws the full forecast away.
 */
export function lastToKeep(kept, got, now = Date.now(), staleMs = STALE_MS) {
  if (!got || got.source !== 'nws') return got
  const full = kept && kept.json && kept.source !== 'nws' && now - kept.at < staleMs
  return full ? kept : got
}

/** One request at a time for each key: whoever asks while it's under way gets the same answer. `map` holds them. */
export function shared(map, key, start) {
  if (!map.has(key)) map.set(key, Promise.resolve().then(start).finally(() => map.delete(key)))
  return map.get(key)
}

/** fetch + json, failing with a plain Error after `timeout` ms, on a bad status, or on an answer that isn't JSON. */
export async function getJson(url, { timeout = TIMEOUT_MS, headers, fetchFn = (...a) => fetch(...a) } = {}) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeout)
  try {
    const r = await fetchFn(url, { headers, signal: ctl.signal })
    if (!r.ok) throw new Error(`status ${r.status}`)
    return await r.json()
  } catch (e) {
    throw ctl.signal.aborted ? new Error('timed out') : e
  } finally { clearTimeout(timer) }
}

/** Does this look like an Open-Meteo forecast the screens can read? (A reading that doesn't look right is never used.) */
export function isForecast(j) {
  return Boolean(j && j.current && typeof j.current.temperature_2m === 'number' && j.hourly && Array.isArray(j.hourly.time) && j.hourly.time.length > 0 && j.daily && Array.isArray(j.daily.time) && j.daily.time.length > 0)
}

const grids = new Map() // a point's hourly-forecast address and time zone never change
const ZONE = /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+$/

async function nwsForecast(point, opts) {
  const k = `${point.lat.toFixed(4)},${point.lng.toFixed(4)}`
  let g = grids.get(k)
  if (!g) {
    const pts = await getJson(nwsPointUrl(point), { ...opts, headers: { Accept: 'application/geo+json' } })
    const url = hourlyUrlFrom(pts), zone = pts && pts.properties && pts.properties.timeZone
    if (!url || typeof zone !== 'string' || !ZONE.test(zone)) throw new Error('no hourly forecast there')
    g = { url, tz: zone }
    grids.set(k, g)
  }
  return { json: await getJson(g.url, { ...opts, headers: { Accept: 'application/geo+json' } }), tz: !point.tz || point.tz === 'auto' ? g.tz : point.tz }
}

/**
 * The forecast at { lat, lng, tz }: { json, source: 'open-meteo' | 'nws' }, in
 * Open-Meteo's shape either way. Throws only when both sources have failed.
 * `backup: false` asks Open-Meteo alone.
 */
export async function loadForecast(point, { past = 0, days = 7, backup = true, ...opts } = {}) {
  let first
  try {
    const json = await getJson(forecastUrl({ lat: point.lat, lng: point.lng, tz: point.tz, past, days }), opts)
    if (!isForecast(json)) throw new Error('not a forecast')
    return { json, source: 'open-meteo' }
  } catch (e) { first = e }
  if (!backup) throw first
  try {
    const got = await nwsForecast(point, opts)
    const json = nwsToForecast(got.json, { lat: point.lat, lng: point.lng, tz: got.tz })
    if (!isForecast(json)) throw new Error('not a forecast')
    return { json, source: 'nws' }
  } catch { throw first }
}

/** Does this look like Open-Meteo's answer for `n` points (a list, or one object for one point)? */
export function isPlacesNow(j, n) {
  const list = Array.isArray(j) ? j : j ? [j] : []
  return list.length === n && list.every((x) => x && x.current && typeof x.current.temperature_2m === 'number')
}

/** The backup asks once per place, so it serves a handful of places, never a whole map's worth. */
export const PLACES_BACKUP_MAX = 4

/**
 * Right now at several points ({ lat, lng }): { json, source }. Open-Meteo answers them all in one request; when it
 * can't, each point's Weather Service forecast (for at most PLACES_BACKUP_MAX points), in Open-Meteo's shape so
 * shapePlacesNow reads either, a point the Weather Service couldn't answer left empty. Throws when neither answers.
 */
export async function loadPlacesNow(points, opts = {}) {
  let first
  try {
    const json = await getJson(placesNowUrl(points), opts)
    if (!isPlacesNow(json, points.length)) throw new Error('not a forecast')
    return { json, source: 'open-meteo' }
  } catch (e) { first = e }
  if (!points.length || points.length > PLACES_BACKUP_MAX) throw first
  const got = await Promise.allSettled(points.map(async (p) => {
    const g = await nwsForecast({ lat: p.lat, lng: p.lng, tz: 'auto' }, opts)
    return nwsToForecast(g.json, { lat: p.lat, lng: p.lng, tz: g.tz })
  }))
  if (!got.some((r) => r.status === 'fulfilled')) throw first
  return { json: got.map((r) => (r.status === 'fulfilled' ? r.value : null)), source: 'nws' }
}
