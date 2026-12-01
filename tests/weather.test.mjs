import { test } from 'node:test'
import assert from 'node:assert/strict'
import { forecastUrl, alertsUrl, shapeForecast, shapeAlerts, windWords, conditions } from '../src/lib/weather.js'

// Shaped like Open-Meteo's answer (v1/forecast), cut down.
const hours = Array.from({ length: 48 }, (_, i) => `2026-10-${String(31 + Math.floor(i / 24) - (i >= 24 ? 0 : 0)).padStart(2, '0')}T${String(i % 24).padStart(2, '0')}:00`).map((t, i) => (i >= 24 ? `2026-11-01T${t.slice(11)}` : t))
const answer = {
  current: { time: '2026-10-31T17:30', temperature_2m: 71.4, apparent_temperature: 69.8, relative_humidity_2m: 12, weather_code: 0, wind_speed_10m: 14, wind_gusts_10m: 38, wind_direction_10m: 45, is_day: 1 },
  hourly: { time: hours, temperature_2m: hours.map((_, i) => 60 + (i % 24) / 2), precipitation_probability: hours.map(() => 0), weather_code: hours.map((_, i) => (i % 24 > 18 ? 0 : 2)), wind_gusts_10m: hours.map(() => 30), is_day: hours.map((_, i) => (i % 24 >= 7 && i % 24 < 18 ? 1 : 0)) },
  daily: { time: ['2026-10-31', '2026-11-01'], weather_code: [0, 3], temperature_2m_max: [78.2, 74.6], temperature_2m_min: [52.1, 50.4], precipitation_probability_max: [0, 10], wind_gusts_10m_max: [41, 22], uv_index_max: [5.1, 4.2] },
}

test('the forecast is asked for the town, in our units and time zone', () => {
  const u = new URL(forecastUrl())
  assert.equal(u.hostname, 'api.open-meteo.com')
  assert.equal(u.searchParams.get('latitude'), '34.092'); assert.equal(u.searchParams.get('temperature_unit'), 'fahrenheit')
  assert.equal(u.searchParams.get('timezone'), 'America/Los_Angeles'); assert.match(u.searchParams.get('daily'), /temperature_2m_max/)
  assert.equal(alertsUrl(), 'https://api.weather.gov/alerts/active?point=34.0922,-117.4350')
})

test('the answer becomes now, the next twelve hours and the week', () => {
  const f = shapeForecast(answer, '2026-10-31T17:30')
  assert.equal(f.now.temp, 71); assert.equal(f.now.words, 'Clear'); assert.equal(f.now.feels, 70)
  assert.equal(f.hours.length, 12); assert.equal(f.hours[0].label, 'Now'); assert.equal(f.hours[1].label, '6 PM'); assert.equal(f.hours[7].label, '12 AM')
  assert.equal(f.hours[2].pic, 'night', 'a clear evening is a clear night'); assert.equal(f.today.high, 78); assert.equal(f.days[1].words, 'Cloudy')
  assert.equal(f.now.wind.santaAna, true); assert.equal(f.now.wind.line, 'Windy from the northeast, gusts to 38 mph')
})

test('wind words, and the Santa Anas only when the wind is dry and from the east', () => {
  assert.equal(windWords(3, 6, 270, 50).line, 'Calm')
  assert.equal(windWords(12, 22, 250, 60).line, 'Breezy from the west, gusts to 22 mph'); assert.equal(windWords(12, 22, 250, 60).santaAna, false)
  assert.equal(windWords(20, 35, 60, 55).santaAna, false, 'humid: not a Santa Ana')
  assert.equal(conditions(95).words, 'Thunderstorms'); assert.equal(conditions(2, 0).pic, 'night-partly'); assert.equal(conditions(12345).pic, 'cloudy')
})

test('alerts: most serious first, one of each, tests left out, words capped', () => {
  const a = shapeAlerts({ features: [
    { properties: { event: 'Wind Advisory', severity: 'Moderate', headline: 'Wind Advisory until Sunday 6 PM', status: 'Actual', ends: '2026-11-01T18:00:00-08:00' } },
    { properties: { event: 'Red Flag Warning', severity: 'Severe', headline: 'Red Flag Warning', status: 'Actual', instruction: 'x'.repeat(2000) } },
    { properties: { event: 'Wind Advisory', severity: 'Moderate', headline: 'A second copy', status: 'Actual' } },
    { properties: { event: 'Test Message', severity: 'Minor', status: 'Test' } },
  ] })
  assert.deepEqual(a.map((x) => x.event), ['Red Flag Warning', 'Wind Advisory']); assert.equal(a[0].instruction.length, 600)
  assert.deepEqual(shapeAlerts(null), [])
})

