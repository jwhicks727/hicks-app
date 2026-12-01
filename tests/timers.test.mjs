// The Kitchen's timers: one for each wait a step's words name, none for the
// rest, and an ended one rings on every screen until someone stops it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stepTimers, timerTime, timerStates, timerKey, clock, RING_MS, KEEP_MS, MIN_MINUTES } from '../src/lib/kitchen/stepTimers.js'

// Steps written for the test, in the recipe format: not ours.
const t = (minutes, text) => stepTimers({ n: 1, minutes, text }).map((x) => `${x.label} ${timerTime(x)}${x.fromStep ? ' (step)' : ''}`)

test('a step that only asks for work (chopping, whisking, heating the oven) gets no timer, whatever its heading time', () => {
  assert.deepEqual(t(5, 'Heat the oven to 425°F with a sheet pan inside. Halve the squash and scoop the seeds.'), [])
  assert.deepEqual(t(3, 'Whisk **2 Tbsp white miso** with **1 Tbsp maple syrup**.'), [])
  assert.deepEqual(t(6, 'Toss the rest of the herbs with the lemon.'), []) // "the rest of" is not resting
  assert.deepEqual(t(10, 'Cook the macaroni and drain.'), []) // a watched job with no time in its words
})

test('a word that only explains is not a timer: "a sear into a steam" asks for no steaming', () => {
  assert.deepEqual(t(5, "Pull the side muscle off each scallop. Lay the scallops on a double layer of paper towels, blot the tops, and sprinkle with salt. Leave them uncovered in the fridge on the towels until step 7. Surface moisture is what turns a sear into a steam, so they need to be bone-dry."), [])
  assert.deepEqual(t(12, 'Roast the squash until browned.'), ['Roast 12 min (step)']) // an instruction still counts
})

test('each wait the words name is its own timer, labelled by the word that asks for it', () => {
  assert.deepEqual(t(20, 'Simmer the sauce 10 minutes, then add the shrimp and cook 3 minutes more, until pink.'), ['Simmer 10 min', 'Cook 3 min'])
  assert.deepEqual(t(25, 'Cook on high pressure 3 minutes, then let it release naturally for 10 minutes.'), ['Pressure cook 3 min', 'Release 10 min'])
  assert.deepEqual(t(70, 'Braise, covered, 1 hour 15 minutes, until the beans are creamy. Let it rest 10 minutes before serving.'), ['Braise 1 hr 15 min', 'Rest 10 min'])
  assert.deepEqual(t(30, 'Roast the squash 25 minutes; after 10 minutes, add the salmon to the pan.'), ['Roast 25 min', 'Add the salmon 10 min'])
  assert.deepEqual(t(8, 'Let the dough rest for a 10-minute rest.'), ['Rest 10 min'])
})

test('a range runs to its low end and keeps the high one', () => {
  const [roast] = stepTimers({ n: 2, minutes: 25, text: 'Roast 20–25 minutes, until the edges char.' })
  assert.equal(roast.minutes, 20); assert.equal(roast.upTo, 25)
  assert.deepEqual(t(10, 'Boil the pasta 8 to 10 minutes; reserve 1 cup water.'), ['Boil 8–10 min'])
  assert.deepEqual(t(35, 'Roast for 1–1½ hours, until soft.'), ['Roast 1–1½ hr'])
})

test('a wait that turns halfway, or goes a side at a time, is two timers: one to the turn, one after it', () => {
  assert.deepEqual(t(12, 'Cook for 10 minutes, turning halfway through.'), ['Cook, then turn 5 min', 'Cook after turning 5 min'])
  assert.deepEqual(t(12, 'Cook the salmon 10 minutes, flipping once.'), ['Cook, then flip 5 min', 'Cook after flipping 5 min'])
  assert.deepEqual(t(30, 'Roast 25 minutes, flipping halfway, then broil 2 minutes.'), ['Roast, then flip 12 min', 'Roast after flipping 13 min', 'Broil 2 min'])
  assert.deepEqual(t(15, 'Air fry 12–14 minutes, shaking the basket halfway.'), ['Air fry, then shake 6 min', 'Air fry after shaking 6–8 min'])
  assert.deepEqual(t(40, 'Bake 35–40 minutes, rotating the pan halfway through.'), ['Bake, then rotate 17 min', 'Bake after rotating 18–23 min'])
  assert.deepEqual(t(10, 'Sear the scallops 2 minutes per side without moving them.'), ['Sear, first side 2 min', 'Sear, second side 2 min'])
  assert.deepEqual(t(25, 'Roast, flipping halfway, until crisp.'), ['Roast, then flip 12 min (step)', 'Roast after flipping 13 min (step)'])
  // not halfway: once or twice, now and then, a short one turned by eye, a turn in another sentence
  assert.deepEqual(t(20, 'Grill 8 minutes, turning once or twice.'), ['Grill 8 min'])
  assert.deepEqual(t(20, 'Simmer 15 minutes, stirring occasionally.'), ['Simmer 15 min'])
  assert.deepEqual(t(5, 'Cook 3 minutes, flipping halfway.'), ['Cook 3 min'])
  assert.deepEqual(t(30, 'Roast 20 minutes. Flip halfway through, then roast 10 minutes more.'), ['Roast 20 min', 'Roast 10 min'])
  // each half its own timer, so starting one never replaces the other
  assert.deepEqual(stepTimers({ n: 3, minutes: 12, text: 'Cook 10 minutes, turning halfway.' }).map((x) => timerKey('fish', 3, x.i)), ['fish:3:0', 'fish:3:1'])
})

test('a time that is not a wait gets no timer: seconds, a minute, a limit, how long it keeps, a rate', () => {
  assert.deepEqual(t(5, 'Bloom the curry paste 60–90 seconds in the oil, then cook 1 minute more.'), [])
  assert.deepEqual(t(40, 'Marinate the cod at least 30 minutes or up to 2 hours.'), ['Marinate 30 min'])
  assert.deepEqual(t(15, 'Roast 15 minutes. The sauce keeps 3 days; make it up to 1 hour ahead.'), ['Roast 15 min'])
  assert.deepEqual(t(20, 'Marinate 30 minutes to 2 hours.'), ['Marinate 30 min'])
  assert.deepEqual(t(20, 'Stir every 5 minutes; add the peas for the last 5 minutes.'), [])
  assert.deepEqual(t(90, 'Roast 15 minutes per pound.'), ['Roast 1 hr 30 min (step)']) // a rate isn't a timer: the step's own time is
  assert.equal(MIN_MINUTES, 2)
})

test('a step that hands the food to the oven, a pot or the fridge with no time in its words is timed by the step', () => {
  assert.deepEqual(t(25, 'Slice the squash into half-moons, toss with **½ tsp kosher salt**, and roast until browned at the edges.'), ['Roast 25 min (step)'])
  assert.deepEqual(t(30, 'Bake at 350°F.'), ['Bake 30 min (step)'])
  assert.deepEqual(t(20, 'Chill the dough, covered.'), ['Chill 20 min (step)'])
  assert.deepEqual(t(3, 'Simmer 1 minute.'), []) // the words gave a time, too short for a timer: not the step's instead
})

test('each timer has its own name, so two in one step never replace each other', () => {
  const two = stepTimers({ n: 4, minutes: 20, text: 'Simmer 10 minutes, then cook 3 minutes more.' })
  const keys = two.map((x) => timerKey('fish-stew', 4, x.i))
  assert.deepEqual(keys, ['fish-stew:4:0', 'fish-stew:4:1'])
})