test('many places in one request, each read back in its own time', async () => {
  const { placesNowUrl, shapePlacesNow } = await import('../src/lib/weather.js')
  const list = [{ slug: 'a', lat: 34.09, lng: -117.43 }, { slug: 'b', lat: 48.857, lng: 2.352 }]
  const u = new URL(placesNowUrl(list))
  assert.equal(u.searchParams.get('latitude'), '34.090,48.857')
  const day = (rise, set) => ({ temperature_2m_max: [80.4], temperature_2m_min: [55.2], sunrise: [rise], sunset: [set], precipitation_probability_max: [10] })
  const json = [
    { current: { temperature_2m: 71.6, weather_code: 0, is_day: 1, wind_speed_10m: 6.2, relative_humidity_2m: 30 }, daily: day('2026-10-31T07:05', '2026-10-31T17:58') },
    { current: { temperature_2m: 50.1, weather_code: 61, is_day: 0, wind_speed_10m: 12, relative_humidity_2m: 88 }, daily: day('2026-11-01T08:21', '2026-11-01T17:22') },
  ]
  const out = shapePlacesNow(json, list)
  assert.deepEqual([out.a.temp, out.a.words, out.a.sunset, out.a.wind], [72, 'Clear', '5:58 PM', 6])
  assert.deepEqual([out.b.temp, out.b.pic, out.b.sunrise, out.b.humidity], [50, 'rain', '8:21 AM', 88])
  // One place answers as an object, not a list
  assert.equal(shapePlacesNow(json[0], [list[0]]).a.temp, 72)
})

test('every hour and day carries its rain chance, inches and wind, past and future', async () => {
  const { shapeTimeline, inchWords, inchMark, inchSpoken, windTurn, forecastUrl, PAST_DAYS } = await import('../src/lib/weather.js')
  const t = ['2026-10-30T23:00', '2026-10-31T00:00', '2026-10-31T01:00']
  const json = {
    hourly: { time: t, temperature_2m: [60, 58, 57], precipitation_probability: [10, 60, 90], precipitation: [0, 0.031, 0.2], wind_speed_10m: [4, 9, 14], wind_gusts_10m: [8, 18, 30], wind_direction_10m: [90, 180, 270], weather_code: [0, 61, 63], is_day: [0, 0, 0] },
    daily: { time: ['2026-10-30', '2026-10-31'], temperature_2m_max: [75, 70], temperature_2m_min: [50, 48], precipitation_sum: [0, 0.23], precipitation_probability_max: [5, 90], wind_speed_10m_max: [10, 15], wind_gusts_10m_max: [22, 31], weather_code: [0, 63] },
  }
  const { timeline, allDays } = shapeTimeline(json, '2026-10-31T00:30')
  assert.deepEqual(timeline.map((h) => [h.past, h.now]), [[true, false], [false, true], [false, false]])
  assert.deepEqual([timeline[1].rain, timeline[1].inches, timeline[1].wind, timeline[1].gusts, timeline[1].dir], [60, 0.03, 9, 18, 180])
  assert.deepEqual([allDays[0].past, allDays[1].today, allDays[1].rain, allDays[1].inches, allDays[1].wind], [true, true, 90, 0.23, 15])
  assert.equal(inchWords(0), ''); assert.equal(inchWords(0.004), 'a trace'); assert.equal(inchWords(0.2), '0.20 in')
  // The strips print inches as a weather site does, under the chance: 0.29", nothing when it rounds to none
  assert.equal(inchMark(0.29), '0.29"'); assert.equal(inchMark(0.2), '0.20"'); assert.equal(inchMark(0.006), '0.01"'); assert.equal(inchMark(1.234), '1.23"')
  assert.deepEqual([inchMark(0), inchMark(0.004), inchMark(null), inchMark(undefined), inchMark(NaN)], ['', '', '', '', ''])
  assert.equal(inchSpoken(0.05), '0.05 inches of rain'); assert.equal(inchSpoken(0), '')
  assert.equal(windTurn(270), 90) // a west wind blows east
  const u = new URL(forecastUrl({ lat: 34.09, lng: -117.43, past: PAST_DAYS, days: 16 }))
  assert.equal(u.searchParams.get('past_days'), '21'); assert.equal(u.searchParams.get('forecast_days'), '16'); assert.match(u.searchParams.get('hourly'), /precipitation,/)
})

test('air, recess and the sky’s treats', async () => {
  const { shapeAir, aqiBand, recessFlag, stargazing, rainbowChance } = await import('../src/lib/weather.js')
  assert.equal(aqiBand(42).name, 'Good'); assert.equal(aqiBand(160).name, 'Unhealthy'); assert.equal(aqiBand(null), null)
  assert.equal(shapeAir({ current: { us_aqi: 61.4 }, hourly: { time: ['a'], us_aqi: [60] } }).band.name, 'Moderate'); assert.equal(shapeAir({}), null)
  assert.equal(recessFlag({ temp: 72, feels: 72, gusts: 10, rain: 0, uv: 3 }, 40).level, 'go')
  const hot = recessFlag({ temp: 99, feels: 101, gusts: 5, uv: 9 }, 60)
  assert.equal(hot.level, 'care'); assert.equal(hot.reasons.length, 2)
  assert.equal(recessFlag({ temp: 80, feels: 80 }, 170).level, 'inside')
  assert.equal(recessFlag({ temp: 60, pic: 'thunder' }).level, 'inside')
  assert.equal(recessFlag(null), null)
  assert.equal(stargazing(10, 0.1).grade, 'dazzling'); assert.equal(stargazing(80, 0).grade, 'poor'); assert.equal(stargazing(null, 0), null)
  assert.equal(rainbowChance({ rain: 50, pic: 'rain', clouds: { low: 40 } }, 25), true); assert.equal(rainbowChance({ rain: 50, pic: 'rain' }, 60), false)
})