test('a timer counts down, rings once it ends, then shows quietly, then is let go', () => {
  const now = 1_000_000_000
  const list = [
    { id: 'a', ends: now + 65_000 },
    { id: 'b', ends: now - 30_000 },
    { id: 'c', ends: now - RING_MS - 1000 },
    { id: 'd', ends: now - KEEP_MS - 1000 },
    { id: 'e', ends: now + 5_000 },
  ]
  const s = timerStates(list, now)
  assert.deepEqual(s.running.map((x) => x.id), ['e', 'a']) // soonest first
  assert.equal(s.running[1].left, 65)
  assert.deepEqual(s.ringing.map((x) => x.id), ['b'])
  assert.equal(s.ringing[0].over, 30)
  assert.deepEqual(s.quiet.map((x) => x.id), ['c'])
  assert.equal(clock(65), '1:05'); assert.equal(clock(3725), '1:02:05')
})

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('the timers live in the shell, so one rings wherever the cook has gone, and not on a single page', () => {
  const app = read('src/App.jsx'), recipe = read('src/kitchen/RecipePage.jsx'), cook = read('src/kitchen/CookMode.jsx')
  assert.match(app, /<Timers \/>/)
  assert.ok(app.indexOf('<Timers />') > app.indexOf('function Inside'), 'inside the gate')
  for (const page of [recipe, cook]) {
    assert.doesNotMatch(page, /<Timers \/>/)
    assert.match(page, /<StepTimers step=\{s\}/)
    assert.doesNotMatch(page, /startTimer\(\{[^}]*minutes: s\.minutes/) // never the heading time straight to a timer
  }
})

test('an ended timer takes the screen and rings until stopped; the alarm is stilled under less motion', () => {
  const ui = read('src/kitchen/Timers.jsx'), lib = read('src/lib/kitchen/timers.js'), css = read('src/kitchen/timers.css')
  assert.match(ui, /role="alertdialog"/)
  assert.match(ui, /useAlarm\(ringing\.length > 0/)
  assert.match(lib, /setInterval\(beep, 2000\)/) // again and again, not once
  assert.match(lib, /primeSound\(\)\n {2}const now = Date\.now\(\)\n {2}const list = read\(\)/) // the starting tap wakes the sound
  assert.match(lib, /useAwake/)
  for (const sel of ['.kt-timer.soon', '.kt-dot', '.kt-alarm.ringing .kt-rings i', '.kt-alarm.ringing::before']) {
    assert.ok(css.includes(`html[data-motion="less"] ${sel}`), `${sel} stills under Settings' less motion`)
  }
  assert.match(css, /@keyframes kt-flash \{ 50% \{ opacity: [\d.]+; \} \}/) // the flash is opacity only
})

test('the recipe brief asks for each wait in the words, so new recipes time well', async () => {
  const { KITCHEN_BRIEF } = await import('../supabase/functions/_shared/claude.js')
  assert.match(KITCHEN_BRIEF, /Every wait the cook should time is said in the step's own words with its minutes/)
})

// ---- Handed to the phone's own Clock (src/lib/kitchen/phoneTimer.js) ----
import { isApplePhone, shortcutUrl, timerLine, timerRoute, noteSent, readSent, SHORTCUT_NAME, PHONE_SETUP } from '../src/lib/kitchen/phoneTimer.js'

const IPHONE = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', maxTouchPoints: 5 }
const IPAD = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', maxTouchPoints: 5 }
const MAC = { userAgent: IPAD.userAgent, maxTouchPoints: 0 }
const ANDROID = { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36', maxTouchPoints: 5 }

test('an iPhone or iPad hands its timers to the phone’s Clock once the shortcut is made; anything else keeps the app’s own', () => {
  assert.ok(isApplePhone(IPHONE)); assert.ok(isApplePhone(IPAD))
  assert.ok(!isApplePhone(MAC)); assert.ok(!isApplePhone(ANDROID)); assert.ok(!isApplePhone(null))
  assert.equal(timerRoute({}, IPHONE), 'setup') // shows how to make the shortcut first
  assert.equal(timerRoute({ phoneTimer: PHONE_SETUP }, IPHONE), 'phone')
  assert.equal(timerRoute({ phoneTimer: true }, IPHONE), 'setup') // the first shortcut took minutes only: make it again
  assert.equal(timerRoute({ phoneTimer: false }, IPHONE), 'app') // chose the app's own on this phone
  assert.equal(timerRoute({ phoneTimer: PHONE_SETUP }, ANDROID), 'app')
  assert.equal(timerRoute({}, MAC), 'app')
})

test('the shortcut is given the timer’s name and whole minutes, the minutes its only number', () => {
  assert.equal(SHORTCUT_NAME, 'Team Hicks Timer')
  assert.equal(timerLine(20, 'Roast'), 'Roast · 20 min')
  assert.equal(timerLine(7.5, 'Cook after turning'), 'Cook after turning · 8 min')
  assert.equal(timerLine(0, ''), '1 min')
  assert.equal(timerLine(10, 'Add 2 tbsp butter'), 'Add tbsp butter · 10 min') // Get Numbers from Input must find only the minutes
  assert.equal(timerLine(5, 'Simmer ½'), 'Simmer · 5 min')
  assert.ok(timerLine(5, 'x'.repeat(80)).length <= 48)
  assert.equal(shortcutUrl(20, 'Roast'), 'shortcuts://run-shortcut?name=Team%20Hicks%20Timer&input=text&text=Roast%20%C2%B7%2020%20min')
  for (const label of ['Roast', 'Sear, first side', 'Add 2 tbsp butter', '']) assert.deepEqual(timerLine(12, label).match(/\d+/g), ['12'])
})

test('what went to the phone is noted on this device only, one note a timer, and let go after two hours', () => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) }
  const now = 2_000_000_000_000
  noteSent({ key: 'stew:2:0', minutes: 10 }, now)
  noteSent({ key: 'stew:2:0', minutes: 10 }, now + 60000) // sent again: replaces, never two
  noteSent({ key: 'stew:2:1', minutes: 3 }, now)
  const list = readSent(now + 61000)
  assert.equal(list.length, 2)
  assert.equal(list.find((s) => s.key === 'stew:2:0').ends, now + 60000 + 10 * 60000)
  assert.equal(readSent(now + 3 * 3600000).length, 0)
  delete globalThis.localStorage
})

test('a step’s timer on a set-up iPhone is a link to the shortcut; before that it shows how to make it; Settings has it too', () => {
  const ui = read('src/kitchen/Timers.jsx'), setup = read('src/kitchen/PhoneTimer.jsx'), settings = read('src/consoles/Settings.jsx')
  assert.match(ui, /route === 'phone'[\s\S]*<a className=\{'kt-start'[^>]*href=\{shortcutUrl\(t\.minutes, t\.label\)\}/)
  assert.match(ui, /route === 'setup' \? setAsking/)
  assert.match(setup, /href=\{shortcutUrl\(1, 'Team Hicks test'\)\}/) // the one-minute try
  assert.match(setup, /Get Numbers from Input/)
  // as iOS 26 shows them: both fields start empty and must be set
  assert.match(setup, /tap <b>Input<\/b> and choose <b>Shortcut Input<\/b>/)
  assert.match(setup, /tap <b>Duration<\/b> and choose <b>Numbers<\/b>/)
  assert.match(setup, /The app sends the timer’s name and minutes/)
  assert.match(settings, /isApplePhone\(\) && \(\s*<Card[^>]*label="Kitchen timers"[\s\S]*?<PhoneTimerSetup \/>/)
})

// ---- Chains: what comes next is offered when a timer is done ----
import { chainOf } from '../src/lib/kitchen/stepTimers.js'
import { phoneOffers } from '../src/lib/kitchen/phoneTimer.js'

test('waits that follow one another are a chain; one that runs alongside is left out of it', () => {
  const links = (text) => stepTimers({ n: 2, minutes: 30, text }).map((x) => (x.then != null ? `${x.label} > ${x.then}` : x.label))
  assert.deepEqual(links('Cook for 10 minutes, turning halfway through.'), ['Cook, then turn > 1', 'Cook after turning'])
  assert.deepEqual(links('Sear the scallops 2 minutes per side.'), ['Sear, first side > 1', 'Sear, second side'])
  assert.deepEqual(links('Cook on high pressure 3 minutes, then let it release naturally for 10 minutes.'), ['Pressure cook > 1', 'Release'])
  assert.deepEqual(links('Roast the squash 25 minutes; after 10 minutes, add the salmon. Rest 5 minutes.'), ['Roast > 2', 'Add the salmon', 'Rest'])
  const ts = stepTimers({ n: 2, minutes: 30, text: 'Roast 25 minutes, flipping halfway, then broil 2 minutes.' })
  const c = chainOf(ts, 0, (i) => `r:2:${i}`)
  assert.deepEqual([c.key, c.then.key, c.then.then.key, c.then.then.then], ['r:2:0', 'r:2:1', 'r:2:2', null])
})

test('a phone timer’s next is offered once its time is up, until it’s started or turned down', () => {
  const t0 = 1_000_000
  const first = { key: 'f:1:0', label: 'Cook, then turn', minutes: 5, sent: t0, ends: t0 + 300000, then: { key: 'f:1:1', label: 'Cook after turning', minutes: 5, then: null } }
  assert.deepEqual(phoneOffers([first], t0 + 1000), []) // still going
  const [o] = phoneOffers([first], t0 + 301000)
  assert.equal(o.next.key, 'f:1:1'); assert.equal(o.fromKey, 'f:1:0')
  assert.deepEqual(phoneOffers([first, { key: 'f:1:1', sent: t0 + 302000, ends: t0 + 602000 }], t0 + 303000), []) // started
  assert.deepEqual(phoneOffers([{ ...first, handled: true }], t0 + 301000), []) // turned down
})

test('the app’s own timer offers its next when it’s stopped after it ends, not when stopped early', async () => {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) }
  globalThis.window = { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} }
  const { startTimer, stopTimers, readOffers } = await import('../src/lib/kitchen/timers.js')
  const next = { key: 'f:1:1', label: 'Cook after turning', minutes: 5, then: null }
  startTimer({ key: 'f:1:0', label: 'Cook, then turn', minutes: 5, then: next, recipe: 'f', title: 'Fish' })
  let list = JSON.parse(store.get('teamhicks.timers'))
  stopTimers([list[0].id]) // stopped while still going: nothing offered
  assert.equal(readOffers().length, 0)
  startTimer({ key: 'f:1:0', label: 'Cook, then turn', minutes: 5, then: next, recipe: 'f', title: 'Fish' })
  list = JSON.parse(store.get('teamhicks.timers')); list[0].ends = Date.now() - 1000
  store.set('teamhicks.timers', JSON.stringify(list))
  stopTimers([list[0].id]) // stopped after it ended: the next is offered
  assert.deepEqual(readOffers().map((o) => o.next.key), ['f:1:1'])
  startTimer({ ...next, recipe: 'f', title: 'Fish' }) // started: no longer on offer
  assert.equal(readOffers().length, 0)
  delete globalThis.localStorage; delete globalThis.window
})
