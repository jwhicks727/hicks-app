# Hicks Family App — decisions log

Why things are the way they are. Newest first. A reversed decision gets a
new entry; the old one stays. The working rules for every project are in
`DESIGN-PRINCIPLES.md`; this file records what was decided for this one.

---

## 2026-12-29 — The tab bar holds to the bottom after the keyboard

Jason reported the tab bar sometimes stuck in the middle of the screen. The likely cause is iOS, not our layout:
the keyboard slides the visible part of the page up, and iOS 26 can leave it there after the keyboard has gone
(WebKit bug 297779), so whatever is fixed to the bottom is drawn partway up. No CSS alone undoes it.
`src/lib/tabDock.js` does three things: the bar steps aside while the keyboard is up; once it has gone the page
is moved a pixel and back, so iOS lays it out again; and any distance still left is measured and made up through
`--dock-drop`, so the timers, the Ask button and the toasts follow. Page padding uses `--tab-rest`, which never
moves. Unverified on a real iPhone: checked in a browser with the stuck viewport made up by hand.

---

## 2026-12-09 — The northern lights, a seventh winter show

Jason asked for "one more just as a surprise too, make a stunner". The seventh winter show is the northern lights
(`src/shell/winter/aurora.js`), for a painting with an open sky over her land.

- **It is chosen from her pixels.** `findSky` follows her sky down from the top edge for as long as her paint changes only
  gently, to where her hills, trees or roofs stand against it. Her lit windows, stars, a fire, a red bird, ice or a wreath
  still choose their own shows first. Beyond those, a dark sky over her land gets the northern lights, and another
  painting with an open sky takes turns with the snow globe and frost. A painting with no clear skyline never gets them.
- **The lights are her colours, as light** (`auroraColours`): the green to teal she used most strongly for their foot, and
  her violet to blue for their tops. With none of a colour in the painting, the sky's own green or violet stands in.
- **The show:**
  - The lead: a piece of her own night sky (a copy of the part of her sky in view, its edges soft, with a dusk laid on
    it over a painting by day) unfurls down the page with curtains of light rippling in it and flecks of her snow falling
    under them. It settles exactly over her sky as it lands.
  - At the painting: dusk falls, and the curtains open out across her sky from where the ribbon landed, behind her own
    hills and trees. In front of the light stands a copy of her land, cut along her skyline from her own pixels, so her
    painting stays whole underneath. The curtains fold as real ones do: where a fold turns, its rays crowd together and
    blaze; where it lies open, they dim (`curtain`). A surge of light runs along them. Her snow catches their glow, most
    nearest them, and then morning comes back.
  - Afterwards: a tap wakes them, a surge running out both ways from where it lands, and a swipe sways them along
    ("Tap to wake the northern lights, swipe to sway them").
  - All day, now and then, a faint ribbon of them shimmers along the top of the screen.
- It adds no star, moon or anything else to her sky: only light in her own colours, over a copy of her land. Transforms
  and opacity only, and still under less motion, as the other six are.
- **Unverified**, as for the six: tuned on made-up paintings in the tests and on a sixth stand-in scene for the test page
  (pines and hills at dusk), checked at 390 wide, at 844 × 390, and on a desktop in dark mode. Not yet tried with her
  paintings or on a phone.

## 2026-12-09 — Winter's six shows, Advent and Christmas hang winter's paintings, and the painting can be played with

Jason asked for winter animations to go with Laurie's winter paintings (fifteen tagged so far), for those paintings to fill
in for Advent and Christmas "until we have true Christmas paintings", and for the shows to be interactive: the snow globe
shakeable by hand once its animation ends, a tap on the painting bringing more star twinkles, and so on.

- **Advent and Christmas borrow winter's paintings** while none is tagged for them (`FILL_IN`, `rotationOf`,
  `src/lib/harvest.js`): Home hangs a winter painting in the same two-day rotation, and Settings says "winter's until it
  has its own". The first painting tagged for Advent or Christmas takes the season back. No other season borrows. This
  amends 2026-11-13's "a season with none of her paintings has no show" for these two seasons.
- **Six winter shows**, chosen on the phone from the painting's own pixels (`styleFor` now takes the season;
  `src/lib/winter.js`). Each has the witch's shape: a lead down the page, the show at the painting, something that stays.
  - **Lamplight**, for warm windows in a cold scene: a lantern made from her lit window swings down, lighting the card
    edges; dusk falls over the painting and her windows light one by one; at night at home a light comes on in a corner.
  - **Starlight**, for a night sky: her brightest star streaks down as a shooting star; her stars wake and twinkle
    outwards, her moon glows, and another star shoots across; a star glints at the top of the screen.
  - **The cardinal**, for a small red bird: it flies down in a finch's bounding flight and lands on its branch; it hops
    onto the frame's top edge, flicks its tail, loops round the painting and hops home; now and then it lands on the tab bar.
  - **Ice**, for a reflection (a frozen pond): a glint skates S-curves down; figure eights and a spin carve marks in her
    ice's own colour; a skate line crosses the bottom of the screen.
  - **The snow globe** and **frost**, for any other winter painting, taking turns by painting and block. The globe: a
    snowflake made of her painting twirls down and bursts; her snow swirls behind glass and settles; a flake forms in a
    corner and melts. Frost: a fern of her palest paint grows down the page; frost creeps across the glass and melts from
    the middle; a fringe of frost stays along the top of the screen.
- **The painting can be played with** once its show has played. Home's frame takes a tap, a swipe or a key: a real button
  whose label says what it does ("Tap or shake to shake the globe", "Tap for more twinkles"), with a hint for a few seconds
  after the show. Each show answers in its own way:
  - the globe shakes, from a tap, a swipe or a shake of the phone;
  - a tap ripples twinkles out through her stars, and a swipe or every fifth tap sends a shooting star;
  - a tap lights a window at dusk;
  - a tap says hello to the bird;
  - a tap twirls on the ice and a swipe carves it;
  - a tap frosts the glass, and later taps melt spots.

  For Home's painting during winter's shows, this replaces the tap that opened the gallery; the card's "Laurie's
  Gallery" link still opens it. The shows' own layers still never take a tap.
- **A shake is never kept.** The phone's motion is read only while the app is open and the globe's painting is in view. It
  is compared at once (three strong swings in under a second) and forgotten, never stored or sent. An iPhone asks for
  permission only from a tap on the globe, once a launch.
- **What is in the painting stays under the tab bar** (`.wn-under`, below the tab bar and the top of the screen): its
  glass, frost, dusk and stars, the bird and the patch over its place. So a show in a frame half behind the floating tab
  bar never covers it (seen sideways on the test page). What travels the page stays in `.hv-layer`.
- **The bird takes its own eye and beak, and its place is covered from beside it.** The cut takes in the small parts that
  touch its red and end close by (never the branch, which runs on past it). The patch is the stretch of her painting beside
  the bird whose paint carries on best across the edge (`coverShift`), so no pale ghost of the bird shows while it is away.
- Everything that moves is a copy of her pixels or plain light; transforms and opacity only (the frost is a canvas redrawn
  only while it changes); everything is still under less motion. Nothing is drawn or generated, and her painting is never
  altered.
- **Unverified.** Tuned on made-up paintings in the tests, and on five stand-in scenes painted for a test page (a village at
  night, starry hills, a cardinal on a branch, a frozen pond, a snowy field), checked at 390 wide, at 844 × 390 and on a
  desktop. Not yet tried:
  - with Laurie's real paintings, which are private and which this session could not see (the detectors may need tuning
    once they are);
  - on a real phone;
  - the shake on an iPhone.

---

## 2026-12-04 — A room is written without its hyphen

Jason: "Anyplace a room is shown in the app, don't show a hyphen: B10 instead of B-10." Rooms come in words others
wrote (a school's calendar, a flyer Claude read, an event someone typed, a room Anna named in her academy), so each is
tidied as it is shown, by `tidyRooms` (`src/lib/rooms.js`, `tests/rooms.test.mjs`): the letters and number run
together, the letters in capitals (B10, AB102, 10B). It happens as the words are shown, so the rooms already in the
calendar are tidied too and nothing needed a migration: nothing in the database is rewritten, though an event or a room
someone edits is saved as it was shown.

A code counts as a room only when the words say so: after "room" (homeroom, classroom, "rooms B-10 and B-12"), "rm"
or "portable"; anywhere in an academy room's own name; or standing alone (a whole part of the words, in brackets, or
after "in", "at" or "@"). School calendars are full of codes that look the same and aren't rooms, so alone a code is
never a grade span, a road or a rating (K-5, TK-2, I-10, SR-210, PG-13), and a number on both sides (2-14) keeps its
hyphen: without it, it would read as a different room. It covers calendar events (title, place, notes) wherever they
are listed, the calendar read from a picture before it is kept, and the academy's room names and tasks.

---

## 2026-12-01 — Every command for Jason starts on the right branch

Jason ran the line for a migration, and `git pull` updated the branch his clone was left on (an older one, already
merged), not `main`, where the renamed file was, so the copy failed. He asked: "Always get me on the right clone before
giving me code to run." Every line Jason is given now starts with
`cd C:\Users\Admin\projects\hicks-app-clone; git checkout <branch>; git pull`: `main` for merged work, else the
branch the work is on, named in the line (CLAUDE.md, "The database (Supabase)"). The migration line always carried the
`cd`; it now carries the checkout too, as the Supabase CLI commands already did.

---

## 2026-12-01 — The shortcut's steps, as iOS 26 shows them

Jason built the Team Hicks Timer shortcut and sent a screenshot. On iOS 26 the actions read "Get numbers from
Input" and "Start a Timer for Duration minutes": Input has to be set to Shortcut Input, and Duration to Numbers.
Start a Timer has no Label (no arrow to show more), which settles what the entry below left unverified: the
Clock's timers go unnamed from a shortcut, and the names are only in the app (the strip above the tab bar,
and each step's "done" time). The setup's steps now say what the phone shows. The line sent to the shortcut
keeps its name ("Roast · 20 min"), so a Label can take it if Apple adds one.

---

## 2026-12-01 — The weather's backup steps aside quickly, and the parts of a screen ask once

The morning after the rain amounts went in, Home showed no inches and Our places only dashes: the card said
"Open-Meteo isn't answering", so it was on the Weather Service's backup, which has no rain amounts, and Our places had
no backup at all. A few minutes later a small request opened on the same phone answered at once, so Open-Meteo was
up and wasn't refusing the house's address: the likeliest cause is one request that failed (as the phone woke, say),
unconfirmed, since the build machine's network refuses the host. What the code showed made one failure last:

- **The backup stuck.** A Weather Service answer was kept a quarter hour like a full one, and it replaced the last good
  Open-Meteo copy on the phone. It is now kept two minutes (`keepFor`), so the full forecast is back within a couple of
  minutes of Open-Meteo answering, and it never replaces a full copy from the last six hours (`lastToKeep`). The card
  says it is trying Open-Meteo again.
- **Home asked six times.** Six parts of Home read the forecast (the weather card, Our places, the garden, the sunset and
  the season's shows), and on a fresh open each sent the full three-weeks-back, sixteen-days-ahead request at once. Now
  whatever asks for the same thing while a request is under way shares it (`shared`): the forecast, the alerts, the air,
  a day's weather and the forecasts away from home.
- **Our places has the backup too** (`loadPlacesNow`): when Open-Meteo can't answer, each school's weather comes from the
  Weather Service and the card says so. It asks per place, so only a handful of places use it (`PLACES_BACKUP_MAX`, 4),
  never the map's whole list.

Two tests had been failing on `main` since that morning's merges, and the Deploy workflow stops at a failing test, so
nothing new reached the live app. Fixed with this change: two migrations from separate pull requests shared the stamp
`20261201180000`, so the challenge tiers one, still waiting to be run, is now `20261201180100_challenge_tiers.sql` (its
SQL unchanged); and Food & Feel's "first noticed today" read the real clock instead of the time it was given
(`rationale` now takes `now` from `findTriggers`), so its test passed only on November 30.

---

## 2026-12-01 — The family challenges climb a ladder, start small and welcome us back

Jason found the challenges too hard: "we just aren't that good yet". Even the easy ones asked every one of us to
finish whole lists, they waited for two of us to finish a list on three days before starting, and their difficulty
followed a fixed pattern whatever happened. He asked to start small (each of us ticking off at least one thing),
build from there, and bounce back after a few weeks away with easy challenges and big celebrations. Decided
(`src/lib/challenges.js`, tested):

- **A ladder of six steps**, named for how a bird grows: Hatchlings (one tick at a time), Nestlings (a few ticks every
  day, all of us), Fledglings (a whole list each), Flyers (both lists, together), High Flyers (early, on time, in a
  row) and Soaring (the big ones). The old easy, medium and hard challenges are Flyers, High Flyers and Soaring;
  Hatchlings, Nestlings and most of Fledglings are new, and the bottom two steps ask only for ticks.
- **New kinds that ask only for ticks**: together, a number of things (anyone's ticks count); each of us, on our
  own days; every one of us on the same day; and a whole list each, either one. A day of rest still counts as done.
- **It moves on how we do.** Two wins on a step take us up one; two that get away in a row bring the next one a
  step easier. A harder one that gets away (Admin can start any by hand) never pulls us down. Each step starts with
  its gentlest and goes through the rest in order, never one of the last two.
- **Welcome back.** After a week or more when fewer than two of us ticked anything, the next challenge is a welcome
  back, the easiest there is, starting at once, with everyone who had a list in the last five weeks. One that gets
  away is followed by another. Winning it is the biggest party in the app: the fanfare, twice the feathers, then
  all our hummingbirds flying across the screen together. Then the ladder bounces back: one step below where we
  were after a short break (under two weeks), Nestlings after a long one, and every win after that is a step up
  until we're back where we were. A miss on the way up ends the bounce. A week was chosen over "a few weeks" so
  coming back is always easy; the bounce makes it quick.
- **They begin as soon as two of us have something on a list**, with the gentlest of all: each of us ticks off one
  thing sometime in three days.
- **Celebrated by what they mean.** A step up gets the rainbow gleam (a milestone) and "We're Nestlings now!";
  wins on the bottom two steps rain twice the feathers; a tick that gets you there in an each-of-us challenge, or
  adds to the family's count, says so on Home; the bird says hello to a welcome back; one that gets away says
  kindly what's next ("We'll take the next one a step easier").
- **Where we are is never stored.** Every device replays the challenges on the ladder (each run's spec holds the
  step it was planned for, and a welcome back the step we were on and how long we were away) with how each day went,
  so phones agree, and a run that's over counts as it stands before anyone has written it down. Runs from before
  the ladder don't count: everyone starts at Hatchlings. A challenge planned the old way and still in play is
  cancelled by a parent's phone (the database lets only parents cancel); one a parent started by hand is left.
- **Shown on the family page** as a staircase of the six steps, ours filled and the one we're bouncing back to
  ringed in gold; trophies are bronze, silver or gold by step. Home's ribbon says the step (or Welcome back), and
  in an each-of-us challenge each person's box lights up in their own colour. Admin groups the challenges by step,
  lets a parent move any to another step, and says where we are. Reports adds the step.
- **The database** (`20261201180100_challenge_tiers.sql`) adds `family_challenges.tier` and `per_day` and lets in
  the new kinds; `level` stays for rows written before.
- Fixed on the way: Home's challenge ribbon linked to `/home/lists/challenges`, which isn't a page; it opens the
  family page.
## 2026-12-01 — The trigger finder, checked against the research: rotate don't shuffle, notice then confirm, and test

Jason asked for a skeptic's look at the research on elimination diets and at our approach. What the research says, briefly:
self-identified food triggers often don't survive blinded challenges (a blinded FODMAP reintroduction: about a quarter of
patients reacted to plain glucose; a blinded wheat and gluten trial in IBS: similar reactions to wheat, gluten and a dummy);
open challenges overcount, most for delayed and subjective symptoms such as pain; diary links can run backwards (migraine's
premonitory cravings); the protocols that work restrict briefly and reintroduce one food at a time with a dose ramp and a
washout; reactions can be dose-dependent and cumulative; starting during a flare flatters an elimination (regression to the
mean); restriction carries real risk (nutrition, food anxiety, avoidant/restrictive eating) and belongs with a dietitian.

Then the finder was tested on made-up notes built to fool it, and failed: with pain in multi-day flares and dinners eaten as
leftovers for three or four days, 9 of 30 trigger-free histories raised a false "likely"; re-checked every three days for four
months, 16 of 20 did (6 of 20 even with independent days). Day-by-day shuffling broke flares and leftovers apart, and every
re-check was another chance for a fluke. Decided, everything Jason asked for except a helper for blinding:

- **Rotate, don't shuffle** (`src/lib/triggers.js`): significance comes from sliding her food calendar along her pain
  calendar by whole days (never whole weeks, so a weekly routine can't line up with itself), against the typical slide
  (median and spread of the middle), which keeps flares and leftovers whole.
- **Leftovers are one occasion** (`episodes`): "watching" needs three separate occasions, an alert five.
- **Notice, then confirm** (`noticed`, `confirmed` in `feel_settings.prefs`): a pattern is first only noticed (silently, at a
  loose bar); it is shown as "watching" at a stricter bar; it becomes an alert ("worth testing") only after six weeks of
  notes, once it has held up again on its own in the three weeks and three occasions since it was noticed, in both halves of
  her notes and when everything is weighed at once. Once confirmed it stays an alert while the evidence still stands, so it
  doesn't flicker from week to week. Her usual is now the median of the seven days either side, which follows flares better.
- **Measured after the change**: no alert in 90 trigger-free histories but one (flares and leftovers, strong flares,
  independent days; re-checked every three days for four months); something shown under "watching" at the end of about 1 in
  20. A real trigger eaten every nine days, raising the next day's pain, alerted on in 12 of 12 at +2 or +3 and 7 of 12 at
  +1.5. A trigger eaten only as leftovers every two weeks shows as "watching" with good reasons but takes longer to confirm:
  that is what a test is for.
- **"Worth testing", never "this is it"**: a finding says it's a pattern in her notes, not a diagnosis, and comes with a way
  to put it to the test.
- **Tests are rounds, in a random order** (`src/lib/feelTests.js`, `/feel/tests`): from a suggestion (an alert, something
  watched, something avoided long enough to try again) or her own "I want to try ___". Three rounds (or two), each a stretch
  with the food (a little, a bit more, a normal amount, then two rest days for a slow reaction) and three days without, the
  order picked at random each round; each round compares its own two stretches. A test can be planned only with two weeks of
  pain readings, and its start waits while her pain is above her usual (no test begins in a flare). A slip takes a round out;
  the verdict needs two rounds that count. The plan of what she'll need and when is shared as text, printed, or added to a
  calendar for whoever shops and cooks (it says nothing of her pain). Not blinded: a helper who hides the food is left for
  Jason to decide on.
- **Better data in**: an optional amount per food (a tap in the tray: a lot, a little), quick notes (took something for the
  pain, which leaves out the next six hours of readings; slept badly, a stressful day and her period, looked at like habits),
  food families pooled (`src/lib/foodFamilies.js`, with look-alikes kept out: almond milk is not dairy), a Kitchen recipe she
  ate counted as its ingredients, and a check-in at steady times ("how's the pain right now", a 0 welcome) on Food & Feel and
  on Home's card. One migration, additive: `feel_entries.portions` and `tags`.
- **Safety rails**: what she's avoiding is a list with a day to try each again (six weeks); three or more, and the screen
  suggests going over it with her doctor or a dietitian.
- Unverified: all of this is on made-up notes and a stand-in database; nothing yet on Laurie's phone.

---

## 2026-11-30 — Food & Feel: Laurie's food and pain notes, and a trigger finder that says why

Jason asked for a food and pain journal for Laurie, quick to use several times a day, that learns her usual foods and her
words for pain as buttons "without new code or migrations", with surprises to make it a pleasure. Then: it should find
likely triggers as they emerge and alert her with its reasons, but only for a real trend, across many variables at once
over time ("You didn't eat ginger for 10 days before 12/15; that day you had some and your pain spiked", or reasoning a
person couldn't do in their head). Decided:

- **Health notes, kept like a journal.** `feel_entries` and `feel_settings` are readable and writable by their keeper only:
  no parent override, no family read, no report anywhere, no Edge Function reads them, and nothing goes to Claude
  (`tests/migrations.test.mjs`, `tests/triggers.test.mjs`). Anyone in the family can keep one; Laurie is the first.
  Home's card shows only that she keeps it and that a pattern is waiting, never a food, number or word.
- **Learning is a reading of her own entries, on the phone** (`src/lib/feel.js`): anything written on two different days in
  ninety becomes a button by itself, ordered for the hour (her breakfast things first in the morning); the same plate three
  times becomes "Your usual breakfast". The database keeps only what she chose by hand (a button added or taken away),
  in one open `prefs` column, so new kinds of learning need no migration. Jason's seven foods start the food buttons; a
  common set of pain words and places starts the others, and her own replace them as she writes.
- **The trigger finder runs on her phone, in a worker** (`src/lib/triggers.js`, `src/lib/triggerWorker.js`), never on a
  server and never through Claude: her pain is her most private data, the method has to be checkable, and an AI's guess
  is no test of a trend. How it keeps to real trends:
  - each reading is measured against her own usual (the median of the ten days either side, not that day, and the
    average for that part of the day), so flare weeks and harder evenings aren't blamed on food;
  - every food on three days or more, and three habits worked out from the times she writes (eating after 8:30 pm,
    nothing before 11, six hours without food), is checked within a few hours, the next day and two days later, with a
    day as the unit; a day with no food written is never read as "didn't eat it";
  - each is tested by a seeded, studentized permutation test (the same notes give the same answer on every phone), and
    the bar is raised for how many things were compared (Benjamini-Hochberg, by family: pain, coming back to a food,
    kinds of pain);
  - "likely" also needs at least five days with it, a difference of a whole point or more, the same direction in both
    halves of her notes, and a share of its own when every food is weighed at once (a ridge regression); a food always
    eaten with another is one finding for the pair, said as not yet told apart, and a food cleared on its own days is
    left out in favour of the one that isn't;
  - coming back to a food after a week or more without it (while still writing what she ate) is counted against how
    often pain rises after coming back to any other food (the ginger story), and which words and places come more often
    afterwards is checked, crediting a food only for what stronger ones don't explain.
  On made-up notes: no alert in 60 runs of pure noise (two weak "watching" notes, since tightened); a next-day rise of
  1.5 points from eight times over ten weeks found every time; a rise of one point found in about half. Two biases found
  and fixed while testing: a median of whole-number pain put evening readings half a point off (dinner foods looked like
  triggers), and a single evening reading was treated as being as steady as a day's average.
- **Alerts only for "likely"**, each with every reason in words (`rationale`), how sure ("Strong" or "Likely", with fluke
  odds allowing for everything compared) and "a pattern in your own notes, not a diagnosis". Weaker signals are kept
  under "Watching, not sure yet", with roughly how many more days would tell. It starts after two weeks with thirty
  readings, and says how far along it is until then.
- **Put it to the test**: a week without a likely trigger, then once more, compared with the two weeks before; one at a time.
- **The surprises**: food buttons wear their Food Icon Pack drawings; the gentlest week in five gets the rainbow gleam
  (good news only: a harder week says nothing, as the academy never mentions a dip); a short kind word after each one kept,
  gentler after a hard reading; after a reading of 7 or more, a minute to breathe over one of her paintings (shown whole and
  framed, swelling a little with each breath, still under less motion); the day's pain as a line; a report for the doctor.
- Every request has a place to wait: a save with no signal stays on the phone (under the drafts' prefix, so sign-out
  clears it) and is sent by itself.
- Unverified: seen only with made-up notes, on a stand-in database, at 390px, 844 × 390 and a desktop, light and dark.
## 2026-12-01 — Timers go to the phone's own Clock, chained

Trying the first round, Jason asked for timers that start the phone's own timer, which actually notifies,
instead of the app's; for "cook 10 minutes, turning halfway" to be two five-minute timers; for those, and
waits that follow one another, to chain, offering the next when one is stopped; and for the phone's
timers to carry their names.

- **On an iPhone or iPad a tap hands the timer to the Clock** through a shortcut each phone makes once,
  **Team Hicks Timer** (`src/lib/kitchen/phoneTimer.js`; `shortcuts://run-shortcut`). An iPhone gives a web
  page no other way to start its Clock. Settings › Kitchen timers, and the first tap on a timer, show the
  steps and a 1-minute try; only after "Yes, it started" do timers go there. Someone can choose the app's own timer on
  their phone instead. A computer or an Android phone keeps the app's own (the 2026-11-21 entry): a web
  page there can't start the phone's timer either.
- **Each timer goes with its name**: the shortcut is given one line, "Roast · 20 min" (the name loses any
  digits, so the minutes are its only number). Get Numbers from Input takes the minutes for Start Timer,
  and the whole line goes to Start Timer's Label. The Clock labels timers (Jason's screenshot), but
  Apple's forums, through iOS 26, say the Shortcuts action has no Label field, so the setup says to skip
  that step if it isn't there. Unverified which it is on our phones. Either way the app keeps the names:
  a strip above the tab bar lists what's on the phone with the time left, and each step says when its
  timer will be done. A phone set up with the first, minutes-only steps is asked to make it again.
- **A turn halfway, "turning once" or "3 minutes per side" is two timers**, one to the turn and one after
  it (an odd minute goes to the second half; a wait too short to halve stays one).
- **Chains**: the halves, the sides, and waits that follow one another in a step are chained (`then` in
  `stepTimers`); a wait that runs alongside ("after 10 minutes, add the salmon") isn't. Stopping the app's
  ended timer offers the next. A phone timer's next is offered once its time is up, because the app can't
  see the Clock's timer stopped. The offer stays until it's started or turned down.
- Unverified on a real iPhone: the shortcut steps' wording, whether a shortcut opened from the installed
  app runs without asking, and whether two Start Timers from a shortcut run side by side on iOS 17 and
  later (the Clock does keep several).

---

## 2026-11-21 — A timer for each wait, and one you can't miss

Jason found the Kitchen's timers ineffective: a timer on every step, even where none was needed; only one on a
step that waits twice; and so quiet they were easy to ignore. The causes were in the code: every step's heading
time (`**2. (25 min)**`, the whole step, chopping and all) became its timer; one heading time meant one timer;
the timers counted and rang only while a recipe page or cook mode was open; and the chime played once, through
audio an iPhone keeps asleep until a tap wakes it.

- **A timer is a wait the step's words name** (`stepTimers`, `src/lib/kitchen/stepTimers.js`): "roast 20–25
  minutes", "simmer 10 minutes, then rest 5 minutes" give one each, labelled by the word that asks ("Roast", "Simmer").
  A range runs to its low end and the alarm offers the rest. A step with no time in its words gets one only when
  it hands the food to the oven, a pot or the fridge ("roast until it flakes"), for the step's time. Chopping,
  whisking, a minute or seconds, a limit ("up to 2 hours"), how long something keeps and a rate get none.
- **The timers live in the shell** (`<Timers />` in `src/App.jsx`), so one counts and rings on every screen.
  The dock is big: the label, the dish (a link back to it), the time, a draining bar, +1 and a stop with Undo;
  the last minute turns the Kitchen's red and breathes.
- **An ended timer takes the whole screen and rings until someone stops it or adds time**: a kitchen-timer
  beep every two seconds for ten minutes, a buzz where the phone has one, the tab's title blinking; then it
  shows quietly, and two hours after it ended it is let go. The starting tap (and any tap while one runs) wakes
  the sound; while it rings, an iPhone that knows `navigator.audioSession` is asked to play it as playback, as
  its own Clock does, so the silent switch doesn't swallow it (and music pauses). The screen is kept awake while
  any timer runs. Unverified on a real iPhone; and a web app can't ring while the phone is locked or the app is
  closed: kept awake, it stays open.
- **Recipes say their waits**: the Kitchen brief asks Claude to give each timed wait its minutes in the step's
  words (needs the `claude` function deployed).

---

## 2026-11-15 — The picked recipes are written one request each

"Write the 3 picked" ended in "Claude couldn’t be reached just now". The `claude` function replies only when
everything is written, and the platform ends a request after about 150 seconds with an answer that has none of our
words in it, so the app fell back to its generic line. Several full recipes in one request can pass that.
(Inferred from the code: the function's logs weren't read.)

- **The planner asks once per recipe** (`writeEach`, `src/lib/kitchen/writeEach.js`), three at a time. Each request
  stays far under the limit, the recipes that come back are kept, and one that doesn't is named on screen with the
  reason and can be picked and written again. No function change, so nothing to deploy.
- **A timeout says so**: `askClaude` answers "Claude took too long to answer" for the platform's 504 or 546.
- The function still takes up to eight ideas in one request; the app no longer uses that.

---

## 2026-11-15 — Anna chooses the tape on each of her pieces

Anna asked to change the colour of the tape on her art whenever she likes, and Jason asked for washi patterns
too: rainbows (pastel and Pride), glitter, kawaii, rockstar, and nods to her favourite characters. There are now
sixty tapes (`src/lib/tapes.js`), every one drawn in code.

- **Anyone in the family can choose a piece's tape** (`drawing_tapes`, one row a drawing, the chooser's name on it).
  The drawing's own rule (whoever added it, or a parent) would have stopped her, since a parent photographs most of
  her art; a tape on a family wall is harmless for anyone to change.
- **The choice is kept in the database, not on a device**, so every phone shows the same tape. A run of taps saves
  once, a moment after the last, so trying ten tapes writes one row. A piece nobody has chosen for keeps the tape it
  always had (the first four of the catalogue, picked by its id): nothing on her wall changes until she picks.
- **The tributes are nods, never copies.** The tapes for her favourite show, band and channel are colours and plain
  shapes (cat ears and pixel hearts in purple; a cat-eye flick and six stars; a magnifying glass, gadgets and a
  question mark in black and red), with names of our own. No name, logo, character, lyric or picture of theirs is
  in a tape, its name or its line, and `tests/tapes.test.mjs` keeps the names out.
- **Glitter twinkles; nothing gleams.** A glitter tape's sparks fade in and out (opacity only, still under less
  motion). A rainbow tape is a pattern that holds still: the rainbow gleam stays for something wonderful.
- **The tape follows the piece**: her wall, its page, Home's art card, and the academy's walls, whose tiny tabs take
  the tape's colour. The Pets launch keeps its clothes pegs.

## 2026-11-13 (late) — Each show its own, and fun: many play with Home itself

Jason: "Get creative here, we want each one to feel unique and fun." The first leads were too alike (five leaves falling in
different ways). Each is now its own kind of motion, and several use the page itself (`src/lib/leads.js`,
`src/shell/harvest/lead.js`, `linger.js`):
- **Mandala**: its traced pieces turn in a kaleidoscope rosette that floats down the page, open into a ring round the frame,
  slot in; afterwards the little wheel in the corner rolls as you scroll.
- **Stream**: a river of her own painted water (soft pieces of the stream cut from the painting) winds down the page in S-bends,
  her leaves riding it, and pours into the painting; a leaf floats along the bottom now and then.
- **Fire**: a lit fuse runs down the outside of the cards, one side then the other, across the gaps, sparking and leaving a
  glowing trail, and flares in the fire; a hearth glow of the fire's colour breathes at the bottom of the screen, an ember rising.
- **Lake**: a leaf skips down like a flat stone, a ripple on the cards at each touch; ripples come and go.
- **Pumpkins**: plinko: a pumpkin rolls along each card's top edge, drops off its end onto the next, and falls into the painting;
  afterwards one peeks in from the side of the screen, wiggles, and ducks away.
- **Blossom**: its petals become butterflies that hop from card to card, resting on each with wings slowly beating; one lands on
  a card now and then, rests, and flies off.
- **Golden**: two seeds spin down like maple keys, crossing like dancers; gold leaves rest along the top and let go.
- **Wind**: a murmuration of her leaves loops across the top like starlings, then pours down; the wind stays.
- **Sunbeam**: dappled sunlight (soft light with the shadows of her leaves in it) moves down the page; it drifts by again later.
- **Whirl**: a whirl that grows, picking up two of her leaves from each card it passes; a tiny one spins up in a corner later.
- **Garland**: bunting of her leaves drapes down the page in swags, side to side; a garland sways along the top edge.
The cards are only read (their edges), never moved or changed. Tried on a Home-shaped test page with the paintings' crops; not
yet on a phone.

## 2026-11-13 (evening) — Every show has the witch's shape; the mandala is put together from its own pieces

Jason: every animation should match the witch's structure: it starts at the top of the page, something gorgeous carries you
down to the painting (like the crow), and something subtle stays throughout the app (like the falling leaves). "It's about
bringing the paintings INTO the app, not just animating them." And the mandala's pieces are its own painted things, not cuts
across it: they come in onto an empty frame, then the circle appears, then the spin.
- **Three parts, every show** (`src/shell/HarvestShow.jsx`): (1) **the lead** (`src/lib/leads.js`, `src/shell/harvest/lead.js`):
  from the top of Home, pieces of the painting travel down the page, the page following them as it follows the crow (never
  above where it started; a scroll, touch or key lets it go), and land where the painting's show begins; once a day on each
  device (`teamhicks.shows`, which Settings' "Play it again" clears), and again on Play it or the Art card's button. (2) **the
  painting's own show**, from where the lead landed. (3) **what stays** (`src/shell/harvest/linger.js`): something subtle made of
  the painting on every screen all day, with a most per sitting and a pause while the app is in the background.
- Each its own: the stream's leaf rocks down like a leaf let go, a leaf floats past along the bottom afterwards; the fire's spark
  falls like a shooting star with a trail, embers rise from the bottom; the lake's leaf skips down like a stone leaving ripples on
  the cards, ripples come and go; a pumpkin bounces down from card edge to card edge, one rolls by now and then; a petal flutters
  down like a butterfly, petals drift down; a golden leaf spins down like a maple seed, gold leaves rest along the top and let go
  one at a time (the witch's own way); the wind's flock sweeps in from upwind, the wind stays; a band of sunlight slides down,
  soft light sweeps across now and then; a little whirl wanders down, a leaf spirals down; a ribbon of leaves swoops to the frame,
  a garland sways along the top edge; the mandala's pieces swirl down, a small copy of the wheel turns in the corner.
- **The mandala's pieces are traced** (`tracePieces`, `src/lib/harvestFind.js`): the disc's ground colours are found (the tan,
  and the white plate as a second ground because it is one large area), everything clearly not the ground near it is a painted
  thing, sorted by colour family (green, red, orange pumpkins, the corn and husks) and parted where two only touch; each is cut
  whole with a soft edge. The frame empties (her painting hidden for a moment, never changed), the plate and then each piece slot
  in, the circle (97% of the disc, no corners) appears beneath them, lifts, turns once and settles, and her painting comes back.
- Tried on a Home-shaped test page with the new stream photo and crops of the other Thanksgiving paintings from screenshots:
  each lead starts at the top and the page follows it to the painting. Not yet seen on a phone with the real paintings.

## 2026-11-13 (then) — The witch is Halloween's alone, and every other season is a rotation

Jason: "She should only be on Halloween. Fall should be a rotation same as Thanksgiving and every other season."
- **Every season but Halloween is the same rotation** (`SHOWS`, `src/lib/harvest.js`): every two days Home hangs the next
  of her paintings tagged for the season (`pickPainting(list, day, key)`, by slug, the same on every phone), and the phone
  reads its pixels to choose the show (`styleFor`). Fall, Christmas, Advent, Easter, Lent, the Day of the Dead, Valentine's, the
  Fourth, back to school, summer, spring, winter and Thanksgiving all work this way; a season with none of her paintings has no
  show and waits for one. The wind (the real wind at home, leaves lifted from where she painted them) is one of the shows in
  the pool, no longer Fall's alone.
- **Pieces for any painting**: the leaves are still cut from warm autumn foliage first; a painting with none (spring, summer,
  winter) gives pieces of its own brushy colour instead (`colourMask`, `src/lib/leafCut.js`), still her own pixels with flat paint
  left out.
- **The witch is in no season but Halloween** (flurries and the crow). The Day of the Dead no longer hangs her or drops her
  leaves: it rotates its own paintings, if she has tagged any. The falling-leaves machinery (`leafPerches`, `dropOf`) is kept
  and tested but no season uses it. This reverses 2026-11-05's "Halloween and the Day of the Dead keep their falling leaves"
  for the Day of the Dead, and replaces the earlier fall-wind-with-cut-leaves arrangement (`CutWind`, removed).
- Unverified on the live app: tried on a test page with a Christmas-tagged copy of the boardwalk painting (the wind style)
  and, earlier, on crops of the Thanksgiving paintings; the colour-mask fallback is tested on a made-up painting only.

## 2026-11-13 (after the preview) — The witch is not part of fall; a show waits for its painting

Jason, on the preview: the witch should not be part of fall, and nothing played on Thanksgiving ("Play it" did nothing).
- **Her witch never stands in for autumn or Thanksgiving.** Fall and Thanksgiving had her as their fallback while no
  autumn painting had leaves cut (the new stream photo had none), so she took Home and her leaves played. The fallback
  is gone (`SHOWS.fall`, `SHOWS.thanksgiving`): with no leaves cut, fall's wind hangs her newest fall painting and the
  phone cuts the leaves from it as it plays (`show.cut`, `src/shell/CutWind.jsx`); with no painting of hers at all there is
  no show. The witch keeps Halloween and the Day of the Dead. Whether she should join Thanksgiving's rotation is
  Jason's to say (she is not tagged for it).
- **A harvest show waits for its painting.** It used to start only if the painting happened to be on screen three seconds
  after the page opened, and the Art card is often below the fold; and "Play it" in Settings has no painting at all. It now
  starts when the painting comes into view (scroll, resize, once a second), and "Play it" goes Home first, then plays
  (a wind show with a gust), and a replay scrolls the painting into view.

## 2026-11-13 (last) — Five more Thanksgiving shows, the mandala's wheel first

Jason: a show for the mandala (its pieces arrive from every side and slot into place, then the wheel itself, the round
part only, lifts, spins slowly and settles back down still turning), "and 3-4 others that will surprise me". Each is again
read from the painting's own pixels (`src/lib/harvestFind.js`, `src/shell/harvest/`), in the order a painting is checked:
- **The wheel**: a disc painted on the canvas is found from its edge (walking out from the middle to where the colour
  changes most, then fitting a circle), cut by ring and wedge into 17 pieces that fly in from every direction; the wheel
  (97% of the disc, so no corner is taken in) lifts with a shadow, makes one slow turn and lands at its own angle.
- **The lake wakes**: a reflection is a row below which the colours of each column match those above (against the same
  with one side turned left to right, so a painted symmetry is no reflection) with a shoreline there; her water is
  copied in bands that slide sideways and settle, her leaves land and send ripples.
- **Pumpkin tumble**: round orange shapes are cut whole with their painted outline; they hop out one by one, grow a third,
  and tumble into a pile at the painting's foot (circles, gravity, rolling).
- **Petal butterflies**: one star of gold is cut into its petals by where its outline narrows; they lift, flutter round the
  page with their wings beating, and fly home to fit exactly where they were.
- **Sunbeam**: a shaft of light (a gradient, clipped to the frame) crosses the painting, lighting dust made of her own
  leaves and glinting on the leaves she painted; for woodland paintings with nothing more specific in them.
Tuned and tested on the new stream photo and crops of the other nine Thanksgiving paintings from screenshots, in a test page:
each is found in its own painting and in none of the others (the lake finder in particular has been tuned on one lake).
Not yet seen on the real app.

## 2026-11-13 (later) — Thanksgiving is five shows, a new painting every two days

Jason: "make a few too, maybe rotate every few days. Really go for it." Decided:

- **Every two days Home hangs the next of her Thanksgiving paintings** (`src/lib/harvest.js`: `pickPainting`, by the
  date, the same on every phone, in a fixed order by slug so adding a painting never reorders the rest), and the show
  is chosen from that painting's own pixels, read on the phone from a small copy (`styleFor`): a **stream** she
  painted carries her leaves down it (`waterway.js`); a **fire** throws embers cut from her own flame, with a faint
  glow of its own colour (`findFire`); a painting that is mostly gold has its **golden rain**, the leaves shimmering
  where she painted them like aspens and then falling; anything else is a **whirl** (leaves lifted into a spinning
  column that climbs the page and scatters) or a **garland**, by its slug and the day. Nothing is told to the phone
  from outside and nothing is generated: the leaves are cut on the phone from the painting in view
  (`leafOrigins` untouched; `leafCut.js`, kept only until the app closes), and fall back to the season's other cut
  leaves when a painting has too little foliage.
- Settings › Try another season › Thanksgiving gets **Next painting**, moving Home on a block of days so each can be
  tried before the week. The Art card's button and "Play it" play the day's show again.
- Unverified on the live app: all five were run on the new stream photo and crops of the other nine Thanksgiving
  paintings taken from screenshots, in a test page; none yet on a phone with the real signed links.

## 2026-11-13 — Halloween blows in flurries; Thanksgiving gathers a garland

Jason missed two things from the first autumn: the forest stream's show, and the flurries of leaves that settle
on the cards instead of one leaf at a time. Decided:

- **Halloween is the wind, with her witch's own leaves** (`SHOWS.halloween`, kind `wind`, `own`: never an autumn
  painting's leaves). Her witch's leaves have no measured places in the painting, so they blow in from upwind
  rather than lifting out of it. The Day of the Dead keeps the slow falling leaves, the one show that still does.
  This reverses 2026-11-05's "Halloween keeps its falling leaves", for Halloween only.
- **Thanksgiving gathers where autumn scatters** (`src/lib/garland.js`, `src/shell/GarlandShow.jsx`, kind
  `garland`). Leaves lift out of her autumn paintings from the places she painted them, sail over in arcs and
  settle along the edge of the painting on Home, from the top both ways, closing at the bottom, until it wears a
  garland of her own brushwork. It rests, each leaf breathing, then fades. Only where a painting hangs in view
  (none elsewhere, nothing stands in), never under Anna's taped paper, transforms and opacity only, still under
  less motion; "Play it" and the Art card's button gather it again.
- **Where a painting has a stream, Thanksgiving's leaves float down it** (`src/lib/waterway.js`, "surprise me",
  2026-11-13). The phone looks at a small copy of the painting and finds a band of pale or blue-grey paint running
  up from the bottom edge and narrowing toward the horizon (nothing traced by hand, nothing generated); the leaves
  land on its far end, ride its curve growing as they come, and slip out of the frame. A lake that fills the
  picture, a path or a sky is not a stream, so those paintings get the garland. Found once per painting and kept
  until the app closes. Unverified on the live app: tried on the new forest-stream photo and one lake painting.
- **The stream's show comes back with its new photo**: the wind (and the garland) take leaves from any autumn
  painting that has had them cut, so a parent taps "cut leaves" on the new photo's page
  (`AutumnLeaves.jsx`). The old photo's sheet went with it.

## 2026-11-13 — Drawings and paintings hang on the academy's walls, not the floor

Jason: Anna's drawings and Laurie's paintings belong on walls. Rooms now have a second way to hold a thing: hung on one
of its two back walls (`{ w: 'left' | 'right', x, y }` in wall-space, `src/academy/walls.js`), beside the floor's
squares (`{ i, j }`), in the same list of the room's items. A drawing or painting always hangs: it goes up on the first
clear spot (eye height first, clear of the window, the board, the clock and the other pictures, by `wallFeatures`), is
dragged anywhere on either wall or moved with arrows, sized, and sent to the other wall. Paintings hang in a wooden frame
with a mat; drawings are taped up a little crooked, as on her own wall. The picture is shown whole and unaltered, and the
hour's light falls on it like the rest of the wall. One put on the floor before this goes up on a wall when its room
opens. A room with no walls (the courtyard) keeps its hung pieces but doesn't show them, and its catalog says why. This
replaces the floor placement in the entry below; tapping a piece still opens its page.

---

## 2026-11-13 — The weather never waits forever, and has a backup

Home's weather card sat on "Looking at the sky…" because it waited on two requests at once (Open-Meteo and the
Weather Service's alerts) with no time limit: one that hung held the whole card. Now every weather request gives up
after eight seconds (`getJson`, `src/lib/forecastSource.js`), and alerts arrive on their own, a bonus that never holds
the forecast up. The forecast has a ladder (`loadForecast`): Open-Meteo, then, if it doesn't answer in time or sends
something that isn't a forecast, the National Weather Service's hourly forecast (`src/lib/nws.js`; free, no key, the
United States only), turned into Open-Meteo's shape so every screen reads it unchanged. The backup carries a week, not
three weeks back and sixteen ahead, and has no UV, cloud layers, rain amounts or gusts: those stay empty rather than
guessed, "today will be… than yesterday" and the year-ago line quietly go, and the card says "Open-Meteo isn't
answering" in words, with the credit changing to the Weather Service. If neither answers, the last good home forecast
(kept on the device, six hours at most, `teamhicks.weather.last.v1`) shows with how old it is, and the card tries again
every minute; only with nothing kept does it say it couldn't be reached. The academy's sky and the autumn wind ignore
an old forecast (no weather rather than last hour's). Away from home the same ladder serves the weather where we are,
but a position is still never kept. Whether Open-Meteo itself changed could not be checked from the build machine
(its network refused the host), so the hang is the cause found in the code, unconfirmed against the live service.


---

## 2026-11-13 — Anna's drawings and Laurie's paintings can be placed in the academy

Every drawing in Anna's Art and every painting in Laurie's Gallery is in a room's "Add something", under "Anna's
drawings" and "Laurie's paintings" (and found by the search). A placed one is only a key in the room (`d:<drawing id>`,
`p:<slug>`, `src/academy/ownArt.js`): nothing is copied, the picture stays in its private bucket and is read through a
signed link, and a piece taken down just leaves its square empty. They are shown whole, as made: they can be moved and
sized, but never flipped or recoloured, and they stay put and give no light (`tests/own-art.test.mjs`). A room signs
only the thumbnails it shows; the catalog signs every drawing's thumbnail only while it is open. No migration.
A tap on a placed one (not while arranging) opens its own page in Anna's Art or Laurie's Gallery, a normal step in the history, so Back returns to the room.

---

## 2026-11-13 — Hold a piece of art to save, copy or share it

Holding a piece on Anna's wall, Laurie's gallery or its featured wall (half a second, or a right-click) opens a menu
instead of the page: save the picture, copy it, share it, or copy its link (`src/ui/PieceMenu.jsx`,
`src/lib/pieceMenu.js`, `tests/piece-menu.test.mjs`). A plain tap still opens the piece. A hold is no one's only way in:
each piece's own page has a "Save, copy or share" button for the same menu. The picture handed on is the one as it was
kept, only its file name is made (title and whose it is); a copy to the clipboard is redrawn as PNG, pixel for pixel.
The link copied is the app's own page for the piece, which needs sign-in, never the signed link to the file (anyone
holding that could open the picture for days). Only the choices the device can do are shown. Anna's full-size signed
link is asked for only when a choice is made.

---

## 2026-11-11 — The crop box may hang off the photo

A hexagon, a round canvas or a triangle photographed close to the edge can't be framed if the box has to stay on
the photo. The box may now reach past the photo's edge, as far as a third of its shorter side (`OVER`, `reach()` in
`src/lib/paintingBatch.js`); beyond that it stops, as it used to at the edge. The part of the cut that falls off the
photo comes out plain paper (`OFF_PHOTO`, #FFF8EE), and the canvas's shape (the frame) hides it. Straightening and turning keep a hanging
box; crops made by the auto-crop and "its own crop" still sit on the photo. The whole-photo view is framed on the photo
and the box together. Her pixels are still only cropped, turned and shrunk (`tests/painting-batch.test.mjs`). Asked for by Jason.

---

## 2026-11-11 — A ticked item waits a few seconds before it goes

On the Early Bird and Night Owl lists, a ticked row stays where it is, ticked, for about four and a half seconds
with its box still tappable: tapping it again unchecks it (no separate undo button) (`RoutineList`, `UNDO_MS`). Only then does it slip
into the "done" pile. The tick itself is saved at once, as before, and an undo removes it again, so nothing
waits on the screen alone. Jason asked for it after tapping the wrong one.

---

## 2026-11-11 — Art can be pinched close in both galleries

On a painting's page and a drawing's page, a tap on the art opens it close up (`src/ui/ZoomView.jsx`): pinch to
zoom, drag to move once zoomed, double-tap to zoom in and out, the wheel on a computer, and + / − buttons. The
page itself still never zooms (the viewport and `tests/no-zoom.test.mjs` are unchanged: that stops iOS jumping
on fields); only the picture does. The art is only scaled, never altered or cropped. The maths is in
`src/lib/zoom.js` (`tests/zoomview.test.mjs`).

---

## 2026-11-11 — The school can have several mascots, and Wayne Ruble's own colours

Wayne Ruble's Wildcats are a panther, a cheetah and a tiger, so Anna's school now takes up
to five mascots, and they all roam the lawn (each starts on its own square, strolls on its
own, sleeps by the flag at night). Decided:

- They are kept as their keys joined by commas in the one `academy_settings.mascot` column
  (`src/academy/mascots.js`; an old single mascot reads as a list of one). Five is the most, so
  the longest five fit the column's 60 characters: no migration.
- Fluent Emoji has an eagle (drawn to `public/academy/items/eagle.webp`) but no cheetah, panther
  or lion cub. Those three wear the nearest human-made picture under their own name (cheetah:
  the spotted leopard; panther: the black cat; lion cub: the lion), rather than an image
  generator's picture. A real cheetah, if the family finds one with a licence, would replace it.
- School colours gain **Wayne Ruble** (black, the green sampled from the school's logo,
  `#509850`, and white) and eleven more.

---

## 2026-11-11 — Last night's Night Owl list stays open for a tick the next day

The day turns over at 3am, so by breakfast the evening list a person fell asleep on had
vanished from Home and the Lists page. Yesterday's evening list now shows on `/home/lists`
as "Last night's Night Owl" while anything on it is unticked (and stays up once ticking
starts), and Home links to it. A tick there is written to yesterday's date and rewrites
yesterday's `routine_days` row, so the streak counts it. No migration: the policies never
limited ticks by date.

---

## 2026-11-11 — The academy stands under home's real sky, and what's in it stirs

Jason is buying furniture and pets (Unity Asset Store packs) to add as the family's own
pictures, and asked for everything round them that makes the place feel alive: backgrounds,
animation, lighting, weather. All of it is drawn in code, like the rooms, and none of it is
invented: it is home's own sky. Decided:

- **The sky over the school is home's, right now.** The sun and the moon stand where
  SunCalc puts them over the town (worked out on the device), and the clouds, rain, fog,
  storm, snow and wind are the forecast's "now", the one Home's weather card already keeps
  (Open-Meteo, asked at most every quarter hour, the town's coordinates only). With no
  forecast there is no weather at all, only the sun and moon, and the line under the campus
  says so. Puddles stay on the lawn for six hours after rain fell.
- **We look south.** East is on the left, so the sun and moon rise on the left and set on
  the right, and at noon shadows fall toward the front. That makes a room's right-hand wall
  face the south-west: its window takes the sun from late morning until sunset, and shows the
  sun going down and the moon only when they are really on that side.
- **The light is the hour's.** Outdoors the ground and the buildings are painted in it (a
  warm wash at golden hour, deep blue at night, grey under rain); pictures can't be repainted,
  so they dim. Shadows fall away from the sun, long at golden hour, and faintly from a bright
  moon. In a room the evening only dims things a little while its lights are on.
- **Windows are lit after dark while that kind of room is in use** (`LIGHTS`): the bakers
  start at four, the classroom empties at six, the dorm sleeps at half past nine, the
  observatory works by red light all night, the chapel's candles never go out. The same hours
  decide how dim a room is inside. The bakery's chimney smokes before breakfast and the
  cafeteria's at lunch.
- **The patch of sun on a room's floor is where the sun throws it**: through the window's
  four panes, short and near the wall at a summer noon, long across the floor in winter, up
  the left-hand wall when the sun is low in the west, gold at golden hour, gone under cloud.
  The chapel's falls in the colours of its glass. On a bright night the moon throws one too.
- **What's in a room stirs by what it is** (`src/academy/life.js`): animals stroll a square
  or two from where Anna put them and sleep at night, wings hover, fish swim only on a water
  floor, a cup steams, a flask bubbles, an instrument lets a note go, a ball bounces now and
  then, and whatever gives light glows once it's dark. A wander is only on screen: nothing is
  saved, and arranging puts everything back on its own square.
- **The family's own pictures join in by how they're filed.** A picture is filed as one that
  stays put, one that wanders (a pet) or one that gives light (a lamp), chosen when it's added
  and changeable after by a parent. It is kept in `academy_assets.cat`, which was always
  there and unused, so there is no migration. Not guessed from the picture's name.
- **The mascot has the run of the lawn** by day, stays in out of the rain and sleeps by
  night. It was chosen in the school's settings and never shown before.
- **The seasons show on the ground**: the lawn's green, leaves in fall and petals in spring,
  what grows on the empty squares, a holiday's own things (pumpkins, a snowman without
  snow), and string lights along the roofs through Advent and Christmas. Every picture is one
  already in the catalog.
- **Her stars stay her stars.** The stars over the campus are still only the tasks she has
  finished: no decorative stars are added to that sky, by day or night. No rainbow either: a
  rainbow in this app means something wonderful happened.
- **Try a sky.** Rain is rare at home, so the campus has "Try a sky": a time of day, a
  weather and a wind to pretend with, on the campus and in every room. It is kept only until
  the app is closed (like trying a season on in Settings), the line under the campus says it's
  pretend, and one tap goes back to the real sky.
- **How it moves.** Transform and opacity only. Rain and snow are one repeated tile moved as a
  sheet, so a downpour costs no more than a drizzle. Everything is still under Reduce Motion
  and Settings › Less motion (`tests/atmosphere.test.mjs` checks every moving class is
  stilled, and that no keyframes animate anything else). A storm's flash is a pale veil
  inside the picture, twice in nine seconds at most.

- **A tap picks a thing up while arranging.** Found while testing: a tap on a thing in a
  room picked it and let go of it in the same moment (the tap also counted as a tap on the
  empty room), so only dragging worked. A tap on a thing now stays with the thing, and the
  arrows, size, flip and colour follow, as the room's own words always said.

Not done, and why: sound (rain on the roof would need a switch and care on a phone at
school); frames from a sprite sheet for the pets, until we see what the packs hold.
## 2026-11-11 — The crop tool: a tap inside the box only selects it; the zoom comes back; a heart-shaped canvas

Jason found the crop screen still moved the crop on a click meant only to select it, and missed the zoom that
let him finish the edges close up.

- **A tap inside the box never moves anything.** The first tap already only picked the tool up, but once picked
  a tap inside the box brought the nearest corner to it, which shrank the crop. Now a tap inside only selects;
  a tap outside the box, once picked, still brings the nearest corner there; a tap on a handle only takes hold
  of it (judged where the finger went down, since the stage holds the pointer by the time it lifts). Tracing a
  shape's corners is the exception: there a tap anywhere in the box adds a corner.
- **The zoom comes back, once, on release.** This reverses the 2026-11-08 line "nothing zooms by itself", which
  fixed the jumping: that came from framing on the box as it was dragged, not from zooming. Now the view zooms
  in when a change is let go of (a drag released, a tap, a turn, a nudge, "Its own crop"), framed on the box then,
  and holds still while a finger is down. "Zoom out" switches it off for that photo; "Zoom in" back on.
- **A heart for a canvas.** Added to the shapes (`heart` in `src/lib/shapes.js`), drawn from Laurie's heart-shaped
  painting by eye, level and the same both sides, touching all four sides of its box. Claude's reading of a
  shape is unchanged (it still says "other" for one), so a heart is chosen by hand.

---

## 2026-11-08 — Hunt & gather before the fridge; ingredients picked out in cook mode; food pictures coloured properly

Jason had two dishes in the fridge and had pressed "Done shopping" several times. He
then picked two more for the next week, and the Kitchen showed one combined list for
all four. "Done shopping" was remembered on one device against that exact set of dishes,
so adding any dish brought every list back. He asked for a step before the fridge, a
list that loses what's crossed off and goes away by itself, the ingredients highlighted
in cook mode as well as the amounts, and better colours on the food pictures. He asked
that the new step's name not use the word fridge. Decided:

- **Hunt & gather.** "Add to this week" puts a dish there first: picked, still to shop
  for (`fridge.bought_on` empty, migration `20261108170000_still_to_shop`). Its shopping
  list covers only those dishes. Crossing a thing off takes it off at once (with an
  Undo, not a question); a dish waiting on nothing more goes into the fridge by itself;
  the empty card goes with a poof. "Into the fridge" moves one dish and "Done shopping"
  moves them all. What's crossed off is kept in the database (`fridge_got`), never on a
  device, so it is the same on every phone. A dish added later brings back only its own
  share of something already crossed off. Everything already in the fridge counted as
  bought the day it was added, so the four dishes there now ask for nothing.
- **"Bought N days ago" and the cook check count from the day a dish went into the
  fridge,** not the day it was picked.
- **Cook mode picks out the ingredients a step names,** in the same bold colour as the
  amounts, by matching the step's words against the recipe's own ingredient list (an
  ingredient's whole name, or any part of it that can stand alone: "salmon" from "salmon
  fillets", never "hot" or "black"). Amounts left plain ("2 tsp") are picked out too,
  never times or temperatures. The recipe page's steps do the same. The highlight has a
  lighter colour in dark mode.
- **Food pictures: the shapes.** The colour used to fill only the parts of a drawing its
  lines closed off completely, so a lime's rind, a cilantro leaf and most of a lettuce
  stayed bare (and on the dark theme, where the brown ink barely shows, they nearly
  vanished). `scripts/food-fills.py` now works the shapes out from the ink: it closes the
  small gaps where a line stops short of another, keeps only regions fat enough to be a
  real inside (so it never paints a web between two leaves), and reaches halfway under
  the lines. Thin stems stay ink, as before. The drawings themselves are unchanged
  (checked byte for byte).
- **Food pictures: the colours.** A colour used to come from the first word family that
  matched anywhere in a drawing's name, so peanuts were green ("pea"), egg whites yellow
  ("egg"), mascarpone a fish ("carp") and maple syrup and hot sauce a plain wheat. Each
  drawing's colour is now chosen for it by name (`COLOURS` in `src/lib/kitchen/food.js`),
  from one palette, and every one was checked by eye on a contact sheet of all 456.
  Fruits and vegetables with stems, leaves or a husk have those in green (`SECOND`; the
  avocado's pit is brown), so a carrot's top or a strawberry's leaves are no longer the
  fruit's colour. Accents are read ("Gruyère" gets the Gruyère drawing; it got none), and
  a nut butter is its nut.
## 2026-11-08 — Laurie's gallery finds, rotates and frames any shape; the crop tool holds still; Anna's Art

Jason, with a good library of her paintings in: the add button and "photos waiting" belong at the top;
the gallery should sort and filter more actively and rotate a few "featuring" paintings for a few days,
in charming themes made by Claude as we go (a year, cats, blue-ish ones, a rainy day because it's raining,
cozy ones, colourful and psychedelic ones before his concert); a month she writes with the year should be
read, with a one-time tool for the paintings already in; duplicates caught on import, for her paintings
and Anna's; any shape of canvas framed; the crop tool fixed (it jumped, and the first click changed it
completely) with undo and a 3 x 3 grid; autumn's animation brought back for the new photo of the painting
it came from; Pets to show its first drawing; and Anna's section renamed, since she paints too. Decided:

- **Adding is at the top of her gallery**, the shine when photos are waiting (still one shine on the
  screen), and a plain button at the bottom too when the wall is long.
- **The featured wall is Claude's, kept like a guide.** Four to eight paintings for two to four days,
  in `gallery_features`, written only by the `claude` function with the service role (information,
  not a change to the family's data, like `area_guides`); a parent can take one down or ask for
  another. Claude gets the paintings' facts, never the pictures: titles, years, months, mediums,
  seasons, colours, shapes and the words kept about each, with today's weather at home, the season and
  the coming week's **concerts** on the calendar (never a family day). It asks by itself when none is
  up, at most once a day on a device and four new walls a day. Until the function is deployed, or when
  the budget is spent, the app hangs its own from her paintings' facts (a year, a colour, the season,
  a mood), so the wall still changes every three days and nothing is invented.
- **Finding her paintings**: by colour and feel (measured from her pixels on the device:
  `palette`), by mood, what it shows, style and weather (Claude's words, `looks`), and by year,
  season, medium and shape; words can be typed; sorts are newest in, newest or oldest painted, a
  rainbow, A to Z and shuffled. Filters stay out of the address and last the visit; a painting's next
  and previous follow the order shown.
- **Claude's words about a painting are kept only once a parent says so**: on the add screen, as
  chips any of which can be taken off before "Looks right"; in the look over her gallery, with one
  tick for all of them; on a painting's page, where any word can be taken off. They are for finding
  and featuring only: never her title, year or medium, and never `subjects`, so a painting still
  stands in for a photo only where a parent has said what it shows.
- **The month by her signature** is read like the year: what she wrote first ("6/21" is June 2021,
  the American way round; "Mar '19"), Claude's own reading only when the writing gives no month,
  never from the season it shows, and only with a year. `/lifelist/paintings/look-again` is the
  one-time tool (it can be run again for any not yet looked at): it measures colours and a
  fingerprint and keeps them at once (measurements), and has Claude look again (`look-painting`)
  for months, years where none is kept, canvas shapes and words, all as suggestions to tick. About
  two cents a painting, an estimate. What it found waits on the device until saved.
- **A second photo of the same painting or drawing is noticed** by a fingerprint taken on the device
  (its light and dark on an 8 x 8 grid and its quarters' colours, `print`), compared with the ones
  already in and the others in the batch, and taken again when a crop is fixed by hand. It's a
  question, never a block: leave it out (with an Undo), add it anyway, or, for hers, put the new
  photo in the old one's place, which keeps its title, details and address. Paintings added before
  are fingerprinted from their small picture while a batch is open, or by the look over her gallery.
- **Any shape of canvas.** A shape is the frame drawn round her painting, never a cut of it: the crop
  is still the box round the painting, and the shape (round, two hexagons, octagon, two triangles,
  diamond, arch, or traced corner by corner) says which part of the box is canvas. Frames follow it
  everywhere (a clip of the wood and the picture, with a shadow of the same shape and no blur), and a
  shaped painting is shown whole in any panel rather than cut to fill it. Claude suggests a shape when
  it reads a painting; a person confirms it in the crop tool.
- **The crop tool holds still.** The causes of the jumping were found: zoomed in, the view was framed
  on the box as it was being dragged, so the photo slid away under the finger; any change switched the
  zoom on; a drag was dropped whenever a copy of the same crop came back from the family's storage; and
  a look at storage that began before a change was sent could bring the old crop back. Now the view is
  framed when the zoom goes on (or after a turn) and moves only when the box leaves the stage, nothing
  zooms by itself, a crop is compared by value, and a change sent while a look was on its way is kept.
  The first tap only picks the tool up (a ring says so; a tap anywhere else puts it down), every
  change can be undone and redone (buttons, and Ctrl or ⌘ Z, never while typing in a box), and a 3 x 3
  grid is always in the box, stronger while dragging or straightening.
- **Autumn's wind can come from any autumn painting.** The leaves were cut by a script on a computer
  from the paintings first bundled with the code; the new photo of that painting has a new address, so
  the wind lost it. A parent now cuts leaves on a painting's page with a tap (`src/lib/leafCut.js`
  does in the browser what `lift-art.py autumn` and `leaf-origins.py` did: warm, brushy foliage, leaf
  shapes, her pixels untouched, and where each came from), previews them, and keeps them; the wind
  takes leaves from any Fall or Thanksgiving painting that has them (three at most), and Home hangs it
  in autumn. Taking out a painting the wind or a bird uses now says so, and points to replacing the
  photo instead.
- **Pets always hangs the first drawing of the pets** (the one the scene was made round), and a tall
  drawing hangs narrower so it never comes down over the cats. This reverses "the newest drawing
  marked Our pets" (2026-11-05).
- **Anna's Gallery is now Anna's Art**, since she paints too. Its address stays `/drawings` and its
  table and bucket keep their names.
- **The auto-crop, left for its own branch.** Jason asked whether another tool is better at this than
  Claude. The candidate is Meta's Segment Anything (its small versions, such as SlimSAM or MobileSAM,
  Apache-2.0) run in the browser through ONNX Runtime: given a point in the middle of the photo, it
  outlines the canvas, frame and odd shapes included, and nothing leaves the device. Its cost is a
  model download of tens of megabytes the first time on each device and a new dependency; Google's
  Gemini is also strong at outlining things but would send her paintings to another company, which is
  a new privacy decision. Not started; Jason's call.
- Migration `20261108200000_gallery_shapes_months_features` (additive). Until it's run, saving still
  works without the new columns, and the screens say so. The `claude` function gains `look-painting`
  and `feature-paintings` and asks `read-painting` for the month, shape and words: deployed after the
  merge; until then the app's own walls hang and the look over her gallery measures colours only.

---

## 2026-11-08 — Every heading in the wordmark's font

Jason asked to see every heading in the "Team Hicks" font instead of the one
headings used. (He took that one for Fraunces; it was Caprasimo, and Fraunces
left on 2026-10-31.) Agbalumo now sets the wordmark, headings, the loud moments
and big numbers, so the name, the icon and every title match. Caprasimo is
retired and no longer loaded. Nunito stays for everything read or tapped.

This reverses two earlier entries: "The wordmark in the icon's font"
(2026-11-01), which kept Agbalumo for the wordmark alone, and "Upright headings:
Caprasimo, not Shrikhand" (2026-10-31), since Agbalumo leans a little. Its
lean is the one slant allowed: no italic style on top of it, and no other
slanted face. Agbalumo is narrower than Caprasimo, so no heading or big number
grew wider.
## 2026-11-08 — Anna's drawings come in many at once, and Claude may suggest a title

Jason asked for everything Laurie's paintings now have (adding many at once, an auto-crop and a crop
and turn tool, a batch that can be sent from one device and finished on another, cropping again
later) for Anna's Gallery. He also said, when asked, that Claude may make guesses, and that everyone
can use the batch screen. Decided:

- **Claude suggests, a person confirms.** For each drawing Claude suggests a working title, whether
  it's about the pets, and any day written on it, each shown with where it came from, none kept until
  whoever is adding it says it looks right. **This reverses** 2026-11-05 ("her title, the day and her
  words are what the person adding it typed, never guessed from the picture"; kept below) for the
  title, the topic and a written day. **What stays:** her words are only ever what someone types
  (Claude is never asked for them), and a name written on a drawing is never taken from it (the cats'
  names stay Jason's to type: 2026-11-05, "Pets starts as a coming-soon screen"). Only the cropped photo
  goes to Claude (Anthropic), the screen says so first, and it can be switched off. Any one in the family
  can ask for it (it's a family task, not a parent's), about a cent a drawing, an estimate, within the caps.
- **Anyone in the family adds, in a batch**, as they could add one at a time (Anna herself, or a parent
  for her). `/drawings/add` replaces "Add a drawing". A set sent from Anna's tablet waits in the family's
  storage (`drawing_inbox` and `inbox/<id>/` in the `drawings` bucket) and a parent can finish it at a
  computer: **whoever sent a photo sees and changes it, and so do the parents**, who see everyone's;
  a parent finishing it saves the drawing under Anna's name (a new policy lets a parent add a drawing
  for her). The title is still required.
- **A drawing keeps its original and its crop** (`<id>.original.jpg`, `annas_drawings.original`, `crop`), so
  its page offers "Crop it again". A crop made again is saved under new file names and the old two are
  taken away, rather than written over: the bucket has no right to change a file, and a link already
  handed out then never shows the old crop. Drawings added before this keep their details but not their crop.
- **Kept smaller than the paintings:** 3000 px at 88% (the bucket's limit is 8 MB a file), saved at 2000 px
  and 640 px as before. Migration `20261108150000_drawing_inbox`; the `claude` function gains `read-drawing`.

---

## 2026-11-08 — A photo reel for each trip, tagged by Claude

Jason: a small photo reel for each trip, uploaded by hand, in the style of the paintings
uploader (PR 21); a photo of a plant should be findable elsewhere in the app, a photo of a
dish he cooked taggable to that dish, and the same for places and birds, with as much AI as
possible so nobody has to fuss. Decided:

- **Photos belong to a town and a day**, so a stay's recap and a kept trip's scrapbook both
  gather them by their dates. They are the family's, in a private `trips` bucket read through
  signed links, never in the app's files.
- **Claude suggests; someone confirms.** Each photo is read (if left on, the default) and its
  tags arrive as suggestions; one tap, "Looks right", confirms all of a reel's. This keeps
  the rule that whatever Claude suggests is a proposal confirmed on screen, while asking for
  almost no fuss. Only confirmed tags show the photo anywhere else.
- **Where a photo turns up:** a dish linked to a recipe, on that recipe's page; a place linked to
  a place on the town's list, on its row; a bird by name, on its page in the Life List (parents,
  like all of her birds); a plant by name, in the Garden's "Plants we've seen on trips". Claude
  matches a dish or place only to titles the phone sent it, and the function drops any other.
- **Never a person.** Claude is told not to identify, name or describe anyone, and the
  function drops a subject or caption that mentions one; there is no kind for a person.
- **What goes to Claude is said on the screen:** a shrunk copy of the photo, the town, and the
  titles of the cookbook and of the places on that town's list (titles only; never Laurie's food
  rules).
- **Built beside the paintings uploader, not on it**, since PR 21 is still open: the same
  choose-many, "Have Claude read each" note, working bar and thumbnails, but photos go straight
  to storage rather than through a batch inbox. The two can share code once PR 21 is merged.

---

## 2026-11-08 — A stay's recap on Home, and what we record never vanishes

Jason, tired after a day in Temecula and then home: two places he'd added didn't save
(the lists' tables hadn't been created yet, and the only sign was a toast that vanishes),
and he wants to go back at leisure rather than do it all on the trip. Decided:

- **A recap card, named for the town**, appears on Home after a stay away, for a week
  or until put away ("Not for the scrapbook"), with the places so far, a box to add many
  at once (one a line, any day of the stay), and "Keep it as a trip" for a parent.
- **A save that fails is never lost.** A place that can't be sent waits on the phone,
  says so ("saved on this phone, waiting to be sent"), and is sent again when the app
  opens, when the phone is back online and every few minutes. A real problem (no name)
  stays on the form, in words, with what was typed kept; it is no longer a toast.
- **This changes one privacy rule, on purpose.** The position is still forgotten after six
  hours, but the phone now also remembers, for the recap, the **town and the first and
  last day of a stay away**: never a point, never a path, on this device only, for a week
  after the last day, gone on sign-out and when Notice where I am is switched off. It
  isn't a trip and reaches the database only when someone adds something. Settings says
  so, and the card says so. (This refines "no history of where anyone has been": it is
  one town and its days, remembered for a week, because Jason asked for the card.)
- **A recap can be started by hand** ("Start a recap for a recent trip", in the travel app) for a
  trip the phone didn't see: the town, an optional state, and days from the last week. Typed, so
  it's no more than the phone would have remembered; it exists because the first real trip
  (Temecula, 2026-11-07) happened before the feature did.

---

## 2026-11-08 — A batch of her paintings waits in the family's storage, so any device can pick it up

Jason wants to send the photos from his phone, go to a computer to do the cropping, and be
able to leave a set half done and carry on from another device. That reverses part of
2026-11-07 ("the photos wait on the phone", kept below), which tied a batch to one device.
Decided:

- **A batch is rows and files in the family's storage**, not on a device: a row a photo in
  `painting_inbox` (its crop, title, year, medium, seasons and where it stands) and its
  three pictures (the kept photo, the crop screen's view and a thumbnail) under `inbox/<id>/`
  in the private `paintings` bucket. Parents only, and a batch is shared: Jason or Laurie can
  carry on what the other started. Migration `20261108120000_painting_inbox`.
- **A device keeps only its own small draft** (whether to have Claude read, which photo it
  was on). Nothing of Laurie's paintings is kept in the browser any more
  (`src/lib/photoStore.js` is gone); the older on-device batch isn't carried over.
- **Changes are sent a moment after they're made and the screen looks again** when it opens,
  when it comes back into view, and every half a minute. A change not yet sent is never
  overwritten by a look. Two devices editing the same photo at once: the last one wins.
- **A reading or a save is claimed** with the time it began, so a second device doesn't do it
  too; a claim over three minutes old (that device was closed) is taken over.
- **Claude reads the photo on screen first**, then the ones after it, three at a time, with a
  ninety-second limit on each. Reading went in the order photos were added, two at a time,
  so a photo in the middle of a batch waited behind all the earlier ones. Whichever device
  sends the photos starts the reading at once, so a computer opened later finds many done.
- **Privacy is unchanged but worth saying:** the pictures waiting are in the same private
  bucket as the paintings, so a signed-in family member could open one by its link, but only
  parents see the list of what's waiting. A saved painting's kept and view copies are removed
  from the bucket (its thumbnail stays for the strip until the batch is put away, which removes
  everything of the batch's). While waiting, a photo is stored three times, a few megabytes
  in all, unmeasured.

---

## 2026-11-08 — A painting in her gallery can be cropped again and its details changed

Jason asked that a mistake found later in the gallery can always be fixed: the crop, the
straightening, the title, year, medium or seasons. Decided:

- **Her painting's page has a "Change it" card for parents**: title (and whether it's a
  working title), year, medium and seasons, saved to its own row and nothing else. Size
  stays unasked.
- **The original photo is kept in her private bucket** (`<slug>/original.jpg`, the kept copy
  at up to 3600 px, not the camera's full file), with the crop it was saved with. A
  re-crop starts from that crop; saving rewrites the two gallery files and the crop. Its
  cost is roughly the size of one photo per painting, unmeasured; the free storage limit
  is 1 GB.
- **Paintings added before this** keep their details fixable but not their crop: their
  originals were never kept. The two that came in with the code are the same.
- **It needs a migration**, `20261108090000_paintings_recrop`, two columns, additive.
- **Her painting is still only cropped and turned, never altered.** The original stays in
  her private storage behind sign-in, as the painting itself does.

---

## 2026-11-07 — Her paintings come in many at once, cropped on the phone and read by Claude

Jason is photographing Laurie's paintings and asked for a way to add them all at once: a
crop and rotate tool that walks him through every photo, with the app's own go at each
crop so he only fixes the odd ones; the year read from her signature, which she often
dates; working titles as before; the medium found too; seasons assigned; and no size,
since he doesn't want to measure them all. Decided:

- **One screen for one painting or many** (`/lifelist/paintings/add`, Jason or Laurie),
  in place of "Add a painting". Choose all the photos; go through them one at a time;
  "Looks right: add it" saves each in the background while the next comes up.
- **The crop is worked out on the phone** (`src/lib/autocrop.js`): the wall is learned
  from the photo's edges, the painting is whatever differs from it or is busy with
  brushwork, its straight edges say how far it leans (up to 12°), and the rows and
  columns it fills say where its edges are. When it isn't sure (the painting runs off
  the photo, isn't a rectangle, or is tiny) the photo says so and has an amber dot in
  the strip. So far it is tested on made-up photos only; the first real batch will
  show how it does with frames, shadows and glare.
- **The crop tool**: the box stays level and the photo leans under it; drag an edge or
  a corner, or tap where a corner of the painting is (every drag has a tap); quarter
  turns; a straighten slider; "Its own crop" and "The whole photo". The painting is
  only cropped, turned and shrunk. No perspective correction: ART-CAPTURE.md has the
  camera square-on.
- **Claude reads each photo, if left on** (`read-painting`, parents only): the cropped
  photo and its four corners enlarged. It returns what her signature says, the year
  written with it, a working title, the medium, the seasons it suits, and whether it
  lies sideways. This refines "her title, year and medium come from her, never
  guessed" (2026-11-01, kept below): the year is read from what she wrote, never
  estimated from the style; the title is a working title (`named: false`) as the first
  ones were; the medium and seasons are suggestions; and each says where it came from,
  for Jason or Laurie to confirm or change before it's saved. Claude only reads the
  photo; it is not an image generator and nothing is made from her painting. The
  screen says what goes to Claude first and has a switch. Jason asked for it, under
  Laurie's blanket yes to her paintings being used in the app.
- **No size** when adding; the column stays, for any she gives.
- **The photos wait on the phone** (IndexedDB, `src/lib/photoStore.js`) until each is
  saved, so iOS closing the app loses nothing but a photo still being got ready.
  Signing out forgets them. The gallery's shine counts the ones waiting.
- **Home keeps a season show's painting.** Seasons now come in by the dozen, and Home
  hung the newest painting of the season; that would have taken the frame from the
  painting the season's show plays from. Home now hangs the show's own painting
  (`homePainting`), and the newest of the season only where there's no show.
---

## 2026-11-07 — Our list for each town we keep going back to

Jason, on a day trip in Temecula: for places we go to many times, keep a list of the
restaurants, hikes and other things we've done there, as a reference. Decided:

- **A list for each town**, in the travel app and on Home whenever we're in that town
  (away or out and about), with its own page by id (`/yonder/town/<id>`).
- **Each place has a kind** (places to eat; coffee, wine and beer; hikes; things to do;
  shops; where we stayed; Mass), **what we thought** (loved, good, not again), **a note
  for next time**, and **the days we went**. Loved come first, "not again" last, so the
  list answers "where should we go?" and "where shouldn't we?".
- **Added by one of us, never by the phone:** "We went here" on a guide's place, a hike
  ticked off with "We did it", or by hand (a winery found on a whim). Each goes at once
  with an Undo; a half-typed place is kept on the device. The town only, never a point.
- **The guide marks what's on the list** ("♥ Loved · 3×", "✓ Been", "Not again"), and a
  trip's scrapbook shows where we went those days. The list isn't sent to Claude.

---

## 2026-11-07 — The travel app: Yonder, recipes from a trip, postcards and the passport

Phases 6 and 7 of issue #19. Decided:

- **Its own app on the Apps sheet, called Yonder** unless Admin chooses Postcards, Field
  Trip, Wayfaring or Wanderings (decision 7 left to Jason; Yonder was the recommendation).
  The address stays `/yonder` whatever its name.
- **Only what someone chose is kept**: a postcard written, a hike ticked, a place
  hearted, a packing item added, a recipe tagged. A postcard and a hike keep the town and
  the day, never a point. The scrapbook gathers these by the trip's dates.
- **Recipes from a trip (Jason's ask).** On a trip (a calendar one, a kept one, or today
  away), a new recipe is tagged to it unless unticked, and ticking it keeps the trip if
  nobody had. Cook mode can say "cooked on our trip"; any recipe's page can add it to a
  kept trip. "Bring it home" opens the Kitchen chat with the dish asked for (a parent
  sends it; Laurie's rules go as for any recipe) and offers the tag on the recipe's page.
- **Where Laurie can eat well** is a parent's ask with her rules, answered to the screen
  and never stored, so her health information stays out of the shared guide.
- **Stamps are drawn in code on cream paper** (the app's #FFF8EE), so the ink reads the
  same in light and dark; national parks are round.
- **The prayer for the road** is Psalm 120 (121) in the Douay-Rheims (public domain), the
  Angel of God, and an invocation of St Raphael, patron of travellers.
- **Left for later, said so in the plan:** road-trip bingo and "along the way" (they need
  the route; only the time-zone moment is built), the weather we had in a scrapbook,
  Anna's drawings shown in it, Openverse and Park Service photos, Caltrans read live, and
  shows near here (with the jam scout). "Two skies" is a card, not a split background.

---

## 2026-11-07 — The family sees each other's towns; a trip is kept when someone says so

Phase 5 of issue #19. Decided:

- **"Full transparency" means the town, for all three of us, while away.** Jason said
  yes to the others seeing where you are; it's read as the town (never the place in
  it), shared by your own phone once Notice where I am is on, and only while away. One
  row a person, overwritten, never a log, with a tenth of a degree the database can't
  hold more closely; it lapses twelve hours after the app was last opened there, and
  goes back on home ground, when switched off, or on sign-out. Every screen that shows
  or sends it says so. Anna's is shared like everyone's (the family reads it all); the
  Settings card says so on her phone too. If Jason meant something closer than the
  town, that's a new decision.
- **Mass near here** uses the guide's own Mass section (times only from a parish's own
  page) or the churches on the open map, on a Saturday evening or Sunday morning away,
  and says the times aren't checked.
- **A national park is recognised from the open map's park boundaries** (no list of
  coordinates typed by hand), matched to the sixty-three by name. Checking it off is a
  parent's, asked first; a new park gets the rainbow gleam.
- **A trip is kept only when someone keeps it**: "Keep this trip?" for a calendar trip
  in the ten days after it ends, or "Keep today in Temecula" while away with nothing
  planned, at once with an Undo, as an outing tied to its event. Nothing is kept from
  where a phone has been.
- **The lists' Skip puts "Away" first while away**, and the garden hears about heat,
  frost or wind at home in the next few days.

---

## 2026-11-07 — What's around here: the open map at once, Claude's guide within a minute

Phases 3 and 4 of issue #19. Decided:

- **Two layers, both kept by area.** The `around` function reads OpenStreetMap (through
  Overpass) and Wikipedia's articles near a tenth-of-a-degree cell, with Commons photos,
  a week at a time; the guide is the `claude` function's new `around-here` task, with
  web search, a month at a time. Both go in `area_guides`, a new row for every version,
  saying which place and never who asked or was there.
- **It writes itself** (Jason's decision): a phone that's away asks for the map and the
  guide by itself, once per area per day, and looks again every few seconds while it's
  written; a calendar trip's guide is asked for two days ahead. Settings says so once,
  and the card's footer every time. Only one guide is written per area at a time, four
  new guides a day at most, inside the family's Claude caps.
- **The guide is information, not a change.** It's kept like the outside services'
  answers, written by the function with the service role; nothing Claude writes
  changes the family's own data.
- **No invented places.** Claude finishes with one strict tool (`save_guide`, since a
  forced tool choice isn't allowed on the newest models and structured output isn't
  combined with web search here). Before it's kept, each place must name a source its
  own searches returned, or it's dropped; each is matched to the open map for its point,
  hours and link, and one the map doesn't have says "check before you go".
- **Photos, high quality and free:** Commons' Featured and Quality pictures first, then
  any openly licensed Commons photo (author and licence shown), then a place's own
  preview picture from its own website (checked, loaded from the site); Laurie's
  painting leads wherever a parent has said she painted the place. Openverse and the
  Park Service's photos are left for later.
- **Searches are counted at a cent each** for the app's caps (Anthropic bills each
  search; the figure is an estimate to check against its pricing page).
- **Reports counts guides and their cost, never the places**, so where we've been stays
  off Reports.

---

## 2026-11-07 — Birds where we are, and the ones that could be new to Laurie

Phase 2 of issue #19. Decided:

- **eBird hears only the area.** Away from home the app sends the birds function a
  tenth-of-a-degree cell (about ten kilometres), and the function asks eBird about
  the cell's centre. Each cell is kept an hour, like home's birds, and at most ten new
  cells are looked up a day, so a long drive can't run up the key.
- **"Most reported" there is a smaller sample:** twenty recent checklists from the
  county the cell's hotspots are filed under (home's uses forty), to keep each new
  place to about two dozen eBird calls.
- **"Could be a lifer" is worked out on the phone.** For Jason and Laurie only, the
  birds reported there this week that aren't on her life list, matched by scientific
  name (a subspecies group still matches) or common name. Her sightings never leave
  the phone for this, and with no list of hers it claims nothing.
- **The rest of the birds page stays about home**, below the cards for where we are,
  and the bird sheet for a bird seen away leaves out "nearest to home".

---

## 2026-11-07 — Away from home: the app follows us, and becomes our own travel app

Jason asked for the app to change when one of us is on a trip or about to go on one:
local weather, local birds, and a "What's around here?" guide with photos, then for
surprises that make it our own travel app. The design is issue #19. Decided:

- **It knows only while the app is open.** An installed web app gets the phone's
  location only on screen: no background location, no geofences. So it notices the
  moment any of us opens it away from home, and a trip on the calendar (an event with
  a place more than 25 miles away) tells it beforehand. Tracking in the background
  would take an App Store app; for a family app this is also the kinder way.
- **Home ground, out and about, away:** under 10 miles nothing changes (the schools
  and the parish are within 8), 10 to 25 is out and about (a line for where you are
  in home's weather), beyond 25 or in another time zone is away (the greeting, the
  date, the sun, the sky and the weather card follow). Big Bear (32 miles) and
  Temecula (44) are away.
- **Where we are is ours.** The reading is rounded to about a kilometre before it is
  kept or sent, kept only on the phone, one at a time, forgotten after six hours, on
  sign-out or when switched off. No history. Never on the wall, never in Reports.
  Settings › Notice where I am says what is asked and what goes where before iOS asks.
- **The family sees which town each of us is in (Jason: "full transparency").** On for
  all three of us, the town only, while away, and every screen that uses it says so.
  Not built yet; Settings already says it is coming.
- **The guide appears by itself.** Anyone's phone may start it, with no button, when the
  app sees we're away (Temecula for the day) or a trip is coming up; Settings and the
  card's footer say what it sends (the town, rounded coordinates, the family's interests).
- **Photos are high quality and free:** Wikimedia Commons' featured and quality
  pictures, Wikipedia, Openverse, iNaturalist, the Park Service's public-domain photos
  and places' own preview pictures, each credited; no paid photo service.
- **Recipes from a trip are part of it.** A recipe added while away or during a trip is
  tagged to the trip (unticked to leave it out), and the scrapbook and "a year ago
  today" hold them; a day away nobody planned becomes a trip only when someone keeps it.
- **The town's name comes from OpenStreetMap's Nominatim, asked by the phone** with the
  rounded position at the town's zoom and kept a month for each area, rather than
  through an Edge Function as the issue first said: nothing to deploy, and well within
  Nominatim's usage policy at a family's volume. Its credit is on the card.
- **Built first (phase 1):** the setting, the weather and sky where we are, and Coming up.
  Birds, the guide, the family's towns and the travel app follow, one branch each.

---

## 2026-11-07 — A day that's different is a quiet + and Skip under the list

Jason found the lists page's "A day that's different" section (choose a day, skip any one
thing, add something, give a list the day off) more than was needed. Decided:

- **A quiet + and Skip under the list on Home**, on the same line as the "done" pile: + opens a
  field to add something just for today; Skip offers the reasons (sick, away, a holiday, a busy
  day) and gives that list today off, which holds the streak. Each goes at once with an Undo;
  Escape or Cancel puts it away, and a half-typed item is kept on the device.
- **The same two on the lists page's today cards**, so Jason and Laurie can still add to or
  skip Anna's day from her page (her list isn't on their Home). A rested list there has "Back on".
- **The section is gone**, and with it skipping a single thing and planning a different day
  ahead. Skips already saved still count; the database is unchanged (`routine_changes` keeps
  its `skip` kind).

---

## 2026-11-07 — Early Bird and Night Owl: morning and evening lists, streaks and family challenges

Jason asked for morning and evening to-do lists for each of us, right up front on Home,
satisfying to tick, with streaks and records, family challenges that start by themselves and
can be changed in Admin, and a surprise or two. Decided:

- **The names.** "To do" was too plain. Brainstormed, keeping to the app's simple, outdoor
  words: *Early Bird & Night Owl* (Laurie's birds; the default), *Sunup & Sundown* (the sky of
  the hour), *Rise & Shine / Wind Down*, *First Light & Last Light*, *Dawn Chorus & Evensong*.
  All five are offered in Admin, so the family can pick; the words follow everywhere. Other
  ideas not built: "Ta-das", "The Rounds", "Bright Start / Soft Landing".
- **First on Home, above the weather and the sit.** The lists come straight under the
  greeting; the day's sit reminder (2026-11-05) now comes right after them. Both are things
  waiting on you in the morning; the lists are the ones the whole family keeps.
- **A list's words are its keeper's.** Only the person, and Jason and Laurie for Anna's, can
  read or change their items, a day's changes and ticks (`lists_i_keep()`). What the family
  sees is how each day went, with no words (`routine_days`): the rings on Home, the family
  page, Reports, and what the challenges read. A parent's list can hold things that are
  nobody else's business.
- **Different days are rules, not lists of dates.** Each thing says which weekdays, every
  week or every other, any day or only school days or days off (from the school calendars in
  Admin; with none, weekdays), and can take turns through a rotation. A day that's different
  has its own changes: skip one thing, add one just for the day, or a day off. The day turns
  over at 3 AM so a late evening list still counts for the evening.
- **Streaks are fair.** A day off, or a day with nothing on the list, neither counts nor
  breaks a streak. A day nobody wrote down is a miss only if something certainly came up (a
  school-days item on a day the calendar can't say doesn't count against anyone). Each
  device writes the streak through each day onto `routine_days`, so others see it without
  seeing the list (a snapshot the family's read path prefers).
- **Satisfying, not loud.** A tick springs, draws its check, bursts feathers (stars at night,
  gold for the day's golden feather, every colour on a birthday), strikes through and slips
  into the "done" pile while the rest glide up; a soft note climbs a scale with each tick
  (made by the phone, no recording; Settings can mute it). A finished morning sends the
  hummingbird looping round the screen; a finished evening sends the owl to sleep under
  stars. Milestones and new bests get the rainbow gleam (something wonderful happened) and a
  celebration; perks the bird wears for good are never taken back. A streak that ends is
  mourned once, gently ("It was your longest ever, and it still counts"), with a word of
  encouragement and "Day one. Let's go". Transforms and opacity only; still under less motion.
- **Family challenges start themselves** once two of us have finished a list on three days
  each, then every few days (Admin: relaxed, regular, lively), in a pattern of easy, a
  stretch and hard that starts with a win, never repeating the last few. Each is timed to
  suit it: weekends from Saturday, week-long ones from Monday, Moonlit on the full moon's
  nights (named, from the app's own moon), Beat the Sun only while sunrise comes after 6:40.
  A day off counts as done; someone with no evening list is only asked for the morning. The
  next is worked out the same on every device from the same rows, and the database keeps
  only the first plan of a day. A win plays a fanfare and goes on the family shelf; one that
  gets away says so kindly. Admin switches any off, changes its words and numbers, puts it
  back, adds the family's own, starts one now or cancels one. The built-in set lives in
  code (`src/lib/challenges.js`, tested); the database holds only the family's changes.
- **The surprises:** Anna's bird is an Anna's hummingbird, the bird that shares her name
  (rose crown and throat), and it says so the first time; everyone else's wears their own
  colour at the throat. A golden feather turns up on a list about one day in nine. Mornings
  finished before sunrise are counted ("you beat the sun by 14 minutes"). On a birthday every
  tick is a party, with "Take the day off". A Team Hicks day (everyone, every list) sends all
  our hummingbirds across the screen together. Tap the owl three times and it turns its head
  round.
- **Not built yet:** phone reminders when a list isn't done by a chosen time (the app has no
  push notifications yet).

---

## 2026-11-05 — The day's sit is first on Home until it's done or skipped

Jason asked for his ten-minute sit to be front and centre when he opens the
app in the morning, gone once it's done for the day or skipped. Decided:

- **The top of the feed**, right under the greeting and above everything
  else, as a card rather than a banner: it carries the day's line, so it is
  worth reading even on a skipped day.
- **Three answers, each at once with an Undo:** Sit now (finishing a sit of a
  minute or more marks the day), Done already (for one sat elsewhere), and
  Skip today. A new day asks again.
- **On for the parents by default**, off for Anna, and off whenever the
  mindful moment is: a reminder only makes sense to someone who sits. Settings
  can switch it on or off for anyone.
- **Kept on the device**, like the sit's length: it is a convenience, not
  the family's data, so it needs no table. The cost is that a sit finished on
  the phone doesn't clear the card on the desktop; "Done already" does.

---

## 2026-11-05 — Autumn is the wind; Home's Paintings card becomes Art

Jason loved how Halloween's crow left the painting and flew round the page, and found
autumn's falling leaves too like Halloween's. Decided, on his idea of wind:

- **Autumn and Thanksgiving are the wind at home.** The show reads the real wind (speed,
  gusts, the direction it comes from) from the forecast the weather card already uses:
  a calm day loosens a few leaves, a breezy one carries them across, a Santa Ana day
  streams them. A wind from the east carries leaves left, as on a map. With no reading it
  blows a calm and says nothing it doesn't know. Halloween and the Day of the Dead keep
  their falling leaves, so each season moves its own way.
- **The leaves come out of her painting, from where she painted them.** They are her own
  pixels cut out whole, so each fits back into the painting exactly; `scripts/leaf-origins.py`
  measures where, and each leaf lifts off from that spot when the gust reaches it, in the
  wind's direction across the trees. What flies is a copy: her painting stays whole.
  Leaves whose places are cropped out, or under Anna's paper, blow in from upwind instead.
- **The page is the landscape.** Leaves settle on the top edges of the cards below (on a
  phone; on a wide screen they mostly sail past), a strong gust lifts them again, and a
  quick scroll stirs them. Gusts are measured against the screen's width, so one takes
  seconds to cross a phone and doesn't race across a desktop. A handful of leaves, a few
  gusts a visit, transforms only, asleep whenever nothing is in the air, and never under
  Reduce Motion.
- **The card is "Art", both artists every day.** Laurie's painting stays the frame (the
  shows come from her paintings), with Anna's newest drawing taped over a bottom corner,
  the way a child's drawing is tucked into a picture frame: the corner away from the
  crow, and with fewer of the places leaves lift from. Each opens its own gallery. In
  autumn "Play again" becomes "A gust", and every gust makes Anna's paper flutter against
  its tape. Merging the two gallery tiles into one "Art" app was offered and left for now.

---

## 2026-11-05 — Anna's Gallery, and Pets launches around her drawing

Jason brought one of Anna's drawings ("My Cats", her three cats) and asked for her own
gallery and an animation around it to launch a Pets app. Decided:

- **Anna's Gallery is its own app** (`/drawings`), not a room inside Laurie's gallery:
  her drawings taped to a wall rather than framed in dark wood. Anyone in the family
  adds one (Anna herself, or a parent for her); whoever added it, or a parent, changes
  or takes it down, with an Undo.
- **Her pictures are private, like Laurie's paintings:** a private bucket and signed
  links, never `public/` or the app's own files. The first drawing goes in from the
  app, not the code, for that reason. The Pets launch finds the drawing marked "Our
  pets" in her gallery; until there is one it shows a place for it, not a stand-in.
- **The launch is drawn in code and her drawing is shown whole.** Cutting the cats out
  of her page would have lost their pencil and white, and altering it would break the
  rule we keep for Laurie's paintings, so the drawing hangs unchanged on a clothesline
  in a twilight scene: three cats peek over a wall (Kona white with blue eyes and one
  calico splotch on her head, Portia a mostly black tuxedo, Goldie a calico),
  hearts and stars rise as on her page, and Appa, our giant white husky and Belgian Malinois mix,
  howls at the moon. It plays by itself the first time on a device, again from
  "Watch it again", and never under Reduce Motion (the finished picture is all there
  is). Transforms and opacity only.
- **Pets starts as a coming-soon screen** (what it will hold, who lives here). The dog is
  Appa (first written as Zappa, corrected 2026-11-05). The cats' names went on it only
  once Jason had written them out himself (Kona, Portia, Goldie); a name read off a
  child's handwriting is never taken from the drawing.

## 2026-11-04 — The back link always says "Back"

The link at the top of a screen read "‹ World" (or "‹ Life List", "‹ Trips") but walks
the same history as the phone's Back, so it could land on Today when Today was where
the person came from. It now always reads "‹ Back". The parent's name is only where it
goes when the screen was opened directly, and is kept in the link's spoken label
(`Crumb`, `src/shell/Link.jsx`). Reverses nothing: Back was already history, not the parent.

---

## 2026-11-04 — "Today will be much cooler than yesterday" is always there, in capitals and a colour

The weather card's line comparing today's high with yesterday's disappeared whenever
the two were within 3°, which looked like it had been lost. It now always reads as a
sentence, "Today will be …": "nearly the same as yesterday" within 3°, "a little
warmer/cooler" from 3°, plain "warmer/cooler" from 8°, and "much warmer/cooler" from
15°, which is also set large in the display font; the high of each day follows. The
words after "Today will be" are in capitals and the colour of the change (blue for
cooler, warm orange for warmer, the muted ink for the same), with a lighter shade of
each in dark mode. The capitals come from CSS, so a screen reader says the words, not
the letters. It stays absent only when yesterday's high isn't known (`sinceYesterday`,
`src/lib/weather.js`).

## 2026-11-04 — The Kitchen's menu is recipe-box tabs

The Kitchen's menu is a row of index tabs, like the dividers in a recipe box:
square-cornered paper tabs with a small line drawing each (a fridge, an open book, a
calendar with a pencil, a checklist). The tab you're on is the cards' paper, a little
taller, joined to the strip under the row; the others sit a shade darker and lower.
The screens' own headings are back above the tabs. It replaces the magazine-style
row of big words, tried the same day. In the Cookbook, "Short list" moved to its own
line beside the recipe count, so it no longer sits against the sorts.

The tabs are on every Kitchen page (a recipe, writing or changing one, adding
recipes, the planner, the rules), so no Kitchen page has a "‹ Kitchen" link any
more: the menu is always there to go elsewhere, and the phone's Back still walks
back. A recipe and its editor light the Cookbook tab. Cook mode keeps the whole
screen and leaves with Back.

## 2026-11-04 — Day by day is drawn like Weather Underground's forecast

Jason asked for the day-by-day strip to look like Weather Underground's: each day's
column has its day and night pictures, high | low, and chance of rain, and under the
columns one temperature line runs through every hour (grey for what has happened,
red ahead), each day's high and low marked with an open circle, night shaded from
sunset to sunrise, and each hour's chance of rain filled in blue from the bottom
(`src/lib/dayGraph.js`, `DayStrip`). Each night's picture sits on the line between its
day and the next, over the shaded night, since a night runs across midnight; the day's
picture is centred in its column. Each column still opens that day's page. Day by day
sits above hour by hour in the weather card. In the hour strip the chance of rain and
the inches show only when there is some.

The blue is the chance, not the amount, as on Weather Underground: a day of 3-16%
chances shows low bumps though no rain is forecast to fall, 100% fills the graph, and
each day's highest bump is the percentage printed above it (the daily figure is the
highest hourly one). An hour the forecast gives no chance for (one long past) counts
as 100% if rain fell and 0% if it didn't. A first version drew the inches, which left
the graph flat on every day with a chance of showers.

The line is a smooth curve through the hourly forecast, not finer data: at about
four pixels an hour, fifteen-minute readings would add a pixel between hours and
nothing you could see. It bends with Steffen's monotone method (as charting
libraries do), so it passes through every hour without inventing a peak or dipping
the rain below zero; it is drawn at the forecast's tenth of a degree rather than
the whole degrees shown as figures, which had made it climb in steps; and each
column knows the hour either side of midnight, so the columns meet without a corner.
Weather Underground's own method isn't published; this is what makes ours look
like theirs.


## 2026-11-04 — The app's page is never cached, so a deploy shows on the next open

Phones kept showing an old version for up to an hour after a deploy: only files
ending in `.html` were marked `no-cache`, but the app is opened at `/` and at
addresses like `/kitchen/cookbook`, which Firebase serves (as `index.html`) with
its default one-hour cache. `firebase.json` now marks `/` and every address without
a file extension `no-cache`; the built files in `/assets/` keep their year-long cache
(their names change with every build).
## 2026-11-04 — Every change is a branch with a preview again

Jason's call: no more work straight to `main` (reverses 2026-11-01). Each change
is a branch named for its work, pushed with a draft pull request opened at once
(no need to ask), built, tested and deployed to its own Firebase preview channel
by the Preview workflow, which also checks the branch's name. Before asking to
merge, a pre-submit pass (`scripts/pre-submit.mjs`) stands in for the second
reviewer SOAR has; the merge happens only when Jason says so, and merging
deploys. A Claude Code hook refuses commits on `main` and pushes to it. The
preview shares the live database and functions, so migrations stay additive and
functions are deployed after the merge. The rule is in CLAUDE.md, "Branches,
previews and merging".

## 2026-11-04 — The Cookbook tab: shelves, sorts, search by ingredient, and picks

The Cookbook (`/kitchen/cookbook`) now has, all worked out on the device from the recipes
themselves (`src/lib/kitchen/cookbook.js`): shelves (under 30 minutes, easy on the hands,
soups and stews, pasta, salads and bowls, tacos and wraps, curries, fish, tempeh and tofu,
beans, sheet pan, Instant Pot and slow cooker, one pot, no oven, everyone loved, Anna's
favourites, not cooked yet, not in a while, and for parents only "needs Laurie's plate");
sorts (A–Z, newest, top rated, quickest, most cooked, not lately, remembered on the device);
search by name or ingredient; "what can I make with…"; a pick for tonight's weather (a hot day
wants no oven, a cool or wet one a soup); the recipes opened lately on that phone; "Surprise
me"; a short-list view; and each recipe's cooked count. A recipe page scales its servings
(amounts only; the steps keep the original) and shares itself as plain text without Laurie's
plate. Adding and writing recipes moved from the Kitchen menu into the Cookbook. Shelves, sorts
and searches stay out of the address.

## 2026-11-04 — A recipe read from a photo holds only what the photo says; recipes can be written and changed by hand

A macaroni and cheese read from a card came back with a protein group (a shallot, chili
crisp, a lemon) and an add-on for Anna that the card never had: the photo ask told Claude to
add Jason's plate and Anna's add-on "where the dish allows", and the app then named each
group by its place in the list ("Protein" for the second). The ask now says to write only what
the source says (no invented ingredients, add-ons or sections), and a group is named from
what is in it (`groupName`), or not at all. Parents can write a recipe (`/kitchen/write`,
"Write one" in the menu) or change one (`/kitchen/recipe/<slug>/edit`, the Edit button) as
text in the Kitchen's format, with a live "how it reads" beside it. The `claude` function has
to be redeployed for the changed ask.

## 2026-11-04 — A dish's pictures come from its name; the Kitchen gets a menu with the Cookbook in it

The pictures on a recipe were picked from its ingredient list, which holds flavourings
(an onion, a red pepper, a lemon) and gave wrong ones (a macaroni and cheese drawn with a
chilli, an onion and a lemon). They now come from the words of the dish's name
(`artFromTitle`, `src/lib/kitchen/food.js`): up to three, in the order the name says them,
and none rather than a wrong one. Tile and recipe page use the same function, so they agree;
the pictures stored on each recipe when it was saved are no longer read. The pills at the top
of the Kitchen became a menu (This week, Cookbook, Plan the week, Rules & preferences, Add
recipes), and the cookbook has its own screen, `/kitchen/cookbook`, one tap away.

## 2026-11-02 — "Most reported" comes from sampled checklists, not eBird's recent-sightings feed

eBird's recent-sightings call returns one line per species (its latest), so every bird
had "1 report" and the rare ones, listed first, topped the "most reported" list. The
`birds` function now reads the latest ~40 checklists made within 25 km of town (the
county feed, then each checklist) and counts how many each bird is on; "most reported"
is that count (a rare bird never appears in it), shown as "On 31 of 40 recent
checklists", and highlights use it too. About 41 eBird calls an hour, kept for the hour.
Unverified against the live service until deployed; the old cached answer shows until
the next hourly refresh.

## 2026-11-02 — Birds around us grows: a page of its own, built on eBird's public API

Home's Birds card now shows a short list (most reported this week) and, only when
one is worth it, one or two tappable "Worth a look" highlights (a rare bird reported
again and again, in a big group, or there today; nothing on a quiet week) instead of a
grid of nine, and opens `/world/birds`: birding places
(eBird hotspots, busiest first), the county's day in numbers, what else has been
reported in the county this month, where one bird was last seen near us, a line
about birding in today's weather, and a bird bingo card for Anna (nine birds really
reported this week, ticks kept on the device). All through the `birds` Edge Function
(`kind: more` every three hours, `kind: nearest` per bird, hourly) with the same key;
other birders are never named. Photos: a bird with no open-licence photo of its own
now falls back to a well-voted open-licence sighting on iNaturalist, a failed lookup
is no longer remembered as "no photo", and the birds the screens show are all looked
up. Unverified against the live services until deployed.

## 2026-11-02 — The eBird feed doesn't carry her checklists; the file is the way, and the nightly run is off

The first discover run of the API route read 1,682 checklists from the county's
feed over 30 days and found none under her display name. Most of her checklists
are at private places (Home, address-like names), which eBird keeps out of its
public feeds, so the route cannot see them. Signing in is blocked by eBird's bot
check (entry above), so the file from My eBird › Download My Data, dropped on the
Bring in her birds page, is the way to get and refresh her birds. The workflow
has no schedule now and runs by hand only; the switch in the app is kept in case
the feed ever helps.

## 2026-11-02 — The eBird sync reads the public feed through the API, never signing in

The first discover run signed in fine, but eBird puts a bot check (Anubis) in
front of a person's own checklist pages, and the job never got past it. Beating
a deliberate bot check risks locking Laurie's account, so the sign-in route is
dropped (it reverses the 2026-11-01 entry that allowed it). The nightly job now
asks eBird's official API 2.0 for each day's county checklist feed, keeps the
checklists submitted under her display name (`EBIRD_DISPLAY_NAME`, a repository
variable in the `ebird` environment), and reads each new one's contents. No
password is held; `EBIRD_USERNAME` and `EBIRD_PASSWORD` are removed. Limits: the
feed holds at most 200 checklists a day and may leave out checklists at private
places (unverified until the first discover run), so the file download stays the
sure way to get everything. History is filled in by running the workflow with
`since` (up to 400 days a run). The switch in the app stays (a parent turns the
nightly read on or off).

## 2026-11-02 — Jason may switch the eBird sync on for Laurie, as a surprise

Jason wants to surprise Laurie with her life list filled in, so a parent can
now record the yes (Life List › Birds › "Switch on for Laurie"), not only
Laurie. This relaxes the 2026-11-01 entry's "Laurie's own sign-in" condition and
is Jason's call. What stays: the card says who switched it on, either parent
can switch it off at any time (migration 20261102000500), Laurie is to be told
afterwards, and every other safeguard (24-hour hold after a rejected sign-in,
secrets only in the `ebird` environment, 150 checklists a night, no names in logs).

## 2026-11-01 — A nightly job may sign in to eBird as Laurie, with her own yes

Jason asked not to import eBird files by hand. eBird has no API for a person's
own checklists, so a scheduled job (`sync-ebird.yml`, Playwright) signs in as
Laurie, lists her checklists, and reads each new one's contents through the
eBird API. This reverses "never by signing in to eBird" (the file import stays
as a faster backfill). Conditions: it runs only while a row in `sync_consents`
exists that Laurie's own sign-in wrote (Jason cannot say it for her), her login
lives only in the `ebird` GitHub environment (limited to `main`), the sign-in
page is checked against Cornell's and eBird's own domains before the password
is typed, a run is logged before signing in and a rejected sign-in (or an
unfinished run) holds every kind of run for 24 hours, there is no retry loop,
it takes at most 150 new checklists a night, and its logs hold counts, never
names or page text. The selectors and addresses are unverified until the first
`discover` run.

## 2026-11-01 — Laurie's blanket yes covers all her paintings

Jason has Laurie's blanket consent to scan and use every one of her
paintings in the app, so "Add a painting" no longer asks for her yes on each
piece (no checkbox, and `said_yes_by` is not written; the column stays as the
record of the ones saved before). This reverses the per-painting yes in
`docs/ART-CAPTURE.md`. Unchanged: her title, year and medium come from her,
never guessed; a painting is cropped and framed, never altered; none goes to
an image generator or is posted anywhere; and a painting stays in private
storage behind sign-in.

## 2026-11-01 — World leads with a place of the day, like a weather app

World's main weather is now one of our places each day, in its own sky: the
big temperature, the hour by hour and the week there, with the next three
places named under it. Home's weather, the sky and the wild come after, and
Our Places (the map) moves to the bottom, unchanged. Only places from an hour
away outward take a turn (30 straight-line miles from home, `AN_HOUR_MILES`:
Big Bear and Anaheim just clear it, Redlands, Claremont and San Dimas don't),
in the list's order, one a day, the same on every phone: the day's number
modulo the list, so no state is kept.

## 2026-11-01 — A photographed recipe's plain-line ingredients are read

A recipe read from a photo came back with no ingredients and a fuzzy blank where
its pictures go. The format says one ingredient list "grouped by blank lines",
and the photo reader wrote them as plain lines ("3 Tbsp butter"), while the
recipe reader only knew bullets. It now reads plain lines (from the first line
that begins with an amount, any short line until the steps), and an
"Ingredients" label; a recipe with none is warned about on the review screen.
A recipe's pictures are chosen from its ingredients at the time it is shown when
none were stored, and a recipe with none shows no blank. The Claude brief also asks
for bullets.

## 2026-11-01 — Life List is built: birds from her eBird file, trips, the parks

Life List opens on **Recent** (her newest birds, the next and last outing, the
parks' progress, her newest paintings, the birds she saw on this day in other
years), with Birds, Trips, Parks and the Gallery beside it.

- **Laurie's birds come in by file, never by sign-in.** She downloads
  MyEBirdData.csv from eBird (My eBird › Download My Data) and drops it on the
  app; it is read in the browser. The app never signs in to eBird and never holds
  her password (so her "yes" for a login isn't needed, and there's nothing to lock
  out). Birds Merlin heard or photographed reach her eBird through its checklists
  and arrive with the file. Only the birds, days and places are kept, positions to
  about a kilometre, **readable by the parents only**: where she walks says where
  she is. The same file twice changes nothing. Written to eBird's documented columns
  and unverified against her own file until she first uploads it.
- **Drill-downs:** her life list, each day she birded, each month across the years,
  each place, and each bird's own story, all linked.
- **Camping trips and Disneyland trips are celebrated** (their own colours, which of
  its kind it is, the nights); trips and ordinary outings are kept. The family reads;
  the parents add. A park trip that is over checks the park off.
- **The sixty-three national parks**, checked off as we go, one starred as next.
- **Her paintings stand in for photos, only where she has said what they show.** A
  parent tells a painting what it shows (a bird, a park, a place); it is never guessed
  from the picture. Wherever the Life List would show a photo of that thing, her
  painting takes its place.

## 2026-11-01 — Autumn's leaves are cut from her two autumn paintings, at full size

The leaves that drifted down in fall were 22 to 54 pixels wide, lifted from the
bottom of her witch painting and enlarged: soft and strange. Laurie's two new
autumn paintings (a stream through a forest, a pond of reflections) give foliage
painted large enough to cut out whole. `scripts/lift-art.py autumn` cuts
leaf-shaped pieces out of the flattened photos: her own pixels and the weave of
her canvas, a soft edge and nothing more; nothing is redrawn or generated. The
sheets are drawn at their own sharpness (`px`: two sheet pixels to a screen pixel),
so a leaf is about 40 to 110 screen pixels long and crisp on a retina screen. Fall
and Thanksgiving draw from both paintings; Halloween and the Day of the Dead keep
her witch's leaves. Until the new paintings are moved into the bucket the old
leaves stand in. Both paintings are working titles ("Autumn stream", "Autumn
pond"): her titles, years and media are hers to tell.

## 2026-11-01 — The place on World says why we're looking there

A label like "Today's place" is a pattern the eye learns to skip. The big card
now opens with how far it is and how it differs from home, then a headline from
the biggest difference (rain there and dry here, snow, a 12-degree gap, wind,
night already, or "much like home today, within 3°"), then a few plain lines:
its temperature against ours, the time and light there, tomorrow there, and the
place's own line (`src/lib/placeStory.js`, from the two forecasts and nothing
invented).

## 2026-11-01 — A plan stays until it's put away; World becomes a weather app

**Plans.** Plan the week looked up the plan by calendar week, so a list that was
waiting for Laurie's "1, 3, 8" (and the recipes written from the picks)
vanished at midnight when the week turned. Jason's call: lists and recipes are
a source of truth, kept until he or Laurie specifically puts them away. The open
plan is now the newest one nobody has dismissed (`week_plans.dismissed_at`),
whatever week it was made; the recipes written for it are kept with it, on the
device at once and in the database (`week_plan_recipes`, parents only: they
carry Laurie's plate). "Put this list away" and "Start over" ask first; Start
over keeps the old plan in the database as history. The old per-week device
draft is read once so last week's written recipes come back.

**World.** It leads with Weather at home (an endless hour strip and a day strip,
three weeks back to sixteen days ahead, each hour and day with its chance of
rain, inches expected and wind) beside Our places (the three schools side by
side, recess flags, alerts, and whatever is coming up somewhere with a place
in the calendar, with its weather), then today's place, the week, the sky, the
wild and the map last. Everything opens: an hour or day (`/world/day/<date>/<hh>`,
any date back as far as the archive goes), each figure of the sky
(`/world/sky/<sunrise|golden|sunset|lastlight|daylight|shadow|moon|air>`, a year
of it as a graph to touch), each school (`/world/place/<school>`: recess hour
by hour, alerts, the last day against home). Recess flags and the air are
guesses and say so. Joshua Tree is a place; every skyline moves; the SoCal map
draws the big freeways; the Wild card has a drawing for each season and its own
site's picture (read by the `wild` function) when one is there.

## 2026-11-01 — Clear list, and the list can be texted to Anna

Plan the week gets a "Clear list" (it asks first, since it wipes the whole
list) and a per-person "Text the list" for Laurie and Anna. Anna's number is
her Apple Watch's, kept in `member_phones` like Laurie's: parents read and
change it, her own account can't see it. The message is made and sent by the
phone's own Messages, never through the app.

## 2026-11-01 — A photographed recipe is approved, and the chat can fix recipes

The first photographed recipe came back calling a dish fine for Laurie when
it held onion, red pepper and tomatoes: the photo reader had never been given
her food rules. Jason's call: fix it in the app, not in the code, and by
talking to the chat. So:

- The photo reader now gets the kitchen's context, Laurie's rules included
  (a parent's task, like the others), and returns `checks`: conflicts with her
  rules and anything it had to guess.
- Nothing from a photo is saved on Claude's word. It is shown beside the
  picture with those checks, editable, and saved only once approved.
- The Kitchen chat can open any recipe (`read_recipe`, answered in the Edge
  Function as the caller, so Laurie's plate reaches only a parent) and
  propose changing one (`propose_recipe_change`). The card shows the saved
  version against the new one, line by line; Save replaces that recipe in
  place, keeping its ratings and fridge. Rules and preferences changes show
  the same comparison. Laurie's rules are offered to the chat for any
  parent, on any recipe, not only while a rules change is being proposed.

## 2026-11-01 — Plan the week: one idea at a time, Undo instead of asking

"More ideas" asked for another ten, and ten more was never wanted. Jason's
call: two smaller moves instead. "Add an idea" asks Claude for exactly one;
"Refresh the list" keeps the picked ideas in their places and swaps the
rest. Each idea has a ✕ that takes it off at once, with an Undo toast for a
few seconds rather than a yes/no question; only "Start over", which wipes
the whole list, asks first. The busy line ("Asking for ideas…") moved from
the bottom of the page to a pill at the top of the screen, so it is seen
from wherever the button was tapped. New ideas are told what is on the list
and what was taken off it this visit, so none comes straight back.

The undo toast is written fresh for this app (`src/ui/Toast.jsx`): the idea
came from SOAR, the code did not.

## 2026-11-01 — Laurie's food rules no longer need her sign-off to reach Claude

Reversing the earlier rule that Claude receives Laurie's food rules only while
her own switch says yes. Jason's call: a separate sign-off was thoughtful but
unnecessary in this household, and it left Claude planning without her rules
whenever she hadn't signed in to flip it. Now the rules go to Claude whenever a
parent (Jason or Laurie) plans the week, writes recipes or asks in the Kitchen
chat, so every dinner's core satisfies them. What stays: only Jason and Laurie
can read them, they go on no one else's request (Anna's chat questions carry
none), they never reach the wall or the repository, and the screens say they
are sent. The `ai_consents` table is no longer read and its rows are kept.
The earlier entries on this ("Claude everywhere" and the kitchen's) stand as
the history.

---

## 2026-11-01 — Text the week's ideas to Laurie; fish from an ordinary supermarket

The week's one-line ideas are numbered, and one tap opens Jason's own Messages
with the list for Laurie, so she answers "1, 3, 8" and he types that back to
pick those. The message is made and sent by the phone's messaging, never by
the app's servers. Her number is kept in its own table readable by parents
only, and without it the same button still opens a message and lets him choose
the recipient. Separately, the Kitchen's standing brief now says fish and
shellfish must be kinds an ordinary Southern California supermarket stocks all
year (Trader Joe's first), never trout and nothing that needs a fish market;
tastes such as Jason's dislike of tahini belong in the saved kitchen
preferences, which every request already carries.

---

## 2026-11-01 — The tab bar sits close to the bottom, and the sky always reaches it

The floating tab bar rode about 44 points above the bottom of an iPhone (10px
plus the whole home-indicator inset), its padding was generous, and on Kitchen a
plain band of page colour showed under it: the sky layer is `position: fixed;
inset: 0`, which is only as tall as the layout viewport, so when that comes up
short of the screen (a browser's own toolbar, a keyboard that left the layout
short) the page's flat background showed through and the bar looked pushed up.
The sky now has `min-height: 100lvh`, the tallest the screen can be. The bar
floats 4px plus 40% of the home-indicator inset above the bottom, with 4px
padding and 48px tabs (58px tall), and everything that floats above it (the
Ask button, the timers, the Apps sheet, the page's own bottom padding) is
placed by the same two numbers, `--tabbar` and `--tab-bottom`. Unverified on a
real phone: the band was not reproduced, and this fixes its likely cause.

---

## 2026-11-01 — The page fades into the sky under the status bar

On an installed iPhone the app draws under the status bar (`viewport-fit=cover`
with a translucent bar), so a card scrolling up ran straight behind the time and
battery and made them hard to read. As in Apple Podcasts, a strip of the same sky
now lies along the top, solid behind the status bar and fading out just below it
(about half the status bar's height again), so what scrolls up dissolves into the
sky. It appears only once the page has scrolled, so nothing at rest is dimmed, it
copies the sky exactly (light and dark), and it is as tall as the device's safe
area, which is nothing on a computer or in Safari's own bar. Unverified on a real
phone: it was checked in a browser with the safe area set by hand.

---

## 2026-11-01 — The leaves rest at the top and let go one at a time

Her leaves used to fall all together, once a day, in a burst that was over in
ten seconds. They now rest along the top edge of the screen, seven of them,
half out of sight, and while you browse one lets go every nine to seventeen
seconds and drifts down slowly (twenty to twenty-eight seconds; slower still
on the Day of the Dead), swaying and turning, while a new leaf fades in at its
perch. They wait while the app is in the background, stop after thirty in a
visit, and are absent under less motion and on the sit and cook screens.
Settings' "Play it" and the Paintings card's Play again let a few go at once.

---

## 2026-11-01 — The crow starts at the top and leads you down

The crow used to wait until the painting was well in view, so on a phone it
began only after you had scrolled to the witch and the effect was lost. Now,
once a day on each device, it starts a second after Home opens, flies over
the top of the page, and as it dives the page glides down with it, so the
witch is centred as it lands. Anything the person does (a scroll, a touch, a
key) ends the gliding at once and the crow lands where the painting now is.
It is slower again, nine seconds, and still flaps at its natural rate. Under
less motion, nothing moves.

## 2026-11-01 — Sign in with a password; the emailed link is the backup

The first sign-in on a phone hit Supabase's email limit: its built-in sender
allows only a few emails an hour, and an emailed link also opens the
browser rather than the installed app on an iPhone. So the main way in is an
email address and a password (Supabase knows people by email, so the email
is the username), which costs no email, works in the installed app, and
can be remembered by the phone's password manager. The emailed link, or
its code, stays as the way in for anyone with no password yet or who has
forgotten it. A password is set in Settings once signed in. The device
keeps none of it: only the email is remembered as a draft. Jason chose a
low bar for it, four characters of any kind and no character-type rules,
because this is a low-security family app; Supabase's own minimum (6 by
default) is the only floor beneath that.

## 2026-11-01 — Back to main, for the moment

The day the app went live was also the day of the most setup, with many
small fixes arriving a few minutes apart, and a branch and a pull request
for each was more to keep track of than the work itself. So, for now, work
goes straight to `main` again and each push deploys. The branch rule below
stays written down for when Jason says branches are back: one branch at a
time, a draft pull request only after asking him.

## 2026-11-01 — One branch for each piece of work

Now that the app is live at hicks.web.app, nothing is committed straight to
`main`: each piece of work gets its own branch, named for what it does, and
its draft pull request gets a preview link to try on a phone. A draft pull
request is opened only after asking Jason, branch by branch, and generally
one branch is in flight at a time. Merging to `main` deploys. Until it went live, small finished steps went straight to
`main`.

## 2026-11-01 — The whole app is behind sign-in

Reversing the first arrangement, where each screen asked for a sign-in for
itself and Settings held the form: nothing in the app shows until someone
has signed in and the database says the address is on the family list
(`is_family()`, the same check every table makes). Before that there is one
screen, the wordmark and an email box; no tab bar, no places, no calls to
the database. A signed-in address that isn't ours sees only "Not on the
family list" and a way to sign out. The email brings a link and a code: the
link for a browser, the code for the installed app, because on an iPhone a
link opens Safari and signs in Safari rather than the app. A development
copy with no database connected still shows the app, so it can be looked at
before anything is set up; a hosted copy built without the database's
address says so rather than showing the app. A sign-in failure says what it
tried to reach, because "Failed to fetch" almost always means the address
the app was built with is wrong.

## 2026-11-01 — Settings, Admin and Reports are plain icons

Settings, Admin and Reports had a grey tile each, which made them look like
more apps. They are plain line icons now, like Home and Calendar, at the
foot of the Apps sheet and of the rail. (This reverses "one quiet slate" in
the entry below on Admin; the apps keep their coloured tiles.)

## 2026-11-01 — The live address is hicks.web.app

The Firebase project (`hicks-app-1b1a5`) has a Hosting site of its own,
`hicks`, so the app lives at https://hicks.web.app rather than at the
project's default address, and `firebase.json` names it. The deploy key is
the secret `firebase init hosting:github` made, which it names for the
project, so the workflows accept that name as well as the plain one rather
than asking for a rename that can't be done without the key's value.

## 2026-11-01 — Mass times from the parish's own website

Sacred Heart's times come from sacredheartrc.org, read once a day by the
`parish` function, so the app has what the parish last posted rather than a
diocesan listing that may be out of date. The page is read as text: the
lines under a Mass-times heading, each day or range of days and its times,
with what each says about itself (Spanish, ASL, the vigil). Every weekday
Mass, and Saturday morning's, is marked **Daily Mass**; Saturday evening's
is Sunday's vigil. A week that differs from the last is kept as a new
version, never written over; a reading that doesn't look like a parish's
week is never kept, and the app goes on with the last good one, or the
diocese's listing marked unchecked. The reader was written to the usual
shape of a parish page without seeing this one (it couldn't be reached from
where it was written), so Admin › Mass times shows exactly what it read.

## 2026-11-01 — The schools beside home, and the birds round town

The schools' weather comes from the stations Jason chose (Kordyak SE685,
Wayne Ruble 980SE, SOAR NGC08), through Synoptic's free Open Access tier,
and home's from the station nearest the house, set in Admin and kept only
in the database. A station quiet for 90 minutes hands over to an airport
(Ontario for the Fontana schools, San Bernardino for SOAR), and the screen
says so rather than showing an old number as new. The `stations` function
keeps the last answer and asks at most every quarter hour, so a busy day
can't run through the free tier.

Birds around us is eBird's public sightings within about ten miles of the
town's centre (never the house), the notable ones a little further out and
first, in green. Photos are iNaturalist's, only under a Creative Commons
licence, each with its photographer's credit, in place of the Macaulay
Library embeds first planned: those need an embed per photo, and
iNaturalist answers a species name with a licensed photo in one request. A
sighting at a private location keeps its bird and its day, never its place.

## 2026-11-01 — Labels beside their places, tiles below, freeways round home

The map's names moved from bands at the top and bottom, joined to their
pins by long lines, to beside their own pins, bigger, each with its weather
now (and its time, abroad). Each label tries the sides of its pin, close
first, then a little further out with a short line, so crowded places still
read. The list below became tiles with what's happening there right now:
the weather, the day's high and low, the next sunrise or sunset, wind and
rain when they matter, and how far, or how far ahead. Around home draws the
freeways, so the map reads like the drive: Natural Earth's roads,
renumbered where it numbers them wrongly here, and the 210, which it lacks,
traced by hand. Each freeway's number slides along it to a spot no label
covers.

## 2026-11-01 — Admin, tools at the foot of Apps, and a light switch on Home

Setup is called Admin, at `/admin` (`/setup` still opens it). Settings,
Admin and Reports have icons, one quiet slate for all three, at the foot of
the Apps sheet and of the computer's rail. The button at the top of Home is
a sun or a moon that switches between light and dark in one tap; Settings
still offers the device's own. The paintings card has **Play again**: the
crow flies and the season's leaves fall once more. The glow's small replay
dot carries a replay arrow, so it says what it does.

## 2026-11-01 — The wordmark in the icon's font

"Team Hicks" at the top of the rail is set in Agbalumo, the font of the
home-screen icon's H, so the name and the icon match. It's the one place
Agbalumo is used; headings stay Caprasimo.

## 2026-11-01 — Flat apps, and moving rooms

The apps' icons were too soft and glossy for what they are, and too round.
They're flat now: a solid deep colour, nearly square corners, a thin outline
set just inside the edge and a glow of their own colour that widens when
pointed at or focused. The academy keeps the glossy 3D tiles for its kinds
of room, because that's Anna's and meant to be captivating, and they move:
each floats a little, a streak of light crosses it every few seconds, a halo
of its colour breathes behind it, and its picture breathes; under a pointer
it lifts and turns toward you, and a picked room pops. Each starts at a
different moment, so the grid ripples rather than pulses. All of it is
transform and opacity, and it stops under less motion.

## 2026-11-01 — Apps, a sheet, instead of Us

The fifth tab is **Apps**, and it opens a sheet rather than a page, the way
SOAR's new layout opens its Modules: a grid of the apps (Journal, The
Academy, Life List, The Gallery, Jams, The Garden) over whatever you were
looking at. Closing it leaves that screen as it was; a tile opens its app,
and Back from the app returns to where you were. The tab stays lit while an
app is open. On a computer the rail lists the apps under an "Apps" heading,
with no sheet. Every app has its own address now (`/journal`, `/garden`
joining `/academy`, `/lifelist`, `/jams`), and none has a Back link to a
menu. This replaces the Us page from earlier the same day; the code is our
own, written fresh, with only the idea taken from SOAR.

## 2026-11-01 — Outdoor tones, and cream for white

Us's tiles came down from bright to the mockup's own muted, outdoor tones:
the journal plum, the academy ochre, Life List deep sea, the gallery rust,
Jams lake blue, the garden moss. The academy's kinds of room stay bright:
it's Anna's, and it's meant to be loud. And the app's white is its cream
again everywhere words or icons sit on a colour (buttons, chips, the
icons, the switches' knobs, the shine), as `--on-colour`, where some had
drifted to pure white.

## 2026-11-01 — Icons on coloured tiles

The Us page's emoji were swapped for line icons drawn like the tab bar's,
each on a tile of its own colour (journal violet, academy amber, Life List
teal, the gallery rose, Jams indigo, the garden green), the way a phone's
app icons are: a gradient, a sheen, a soft shadow in its colour. The
computer's rail shows them small beside each name. The academy keeps its
emoji for the kinds of room, but each now sits on the same kind of tile in
its own colour, and the room buttons became proper cards: a tint of their
colour, a lift under the pointer, and a ring and a tick when picked. The
tiles' corners are rounder than the app's nearly square ones, because
they're icons, not controls.

## 2026-11-01 — Light and dark

There's a dark mode, chosen in Settings (Light, Dark, or like this device,
which follows a phone set to switch at sunset). The paper cards turn to a
warm dark brown, buttons to cream, and the hour's sky stays behind
everything, dimmed to evening, so dark still shows the time of day. The
maps have their own dark colours; the rooms, scenes and Laurie's paintings
keep theirs. The theme is set before the first paint, so the app never
flashes the wrong one.

## 2026-11-01 — Five tabs: Home, Calendar, Kitchen, World, Us

Seven tabs was too many for a phone (six was already the most it held
well), and the app keeps growing. Now there are five, the same for all
three of us: the four places we share, and **Us**, which holds everything
that's ours: the journal, Anna's academy, Life List, Laurie's gallery,
Jams and the garden. Life List, Jams and the academy keep their own
addresses, and the Us tab stays lit inside them; the journal and the
garden moved from under Home to `/us/journal` and `/us/garden`, though
their cards stay on Home and the sit still leads to the journal. On a
computer the rail lists what's under Us beneath it.

A tab of each person's own (the academy for Anna, Life List for Laurie,
Jams for Jason) was considered and set aside: Jason wanted the bar the same
for everyone, with Us as the way in. This replaces the seventh tab added for
the academy earlier the same day.

## 2026-11-01 — The icon: Agbalumo's H

Jason picked number 7 of the ten font H's: Agbalumo, a typeface named for
the African star apple (agbalumo in Yoruba), white on the evening sky. It
replaces the ChatGPT sprout, so the app's icon is no longer AI-made. Its
Android version is drawn from the font too, the H a little smaller on the
same sky, rather than shrinking the picture onto an extended sky, which
left a seam around the glow.

## 2026-11-01 — A private journal, after the sit

Jason journals after his morning sit, and asked for the app to send him
from one to the other.

- **Each person's own.** Only its writer can read a journal: the
  database has no parent or family override, and no Edge Function reads it,
  so it never goes to Claude. Home says only that today's page is written or
  that a note is waiting, never a word of either.
- **His shape, from his own journal:** the date, the day's question and its
  answer, anything else on his mind, then Gratitudes, numbered. Each weekday
  has its question, from his two sets (the school year's: Set the target,
  Reach out, Clear the friction…; and summer's), changing with the season.
  He can pick a set, write his own seven, or have none. A child's journal
  starts with gratitudes only.
- **After the sit,** the end screen gives the morning's sky (when the sun
  came up, where the moon is) and "On to your journal" until today's page
  is written. Settings can turn that off.
- **Looking back:** this day in other years; every page, searchable; and
  what he's grateful for most, a cloud of the words that come back, each
  opening the days behind it. On the journal's birthday, it says so.
- **Notes to your future self:** written now, sealed, opened on their day
  (or some surprise morning three to eight weeks on), waiting after a sit.
- **Outlets:** his list of what brings him back to himself, in groups, with
  "pick one for me".
- **Bringing it in:** the journal he's kept in a Google Doc was read once,
  turned into an import file outside the repository, and handed to him;
  nothing of it is in this repository. The app also reads a
  Doc downloaded as plain text, and gives the whole journal back as a file.

## 2026-11-01 — Anna's academy

Jason's long-held idea: a fantasy school designed and run by Anna, built
room by room. A place of its own, the seventh tab.

- **Isometric, and hers to build.** She names it, picks any of 21 kinds of
  room from the start (her office, classrooms, a Hall of Fame, a library,
  a cat café, an observatory, a chapel, a pool, a courtyard…), and arranges
  the campus and every room: a tap and arrows on a phone, or a drag. Each
  room comes furnished, and is full of detail: a window on the real sky, a
  clock with the real time, the real moon in the observatory, shelves of
  books, curtains, stained glass, string lights.
- **Celebrating her comes first.** A task done lights a star over the
  campus. A goal has steps and ends in a trophy. An A, or a grade better
  than the last in that class, earns a medal or a ribbon; a dip is never
  mentioned. Anyone can cheer her, for anything, and she can cheer herself.
  All of it lands in the Hall of Fame, and a fresh cheer shows on Home for
  the whole family.
- **Art:** Microsoft's Fluent Emoji (MIT), 245 of them, drawn once to small
  WebP files with the licence beside them; the rooms are drawn in code. The
  family can add pictures of its own (a pack bought for her, her drawings),
  each with its licence written down (docs/ACADEMY-ART.md).
- Grades go in by hand until QParent is connected (docs/PLAN.md).

## 2026-11-01 — Rooms indoors are plants from the side

A room's plants aren't a map to arrange: they line up along the floor by
the window, biggest first, each drawn as its kind (13 kinds), at its size,
in its pot. The kind is guessed from the name until chosen.

## 2026-11-01 — Maps in natural colours

The pastel continents were the content colours, not nature's. Now land is
green, the great deserts sand with a hint of dunes, the great forests a
deeper green, the far north tundra, the ice and the highest snows white,
and every big range a row of little brown peaks with white tips. Near home,
the land runs from coastal green to desert tan, and the peaks take snow
from November to April. Drawn simply: a hint of each formation, not a
survey.

## 2026-11-01 — A question for the dinner table

Each evening, one question for the table on Home, the same for all three
of us, never the same two nights running.

## 2026-11-01 — Ten more H icons, from fonts that are organic in themselves

Jason's follow-up: no sprouts or leaves added to a letter. Instead, find
fonts that already have something organic about them, however subtle, and
cast the net wide. About 120 display faces on Google Fonts were tried as a
plain white H on the icon's gradient. These ten are organic, read at
home-screen size, and aren't plain; they are side by side in
`compare-h2.png`:

1. **Matemasie:** a seed opening into its first two leaves (and a heart).
2. **Rubik Microbe:** built of cells.
3. **Rubik Wet Paint:** still wet, dripping off the brush.
4. **Rubik Bubbles:** foam, or a cumulus cloud building.
5. **Hanalei Fill:** two stalks of bamboo, knuckled at every node.
6. **Darumadrop One:** ink soaking into paper fibre, every edge ragged.
7. **Agbalumo:** named for the African star apple, with ripe, swelling
   curves.
8. **Rubik Beastly:** furred, or a thistle head.
9. **Akaya Kanadaka:** two knobbly twigs, lashed together.
10. **Rubik Moonrocks:** pumice, stone full of holes.

Each is the font's own H, nothing added, scaled into the same box as the
first three (`scripts/draw-h-icons.cjs`). All ten are under the SIL Open
Font License (read from each font file), which lets a picture of a letter
be used as an icon. Rubik Puddles and Moirai One were set aside because
their hairline outlines vanish at home-screen size.

## 2026-11-01 — Our crucifixes, illustrated, on the days about the Cross

- **The family's own crucifixes** appear on the Church card on the days
  that are about the Cross:
  - Ash Wednesday;
  - Palm Sunday;
  - Good Friday;
  - the Exaltation of the Holy Cross;
  - the Sacred Heart;
  - and, quietly, the Fridays of Lent.
- **Each is drawn from our own crucifix,** photographed on a plain
  background and made into a flat, inked illustration by
  `scripts/lift-art.py illustrate`. That step finds the photo's own
  colours, flattens them, outlines where they meet, and clears the
  background; it is not an image generator.
- They wait on the photos (docs/CHURCH-ART.md), then live behind sign-in
  like the paintings.

## 2026-11-01 — A few surprises

- **Tonight's sunset,** on Home through the afternoon. The forecast's
  clouds at the hour of sunset (low, middle and high) read the way sky
  watchers read them:
  - "Likely glorious": high clouds to catch the colour and a clear
    horizon;
  - "Probably hidden": low cloud on the horizon;
  - "Clean and golden": a clear sky.

  It says when golden hour starts, and that it's a guess from the
  forecast, not a promise.
- **Days off coming,** on Home when one is within four weeks. For each of
  us with a school calendar, it shows the next day off by name and how
  many school days are left before it. It's read from the approved
  no-school days, so it is only as right as the calendars.
- **This day in jam history,** on Jams: shows taped on today's date in
  years gone by, from Relisten and the Internet Archive. The family's
  bands come first, the Dead first of all, each a tap from playing. The
  shape of Relisten's answer is unverified until it's seen live; if it
  can't be read, the card links to Relisten's own page for the day.

## 2026-11-01 — Three H icons to choose from

Jason's idea: a white, blocky H in a leafy, organic style, on the gradient
the icon has now. There are three options in `docs/icon-options/`, side by
side in `compare-h.png`:

- **A, sprouting H:** a seedling rises from the crossbar.
- **B, leaf H:** the stems are two tall leaves, joined by a vine.
- **C, Caprasimo H:** the app's own display face, with a leaf unfurling
  from its shoulder.

They are drawn in code, not made by an image generator. The sprout stays
in use until one is chosen; switching is one command
(`scripts/make-icons.mjs`).

## 2026-11-01 — Colourful maps

The family loves colour, so the maps have more of it, though no more
detail:

- **The world:** each continent in its own soft colour:
  - coral for North America;
  - green for South America;
  - lavender for Europe;
  - gold for Africa;
  - rose for Asia;
  - sea-green for Oceania;
  - ice for Greenland.

  The continents are cut along longitude and latitude bands by
  `scripts/make-map.mjs`, with one coastline drawn over them all. The sea
  is a deeper blue with faint waves, and the night side shows more.
- **Southern California:** the land shades from green at the coast to gold
  inland. The mountains' peaks are purple, with snow on Baldy and San
  Gorgonio in winter. The lakes are turquoise.

## 2026-11-01 — Hosting on Firebase, previews on every pull request, paintings behind sign-in

- **Firebase Hosting, on the free Spark plan,** serves the app; Supabase
  keeps the data.
- **Merging to `main` deploys.** Every pull request, drafts included, gets
  its own preview link, posted on the pull request for a week, so work in
  progress can be tried on a phone. Previews skip docs-only changes and
  cancel themselves on a new push, to keep Actions minutes down.
  Pull requests from forks never get the deploy key.
- **Laurie's paintings live behind sign-in:** a table and a private bucket,
  read through week-long signed links (docs/PAINTINGS-STORAGE.md has the
  options weighed).
  - The paintings that came in with the code show only in a development
    copy, and `firebase.json` leaves them out of every deploy.
  - A parent moves them into the bucket with a tap.
  - A new one is added in her gallery, and can't be saved without "Laurie
    said yes".
- **The morning's setup is written down in order:** docs/MORNING.md.

## 2026-11-01 — The garden, from Home

- **The garden lives under Home** (`/home/garden`), with a card on Home
  for today's jobs.
- **Maps, not plans:**
  - **Areas:** the back yard, the patio, a room inside, each drawn
    colourfully: a mown lawn, or a room's wooden floor lit from its window.
  - **Spots:** beds and raised boxes in soil, with rosettes and a few
    blooms; terracotta pots; trees from above; the hummingbird feeder; the
    bird bath; paths; compost.
  - **To arrange:** drag on a desktop or with a finger, or choose a spot,
    tap Move and tap the map. Nothing needs a mouse.
  - The maps never hold an address or coordinates.
- **Care is worked out, not typed:**
  - **Watering:** each plant has its own rhythm, a day sooner at 95° or
    more, and is skipped when rain is likely.
  - **The feeder's nectar:** changed every 2 days at 90° and over, every 6
    when it's cool.
  - **The bird bath:** fresh every 2–3 days.
  - **Warnings:** wind (bring light pots in), heat, and frost (cover, and
    water the day before).
  - "Done" is one tap.
- **Photos stay in a private bucket** (the family only, signed links). One
  goes to Claude only when someone taps "Have Claude look", and the
  screen says so first. Claude names the plants, judges their health,
  and gives care for this climate and month. Its answer is kept with the
  photo.
- **What to plant each month** is a general guide for inland Southern
  California, with UC IPM linked for pests and problems.
- **The garden feeds the Kitchen:** picks logged in the last ten days are
  part of what Claude knows when it plans or chats.

## 2026-11-01 — The Kitchen's week, its rules, and Claude to talk to

- **The whole weekly workflow is in the app** (docs/KITCHEN.md):
  1. Ask for ideas: a number, and free words added to the ask, like
     breakfasts.
  2. Pick from them, and ask for more if you like.
  3. Have the picks written in Jason's format.
  4. Save them to the cookbook and the fridge.
- **The preferences and Laurie's food rules can be changed any time,** each
  change kept as a dated version. The rules stay Jason's and Laurie's
  alone, and go to Claude only while Laurie's own switch says yes.
- **Claude is a tap away anywhere in the Kitchen.** It proposes and the
  family confirms: nothing it suggests is saved until someone says so on
  screen.
- **The model is always "the latest Sonnet",** looked up from Anthropic's
  Models API each half-day. The app never names a version, so it keeps up
  with Anthropic's releases without a change here. That holds everywhere
  the app uses Claude.

## 2026-11-01 — Anything can come in as a picture, a paste or a drop

- **One way in, everywhere a file or a picture goes** (`src/ui/Dropzone.jsx`):
  - choose a file;
  - take a photo (on a phone);
  - paste it: a screenshot on the clipboard, anywhere on the screen while
    the drop zone shows, or with its Paste button;
  - drag it in on a desktop.

  Pasted text goes where text is wanted. Pictures are shrunk on the phone
  before they're sent.
- **A calendar from a picture** (Setup): a screenshot of a school calendar,
  a photo of a flyer, a PDF from an email. Claude reads the dates; a
  parent ticks the ones to keep; they go in under a source of their own,
  marked "Read from a picture", good until its last date.
- **A new event from a picture** (Calendar): an invitation, a ticket or a
  flyer fills the form in, for checking before it's saved.
- **A recipe from a photo or screenshot** (Kitchen › Add recipes): Claude
  rewrites it in Jason's format, faithfully, for him to check before
  saving. Obsidian files can be dropped in several at once.
- **Every one of these says on screen** that the picture goes to Claude
  (Anthropic), before it is sent.

## 2026-11-01 — A morning sit, and the teaching taken lightly

- **The breathing pause becomes the morning sit** (`/home/sit`): one short
  line to clear the mind and a timer, nothing else. The lines are from the
  Dhammapada, the suttas, old Zen sayings and Thay. It's ten minutes
  unless changed: a −/+ by the minute, with 5, 10, 15, 20 or 30 a tap
  away, and it remembers the last length. The bowl sounds at the start
  and end. The screen stays awake and dark; a faint ring fills as the time
  goes, and a tap shows or hides the minutes left. "End" stops early.
  There are no breathing instructions; Jason sits ten minutes most
  mornings and doesn't need guiding.
- **The teaching comes lightly, for someone who reads about Buddhism and
  doesn't practise it as a religion:**
  - On Sundays, Home's mindful card gives a word on one idea, in a few
    plain sentences, with one small thing to try that week. The ideas are
    impermanence, the middle way, interbeing, loving-kindness, the four
    noble truths, right speech, beginner's mind, equanimity, sympathetic
    joy, compassion, the present moment and the three jewels.
  - Other days it gives a line.
- **Only two Buddhist days on the calendar,** so each means something:
  - Vesak, on May's full moon;
  - Bodhi Day, on December 8.

  Each says what it is and offers a small practice. Thich Nhat Hanh's
  Continuation Day, his remembrance and Nirvana Day are gone from the
  calendar.
- **The season's show never plays over a sit, or over cook mode.**

## 2026-11-01 — Seasons move instead of colouring the sky

This reverses the seasonal wash of 2026-10-31.

- **The sky keeps its own colours all year.** The light wash of each
  season's colours over the sky is gone, and so is the painting faded
  along the bottom of every screen.
- **Each season shows itself as an animation, almost always from Laurie's
  paintings.** Once a day, a moment after the app opens, something she
  painted moves across the screen, over everything, never taking a tap,
  and not at all under less motion.
  - **Fall, Thanksgiving week and Halloween:** the leaves round her witch,
    lifted out of the painting by `scripts/lift-art.py leaves`, fall
    across the screen, swaying and turning.
  - **Día de los Muertos:** the same leaves drift down slowly, like
    marigold petals.
  - The crow still flies on Home's panel.
- **A season with none of her paintings has no show,** and Settings says
  so. It waits for her to paint one rather than taking stock art.
- **Settings › The season's show** switches it off. **Try another season**
  plays any season's show, and hangs its painting on Home, for that visit.

## 2026-11-01 — Answers from the family, and small changes

- **Places stay well-labelled places;** no "why it matters" lines.
- **The schools and the parish are pinned at their real buildings:**
  - Wayne Ruble, from a school directory;
  - SOAR, from the US Census geocoder, as SOAR's own app uses it;
  - Sacred Heart, from its Plus Code.

  Kordyak stays at the town's centre until it is geocoded. Home stays the
  town, as ever. Places sharing one spot fan out round it.
- **Anaheim's maps search is just "Anaheim, CA".**
- **Lancaster joins SoCal:** the Antelope Valley, with Joshua trees, a
  poppy bloom in spring, wind turbines on the far ridge, and the San
  Gabriels from the north.
- **"Must buy" becomes "Probably buy":** there may be scallions left over.
- **The Eiffel Tower is drawn as an open lattice:**
  - legs braced in zigzags;
  - the great arch;
  - its two platforms;
  - the shaft to the mast.

  The sky shows through.
- **Anaheim's fireworks open with a trio:** one large round burst and two
  smaller ones rising out of it, up and to either side, at about 60°,
  just overlapping it.
- **The crow starts small and far off,** and grows as it flies nearer,
  until it settles at its painted size. Its replay is a quiet little bird
  in the corner.
- **Hosting is Firebase,** on its free tier.

## 2026-10-31 — Laurie's first painting: the witch and the crow

- **Laurie's gallery** lives in the Life List (`/lifelist/paintings`, each
  painting at `/lifelist/paintings/<slug>`), framed and hung on the evening
  sky, newest first. It grows as her paintings are photographed
  (`docs/ART-CAPTURE.md`); each is a line in `src/lib/paintings.js` and its
  files in `public/paintings/`.
- **A "Paintings" panel on Home** (and on the Life List) shows the season's
  painting, or her newest, clipped to its heart, and opens her gallery.
- **The crow flies.** Once a day, when the panel comes into view, the crow
  leaves the painting, takes a jaunty turn round the whole screen (a loop
  included), and comes home to its place by the witch's hand. The small
  bird button sends it again; under less motion it only fades out and
  back. It is moved by transforms alone, over everything, and never takes
  a tap.
- **Her painting is never changed.** The crow is lifted out with
  `scripts/lift-art.py`: her own sky is filled in behind it from its
  surroundings (no image generator), and the crow is kept as a soft-edged
  cut-out. The two composite back to the painting to within about 2 of 255.
  The patch shows only while the crow is away; at rest the app shows her
  painting itself.
- **Halloween is her painting:** its art, and a palette taken from it (the
  glowing orange sky, the ember-red ground, the witch's olive robe). **Fall
  takes its colours from the same painting** until there is a fall
  painting of hers to use.
- **Trying on a season:** Settings › Reading and motion can show any
  season's colours, for that visit only, so Halloween can be shown off in
  November without leaving the app in October.
- The painting is in from Jason's photo of it on the wall, to show Laurie.
  Her title, year and medium are hers to give: until then it carries a
  working title, marked as one, and nothing else is guessed. If she'd
  rather it weren't in the app, it comes out with its line and its files.
  Nothing is hosted yet. Before hosting, decide which paintings may be in
  `public/`, where anyone with the address can open them.

## 2026-10-31 — Our places on one map, and each in its own sky

- **World opens on a map of all our places**, at three sizes: Around home
  (the valley towns, the schools, the parish, Big Bear), SoCal (adds
  Anaheim, Long Beach and San Diego) and The world (Kona, Washington, New
  York, Paris, Beijing). Places too close together to tell apart at a size
  become one pin that zooms in when tapped. Changing size flies between
  them. The size picked is a layout, so it stays out of the address.
- **Names sit in bands above and below the map,** each joined to its pin by
  a thin line, so a crowded valley stays readable on a phone; a name is a
  tap to the place's own page. The same places are listed under the map.
- **Stylised, not detailed:** land and sea from Natural Earth's outlines
  (public domain), simplified once by `scripts/make-map.mjs` and kept as a
  small file loaded only with the map. The world shows its night side as it
  is now and dashed paths from home; the mountains near home are drawn the
  way an old illustrated map would, rows of little peaks from rough
  outlines, with Mount Baldy and San Gorgonio white in winter, and the
  lakes (Big Bear, Arrowhead, Perris, Elsinore, Diamond Valley, the Salton
  Sea) to scale.
- **A pin is a town, not a street.** Places in one town fan out round it.
  Home is the town, as everywhere, and has no maps link.
- **Each place has a page** (`/world/place/<slug>`): its own skyline in its
  sky right now, the time there, how far it is, sunrise and sunset, the
  weather there (Open-Meteo, the town's coordinates only), and **Open in
  Maps** and **Directions**, which open the phone's own maps app: Apple
  Maps on an iPhone, iPad or Mac, the Android maps app, Google Maps
  elsewhere. Next and previous step through the places without adding to
  history. Home's page lists everywhere else, measured from home.
- **The skylines are drawn in code from generic shapes:** the decided ones
  (Big Bear, Paris, Kona, New York, Washington, Beijing, San Diego, Long
  Beach, San Dimas) and the rest: Fontana's mountains, palms and eucalyptus
  windbreaks; each school with its flag; the mission church; Redlands'
  groves and a Victorian; Claremont's clock tower and the Village; the
  Arrowhead above San Bernardino. Windows light after dark, clouds come
  with cloudy weather, the Eiffel Tower is gold from nightfall to a quarter
  to midnight and sparkles for five minutes on the hour.
- **Anaheim hints, never copies:** a generic fairy-tale castle, a craggy
  snow-topped peak, a Ferris wheel, a monorail running behind the castle,
  palms, and fireworks from 8 to 10 at night. No characters, ears, logos or
  park names on screen; only the maps search names the resort, so the
  phone finds it.
- Questions back to the family: why each place matters, in their words, to
  replace the plain descriptions; and whether any place is missing.

## 2026-10-31 — Wild seasons, and Thich Nhat Hanh

- **Nature's seasons near us,** as windows ("usually"), each linking to the
  people who watch them: Big Bear's nesting bald eagles, Jackie and Shadow
  (their cam); western monarchs on the coast (the Thanksgiving and New
  Year's counts); gray whales passing; wildflower season and superblooms;
  elephant seal pups; grunion runs; spring and fall migration nights
  (BirdCast, for Laurie); fall colour up the 395; Anna's hummingbirds
  nesting; California Poppy Day. A "Wild right now" card in World and on
  each day; a group Settings can switch off.
- **Jason likes Thich Nhat Hanh a lot.** A mindful moment on Home: a line of
  Thay's each day (and a few from Max Müller's 1881 *Dhammapada*, which
  belongs to everyone), with the book it's from. His words are his
  publishers', so they stay short, credited and private to the family. A
  Breathe screen at its own address: a circle in for four, out for six, his
  gatha "Breathing in, I calm my body. Breathing out, I smile.", one, three
  or five minutes, a bowl the phone strikes itself at the start and end.
  His Continuation Day (October 11, the angelversary too), his remembrance
  (January 22), Vesak on May's full moon, Bodhi Day and Nirvana Day, as
  "Mindful days". Cook mode ends with his line about washing the dishes.
  The mindful moment and the bowl each have a switch in Settings.

---

## 2026-10-31 — Many shared calendars, each event once, with a readable title

- **Shown once:** an event that arrives from several of the calendars we
  share (an invitation on two of ours, a district event copied into a
  school's) is the same event when it has the same feed id on the same day,
  or the same tidied title at the same time. Ours wins over a feed's copy;
  it still counts for everyone whose calendar it came from, so "whose days"
  finds it. Two schools' days off are never merged, whatever they're called.
- **Readable titles,** for display only (the feed's own words stay stored,
  so the rules can improve): "Invitation:", "FW:" and the like come off,
  Google's "@ Fri Nov 6 6pm…" tails and email addresses go, a leading
  [district] tag goes, and SHOUTING becomes Title Case while acronyms (PTA,
  IEP, SOAR, MPR) stay. A title a person wrote is left alone
  (`src/lib/cal/tidy.js`, tested).

---

## 2026-10-31 — Keepers, unicorns, the week's two lists, and asking for ratings

- **All 4s and 5s make a keeper; three 5s make a unicorn.** Keepers and
  unicorns come back on "Make it again" after three weeks uncooked, unicorns
  first; a unicorn is celebrated with the swirling light in pastel rainbow
  and a horn badge, and the light plays the moment the third 5 is given.
- **Not a grocery list:** Jason writes his by hand. The week's picks give two
  reminders beside it, Must buy and Check the pantry (with the fridge's
  staples counted as pantry), sorted by the words of each ingredient and
  merged across dishes.
- **Each of us is asked to rate,** for four days after a dinner is cooked,
  until we do or say "Not now" (the shine of a job waiting). Phone
  notifications would need the app installed and hosted first.

---

## 2026-10-31 — The year's colours, after SOAR's seasonal schedule

- **A seasonal wash over the sky,** following the shape of SOAR's schedule
  (`src/seasons.js` there): windows of dates, a specific holiday winning over
  the season around it, and a palette of an accent and three hues. Its
  holiday and season colours came across; the rest is the family's own.
- **The Church sets the big seasons,** worked out each year: Advent to
  Christmas Eve, Christmas until the Baptism of the Lord (not the 26th),
  Lent the quietest palette of all, Easter until Pentecost. Then Día de los
  Muertos, Halloween, Thanksgiving week, Valentine's (quiet in Lent), the
  Fourth, back to school, and the four seasons between.
- **It stays light:** soft glows in the corners over the sunset sky, never a
  new background, and a switch in Settings.
- **Laurie's paintings will make the visuals:** each season has a slot for
  one (`SEASON_ART`), shown faintly along the bottom of the sky
  (docs/ART-CAPTURE.md).
- **The icon stays the outline sprout;** the leafy one was too busy at
  home-screen size.

---

## 2026-10-31 — The swirling light wraps the occasion's card, not the screen

Jason saw it fill the screen's edges and asked for it on the event's card
only. It now swirls round the one card the occasion belongs to (a halo just
outside its edge and a bright rim on it, with snow, sparks or a light show
inside), then settles to a still rim in the occasion's colours: a concert's
own card, the family day's celebration, the Church card on a feast, the
day's observances on a holiday, the sky card for a solstice or an eclipse.
A separate occasion card appears only when there's no card to light (a
concert, or a day whose kind is switched off). This replaces the edge of the
screen and the chip of the entry below.

---

## 2026-10-31 — The home-screen icon, for now

Jason reworked the sprout icon in ChatGPT and asked for it to be used for
now. It is the one exception to "art is human-made": a stand-in for the
home-screen icon only, kept until a human-made icon replaces it. The
Android version sets it a little smaller on its own sky, so a circle crop
keeps the whole sprout. A second, leafier version is pinned beside it
(`docs/icon-options/`), and `scripts/make-icons.mjs` makes every size from
either.

---

## 2026-10-31 — The readings, read in the app

- **The text comes from the USCCB's own readings page,** fetched by a small
  Edge Function when one of us opens a day's readings, shown as plain text,
  and never stored or shown to anyone outside the family. The lectionary's
  text is copyrighted (CCD); this is the family reading it privately, the
  way we would on the USCCB's site, and the app credits it and always links
  to the page. If that ever seems too much, the link alone stays.
- **Any Mass:** on days with several (Christmas's Vigil, Night, Dawn and Day)
  the page's own list of Masses becomes a choice, each with its own address.
- **Unverified tonight:** USCCB's site couldn't be reached from the session
  where this was built, so the page's shape is as known, tested on a sample,
  and the app says plainly when a page doesn't read rather than guessing.

---

## 2026-10-31 — Outdoor events research themselves

- **Events can be added in the app** (any of us), with a place found on the
  map through Open-Meteo's place search. The app suggests "outdoors" from
  the words (camping, hike, trail, beach, park, birding…); the switch
  decides.
- **An outdoor event's page reads its place when it's opened:** the
  forecast there within 16 days, otherwise the same dates over the past five
  years (Open-Meteo's archive), so a trip months away still says what to
  pack; each night's moon and whether the sky will be dark; meteor showers;
  and what iNaturalist's observers have seen within about 12 km in that
  month, birds first for Laurie, then mammals, plants, reptiles and insects.
- **Only the place travels:** its name to find it, then its coordinates
  rounded to about a kilometre. The form asks for a park, town or venue,
  never someone's address. Results are kept for the session, not stored.
- **Read on opening, not by a job:** the events are few and the answers
  change (forecasts), so nothing runs in the background or costs anything.

---

## 2026-10-31 — The sky's events, worked out and illustrated

- **Eclipses are computed** (Meeus ch. 54), not listed: the kind, the time
  of greatest eclipse and each phase, and for an eclipse of the moon whether
  the moon is up at home for it. A solar eclipse is shown as seen far from
  here, with a map link, because where it is seen needs more than this.
- **Supermoons use the moon's real distance** (Meeus ch. 47): SunCalc's
  distance keeps only the main term and can't tell one perigee from
  another. A supermoon is within about 90% of the closest approach
  (361,524 km); the year's nearest full moon is called the biggest.
- **Each event gets a card on its day** with a drawn picture, a few lines of
  what it is, its times at home and links to read more, kids' pages first
  (NASA Space Place) so Anna can follow them too. A total eclipse of the
  moon seen from home gets the swirling light in copper red.

---

## 2026-10-31 — The Kitchen opens: Jason's recipes, read as he writes them

- **The handoff is split.** `docs/KITCHEN.md` holds the pattern (one
  dinner, three finishes; the daddy/daughter add-on), the weekly rhythm, the
  recipe format contract and the design. Laurie's food rules, and anything
  that names them, stay out of the repository.
- **Recipes are Jason's Obsidian files,** pasted or opened several at once,
  read exactly to the format, with gentle warnings where a file strays. The
  file is kept as written, so it can always be read again; a new reading
  with the same title replaces the old.
- **"Laurie's plate" is kept apart** (`recipe_private`), readable by Jason
  and Laurie only: it says what was kept off her plate, which is her health
  information. Anna sees Jason's plate and her add-on.
- **Built for a tired cook:** start-by time from when we want to eat, timers
  on every timed step that survive the phone closing the app, cook mode with
  the screen kept awake, the cook check, and an "Easy on the hands" filter
  for days his hands hurt.
- **Each of us rates only our own row,** enforced by the database
  (`my_member_id()`), and the scores show as L, J and A, as in the files.
- **The kitchen migration is named a minute after the foundations** (which
  were named ahead of time, for 23:00 UTC), so the two run in order.

---

## 2026-10-31 — The swirling light, in colours that mean something

Jason asked for occasional, wild, swirling light like a phone assistant's
glow, with colours that mean something. It wraps the edge of the screen for
about seven seconds, then fades:

- **Whose colours:** the family's own days get the rainbow; a concert gets a
  liquid light show (the jam bands' own tradition); Christmas and its eve
  red and green with white fluttering down; Easter gold and white; Pentecost
  fire with sparks rising; the Sacred Heart (the parish's feast) red and
  gold; Our Lady of Guadalupe her turquoise, gold and roses; Advent Sundays
  violet, Gaudete rose; the other great feasts their liturgical colour; and
  New Year, Halloween, the Fourth, Thanksgiving, Lunar New Year, Hanukkah,
  Valentine's, St Patrick's, Jerry's birthday, Cornell '77, the solstices and
  a total eclipse of the moon their own. Palm Sunday, the Triduum and days
  we remember stay quiet.
- **Occasional:** once a day per occasion, by itself; again whenever the
  occasion's chip (under Home's greeting, and at the top of the day) is
  tapped.
- **Built without blur** (masks for soft edges, transforms for motion), as
  blur repaints slowly on iPhones. Normal blending, not additive: added
  light washed the colours to white on the cream page.
- **Every animation name is unique across the stylesheets,** checked by a
  test: the light's "rise" sparks briefly replaced the app's own "rise"
  entrance, and every card on every screen faded to nothing.

---

## 2026-10-31 — The forecast at home, before the stations

- **Open-Meteo for the forecast, the National Weather Service for alerts,**
  both free with no key, fetched by the browser itself and kept for a
  quarter of an hour. Only the town's coordinates are sent, never the
  address. The schools' own readings wait for Synoptic's token; until then
  Home shows home's weather, and says the schools are coming.
- **The Santa Anas get a line of their own** when the wind is from the north
  or east, gusting 25 mph or more, with humidity at 30% or under.
- **Alerts are read as data:** only their event name, headline, severity,
  end time and instruction are shown, capped in length, most serious first.

---

## 2026-10-31 — Music is Jams; Team Hicks on the home screen

- **The Music tab is called Jams** (address `/jams`): more us, and jam bands
  come first there anyway.
- **Added to a phone's home screen, the app is "Team Hicks"** with the
  sprout on the evening sky as its icon (`public/manifest.webmanifest`,
  `public/icons/`). It opens full screen, like an app. This needs the app
  hosted on https first (still to decide: Firebase or Netlify).

---

## 2026-10-31 — Calendar feeds are read by a Supabase Edge Function

- **Feeds first.** Most school systems, Google Calendar and Outlook publish
  an iCal address, and it needs no sign-in, so `read-sources` reads those
  nightly and on a parent's "Read now". Documents and pictures (read into
  dates someone approves) come after.
- **Supabase, not GitHub Actions:** it sits beside the data, costs nothing
  at this size, and keeps the service key where it already is. The nightly
  run is `pg_cron` calling the function with its own key from the Vault;
  the key is never in the repository or the schedule's text.
- **A re-read never loses history:** events are matched by their feed id;
  an upcoming event that leaves the feed is hidden with a dated note (and
  comes back if the feed brings it back); past events are left alone; what
  a person hid stays hidden. Every reading is a `source_versions` row.
- **Caps:** 20 feeds a run, 15 seconds and 3 MB a feed, 3,000 events a
  feed, and "Read now" refuses a second read within two minutes. Only web
  addresses are fetched, never this machine or a private network.
- **Which events are days off** is guessed from their words ("break",
  "holiday", "no school"); staff and teacher work days count as school days.
  The guess decides the year view's stripes; a way to correct it comes with
  event editing.

---

## 2026-10-31 — Family days in Setup; each source says whose it is

- **Family days can be kept in the app** (Setup → Family days), not only in
  the SQL editor. Parents add, change and remove them; removing asks first,
  in the app's own dialog. A day with a year counts it ("Turning 12",
  "25th anniversary: silver"); a remembered day shows its own line and the
  Eternal Rest prayer.
- **Home celebrates from two days before** with the rainbow banner, and on
  a day we remember shows a quiet violet one.
- **Each calendar source says whose it is,** which is how the year view
  knows a school calendar's school (Laurie's is Kordyak, Anna's Wayne Ruble,
  Jason's SOAR), and how "whose days" filters a school's days off.
- **Half-typed forms are kept on the device** until saved or cancelled, and
  every draft is cleared on sign-out.

---

## 2026-10-31 — The calendar works out its own days

- **The Church year is computed here, not by romcal.** Running an outside
  package's code wasn't allowed in the overnight session, and the rules fit
  in one file anyway: `src/lib/cal/liturgy.js` ranks each day's candidates
  by the Church's Table of Liturgical Days, moves solemnities that meet a
  higher day (St Joseph in Holy Week to the Saturday before Palm Sunday,
  the Annunciation after the Easter octave, the Immaculate Conception off an
  Advent Sunday without its obligation), and keeps optional memorials beside
  the weekday rather than in its place. Tests pin known years
  (`tests/liturgy.test.mjs`). The U.S. saints' list is written out in
  `SANCTORAL`; a new optional memorial is one line there.
- **Holidays and heritage days are rules, not a list of dates.** Each is
  worked out per year (the third Monday of January, the Monday after the
  first Sunday of May), with a line about why it matters. Jewish holy days
  come from the Hebrew calendar's own arithmetic, so they are exact for any
  year. Ramadan and the Eids use the arithmetic Islamic calendar and are
  shown as *expected*, since the new moon's sighting decides. Lunar New Year
  is the one table (to 2035). Diwali is left out until a date source is
  checked.
- **Each kind can be switched off in Settings,** on the device: holidays,
  civil rights, heritage months, our neighbours' holy days, seasons and sky,
  birding, small joys. The Church's days are always there.
- **Solstices, equinoxes and the moon follow Meeus** (to a minute or two).
  SunCalc's moon was hours off, enough to put the January and March 2026
  full moons on the wrong day at home. Full moons carry their names; the one
  nearest the September equinox is the Harvest Moon, the next the Hunter's.
- **Moving through the calendar replaces the address; opening a day adds a
  step.** Switching view or stepping a month leaves Back to leave the
  calendar, as with filters; a day tapped from a month comes back to that
  month. Whose days to show (Everyone, or one of us) stays on the device.
- **The school calendars line up by person:** a calendar source marked as
  Laurie's is Kordyak, Anna's is Wayne Ruble, Jason's is SOAR; their
  no-school days are stripes in the year view.
- **Sacred Heart's Mass times are shown as unverified** until checked with
  the parish; on a holy day the app says the parish posts its own times
  rather than guessing, and on the eve it suggests the vigil.
- **The main stylesheet loads first,** so a place's own stylesheet wins a
  tie with it (the Today button lost its paper to `.btn.ghost` otherwise).

---

## 2026-10-31 — Upright headings: Caprasimo, not Shrikhand

Jason didn't want italic headings. Shrikhand is a slanted face, so the
greeting, place names and screen titles now use Caprasimo, the upright,
curvy Cooper-style face already used for big numbers. Shrikhand is dropped.
Nunito stays for everything read or tapped.

---

## 2026-10-31 — Settings, Setup and Reports; SOAR's rules for one developer

- **Settings, Setup and Reports work the way SOAR's do:** each place
  declares its setup sections and reports in `src/registry.js`, and they
  appear by themselves. Setup holds the calendar sources (paste, edit, mark
  checked, see what's going stale); Reports starts with the sources report;
  Settings has sign-in, text size and motion. Reached from a button on Home
  and the desktop rail.
- **Sign-in starts with an emailed link** (Supabase's own, nothing to set
  up), checked against the family's addresses in the database. Google
  sign-in comes with the Calendar sync, which needs it anyway.
- **SOAR's working rules that fit one developer** are in `CLAUDE.md`:
  addresses and Back, touch, the layout checks, the database rules (never
  `using (true)`, explicit grants, `where` on every update and delete, the
  1000-row cap, the date trap), sign-in back-off and private diagnostics for
  jobs, docs shipping with the change, and a review pass before merging
  anything touching data or secrets. The multi-developer parts (issue
  claims, review tiers, reviewers) are left behind. Migrations get SOAR's
  guard tests (`tests/migrations.test.mjs`). Small finished steps go to
  `main` until the app is in use; then branches and pull requests.

## 2026-10-31 — Anna's grades and her school's news

Anna's grades come in from QParent (Fontana Unified's parent portal), and
her school's announcements and events from ParentSquare, so the app can
flag, warn and celebrate: a missing assignment, a slipping grade, an A worth
a cheer. Official routes first (calendar feeds, email notifications,
exports); browser automation with a parent's own sign-in only where there's
no other way, under the same rules as every signed-in job (24-hour back-off,
no personal data in diagnostics). Only Jason, Laurie and Anna see her grades.
To check: each portal's terms on automated access.

## 2026-10-31 — The neighbourhood scout

A second daily agent, beside the jam scout, notices restaurants and
businesses opening and closing around home, in Redlands and in Claremont:
the news that rarely gets an announcement. It reads local news, city
planning and permit agendas, California ABC liquor licence applications
(new restaurants usually file one) and public posts, never sites whose terms
forbid it, and shows each find in World's "Around town" with its sources.
Same caps and rules as the jam scout.

## 2026-10-31 — A jam scout instead of a paid events API

No JamBase subscription. Instead, a scheduled AI agent (Claude with web
search) scans each morning for jam-band shows and coverage in the Inland
Empire and Los Angeles, and for things around the world worth knowing
about: festivals, livestreams, YouTube premieres, archive releases. It
follows Anna's and Laurie's music the same way: each person keeps their own
list of artists and kinds of music in Music (Anna's bands, Laurie's Christian
artists), updated whenever they like, and each find is tagged to whose
interest it matches. It saves
each find with its source links for Jason to confirm before a show goes on
the calendar, and never invents one. It has a daily cap on searches and a
monthly spending limit, sends only search words (never family data), and
treats every page it reads as data, never instructions. Free feeds sit
beside it: YouTube channels' own release feeds, new Live Music Archive
uploads, and bands' published tour calendars.

## 2026-10-31 — Calendar sources live in a Setup console, and they roll over

- **The school calendars:** Kordyak is Rialto Unified (Laurie's teacher
  calendar), Wayne Ruble is Fontana Unified (Anna's student calendar), and
  SOAR has its own (Jason's). Three different calendars, side by side in the
  year view.
- **A Setup console holds every source.** Paste a link or upload a file:
  PDF, Word, Google Doc or Sheet, a Drive folder, a Google Calendar, an iCal /
  webcal link, a web page, a photo of a printed calendar, or a forwarded
  email. Each is saved, can be updated and rechecked, and shows when it was
  last read. Feeds sync on their own; documents and pictures are read into
  dates that a person approves before they reach the calendar. A new version
  never silently deletes the old one's events.
- **Rollover nags:** each source knows the dates it covers. Weeks before it
  runs out, Setup and Home ask for the next one (the job-waiting shine),
  with a link to where it came from last time, and our phones get a reminder.
- **Laurie's lector schedule** comes by email to her Yahoo account each
  month. A scheduled job reads it with a Yahoo app password she creates and
  can revoke (her yes), looks only for the schedule's sender, keeps only her
  dates, and treats the mail as data, never instructions. Unverified: Yahoo
  app passwords for this, the sender and the format, and whether a forwarding
  rule could replace the login.
- **Anna's altar serving** is arranged in a GroupMe. Once she starts, a job
  reads it with a family member's own access, only the schedule posts, and
  keeps only Anna's dates: other children's names are never stored.
- **Supabase:** the family's own project ("Hicks Family" organisation, free
  plan), in West US (North California), with new tables not exposed
  automatically and row-level security switched on for every new table. The
  database password lives in a password manager; every secret is listed in
  `docs/SECRETS.md`.

## 2026-10-31 — The app gets its own repository, and a Music tab

- **`jwhicks727/hicks-app`, private.** React and Vite in plain JavaScript,
  like SOAR, so the habits carry over; the family's own Supabase project and
  Firebase hosting come in phase one. Built fresh: SOAR's code belongs to the
  school, so its lessons come across through the principles, not its files.
  The calendar too is written new, following SOAR's patterns.
- **Six places: Home, World, Calendar, Kitchen, Life List, Music.** Music
  celebrates our music, jam bands first: jam-scene shows near us, free live
  recordings from the Internet Archive's Live Music Archive in a built-in
  player, chill music from free sources, and each person's favourites
  (Jason's jam bands, Anna's bands, Laurie's Christian artists). Commercial
  recordings link out rather than play.
- **Life List covers more than birds,** and opens on **Recent**: new birds,
  outings, paintings and trips. Camping trips and Disneyland trips are
  celebrated; the national parks we want to see are checked off as we go.
- **The Calendar is a full calendar:** day, week, month and year views,
  synced with our Google calendars, the year view laying the three school
  calendars (Kordyak, Wayne Ruble, SOAR) side by side.
- **Days with personality.** Feasts and saints get line art and a warm
  invitation to pray the day's prayer; holidays, civil rights and heritage
  days (Martin Luther King Jr. Day, César Chávez Day, Juneteenth, Black
  History Month, Women's History Month, Hispanic Heritage Month, Native
  American Heritage Month, Lunar New Year, Diwali, Hanukkah and more),
  seasons and nature get the same care. Art from free sources whose licences
  allow it, each recorded.
- **The app is called Team Hicks,** as the family calls itself: the name,
  the header and the wall's greeting.
- **Two personal icons:** Home is a sprout (things growing at home), and
  the Calendar icon carries a small cross, since the Church year lives in it.
- **Laurie's hawk is a Cooper's Hawk** (Jason confirmed).
- The meal-planning handoff isn't in the repository yet: it holds Laurie's
  health information, so it is split first (rules, format and data model in
  the repo; her food rules in the database).

---

## 2026-10-31 — Five places: Home, World, Calendar, Kitchen, Life List

Replaces the Journal, Chapel and Shows tabs.

- **No Journal or Chapel area.** Laurie's art, the Catholic year and birding
  run through the whole app instead: the leaves and the gallery on Home, a
  painting heading each month of the Calendar, the Church year inside the
  Calendar, and birds near the top of Home. Her gallery is reached from its
  card on Home.
- **Life List** is Laurie's birding place. It holds her life list, what she
  saw on which day (a year of outings as a tap-able grid), how often each
  bird turns up (most seen, and by month), where she's seen it, and every
  sighting, each one tap from the next. New-to-the-list birds are marked on
  their day.
- **Shows are calendar items:** special ones, with their ticket, light show
  and scrapbook, opened from the calendar. A Music tab may come later.
- **The Calendar** weaves in the Church year (seasons, feasts, saints,
  traditional prayers, the family's own reflections, links to the day's
  readings at USCCB), Mass and confession times at **Sacred Heart, Rancho
  Cucamonga** (as the Diocese of San Bernardino lists them; confirm holy
  days with the parish), **Laurie's lectoring** and **Anna's altar-serving
  and middle school ministry** schedules (from the parish's scheduling
  system; which system, and whether it offers a calendar feed, is still to
  find out), family days, holidays big and small, seasons and nature (clock
  changes, full moons, meteor showers, solstices). A filter shows one
  person's days.

## 2026-10-31 — Family days are celebrated big

Anna's adoption day (November 1, 2015), the anniversary of Jason's dad's
passing (October 11, which Jason's mom calls his angelversary), Jason and
Laurie's dating anniversary (January 3, 1999) and wedding anniversary
(July 27, 2002), and the three birthdays (Jason June 30, 1980; Laurie
August 30, 1979; Anna July 15, 2015). In the two days before a happy one,
Home opens with a celebration banner: a rainbow rim and confetti that stop
under Reduce Motion. The Calendar keeps a Family days card with countdowns
and milestones (the 25th, silver, comes in July 2027). The angelversary is
marked gently, with a candle, never confetti, and All Souls remembers
Jason's dad by name in its prayer line. These dates are the family's own:
they stay inside the app and its private pages.

## 2026-10-31 — The Kitchen plans a week of recipes, not a night-by-night menu

Jason shops once for the week's recipes and decides night by night. Home
shows **what's left in the fridge**, with the recipe whose fresh
ingredients are nearest their end at the top. Tapping a recipe opens a
**cook check**: the app works out which ingredients go bad fastest (from
typical fridge times for each kind of food, counted from the day of the
shop), asks Jason to check those first ("Still good" or "Gone off", with
what to look for), says when the dish is good to cook, and offers the
recipe's swaps when something has turned. Pantry items aren't asked
about. In the full app, a check left halfway keeps its answers on the
device (the mockup forgets them on reload).

## 2026-10-31 — Schools at first glance, birds near the top

- Home's weather card shows the three schools right under home's weather:
  each one's temperature, sky, and how much warmer or cooler it is than
  home, labelled with who is there. Each opens **a page for that school**:
  right now (temperature, humidity, wind, gusts, rain), the last 24 hours
  against home's, how it differs from home over the week, the next three
  school days judged for recess (heat from 95°, gusts from 35 mph, rain
  from a 40% chance, over 9 AM to 2 PM), its alerts, and the station
  itself with a link to it on Synoptic.
- **"Birds around us" moves to Home, straight after the weather.**
- **Bird pictures:** Laurie's own photo first, otherwise an eBird photo from
  the Macaulay Library, embedded with its credit (the Library allows
  embedding for non-commercial use). Her painting of a bird replaces both;
  her hawk painting is the first. The planning sandbox can't reach eBird,
  so the mockup shows marked frames where photos go.

## 2026-10-31 — Each place's skyline, lit at night; the shadow seen from the side

- Every place card has its own drawn skyline: Big Bear's snowy peaks, lake
  and pines; the Eiffel Tower over Paris rooftops; Kona's volcano, surf and
  palms; New York's skyline; the Capitol and the Washington Monument; the
  Temple of Heaven in Beijing; San Diego's sailboats; the Queen Mary and the
  port cranes in Long Beach; San Dimas's foothills and oaks. Drawn wide, so
  a wider card shows more of the view rather than stretching it. After dark,
  windows light up and the Eiffel Tower sparkles.
- The shadow is drawn from the side: the sun at its real height, a person,
  and the shadow at its real length, with the line of light between them.
  After dark the moon takes the sun's place if it's up. (The first version,
  seen from above, read as an odd symbol.)
- Sunrise, golden hour, sunset and last light each wear their own sky
  colours.

## 2026-10-31 — Our stations, chosen

Jason picked them on Synoptic's free station map (the Synoptic Data Viewer;
synopticwx.com is Synoptic's forecast map and doesn't show stations). The
nearest turned out to be Southern California Edison's fire-weather stations
and one at a school, closer than any citizen (CWOP) station:

- **Kordyak:** SCE Sierra Ave, **SE685**.
- **Wayne Ruble:** SCE S Highland Ave, **980SE**.
- **SOAR:** the station at Marshall Elementary School, **NGC08**. SOAR's own
  app uses San Bernardino International Airport (KSBD), which stays as the
  fallback.
- **Home:** its nearest station, set inside the app, never written here
  (the same rule as the address).

On the evening they were chosen (Fri Oct 30, 8:10 PM) they read 57.0°,
59.4° and 59.7°, with 24-hour ranges of 55–63°, 57–64° and 59–67°:
microclimates you can see. Still to check: which readings each station
sends (rain especially, since fire-weather stations may not carry a rain
gauge), and whether Synoptic's free tier lets an app show these networks.
The next nearest station stands in when one goes quiet; Ontario and San
Bernardino airports are the last resort.

## 2026-10-31 — Each place in its own sky, clouds and all, with the sun's arc

The place cards' skies were one of seven fixed palettes, so most read as
plain "day" or "night". Now:

- **The colour follows the sun's real height there,** blended smoothly:
  pale noons, peach and orange low suns, pink dawns, rose-and-ember dusks,
  indigo nights. Mornings run cooler and pinker than evenings.
- **Weather shows in the sky.** An overcast or rainy place is greyed and
  carries drawn clouds; a partly cloudy one has a few. Clouds drift slowly,
  turn orange and pink when the sun is low, and go dark at night. They're
  soft shapes, not a blur filter, which iPhones repaint slowly.
- **The sun's arc:** a path from sunrise to sunset, as high as the sun gets
  there today (Kona's tall, Paris's low in November), with the part already
  travelled drawn solid and the sun where it is now. After dark, the sun
  sits on a dotted path under the ground, showing how far along the night
  is.

## 2026-10-31 — Every place one tap away, and the sky today

- **The Meanwhile card opens "All our places"** (its own address,
  `#places/<place>`), for a day someone gets curious. The chosen place sits
  on top in full; underneath, every place is a postcard in its own sky right
  now, nearest first, with its local time, weather picture and temperature.
  Choosing a postcard swaps the place without adding a step to history, so
  Back from the page always lands on World. World still shows only one
  place a day.
- **"Sun and moon" becomes "The sky today",** all worked out on the device
  from the date and home's position, with no outside service:
  - today's daylight, and how much more or less than yesterday;
  - a shadow dial: the sun's direction and how long your shadow is right
    now ("about 1.4 times your height, pointing northeast"), and when it's
    shortest; after dark, when shadows come back, and whether the moon is
    up and bright enough to cast its own;
  - the moon drawn as it looks tonight, with % lit, moonrise and moonset,
    and the next full moon with its traditional name ("the Beaver Moon").

## 2026-10-31 — Recipe pictures are coloured in

Replaces the round of colour behind each drawing (first offset, then
centred, both earlier today). Each ingredient's colour now fills the
drawing's own outline exactly, with the ink line on top, so the salmon is a
coral fish and the squash an amber squash. The colour shape is made from
the same drawing: every closed outline filled on its own, so the inside of
each line is filled and nothing outside it. The credit reads "coloured in".
The centred rounds stay on the short list as the alternative (one setting in
the art script switches between them).

## 2026-10-31 — No new home hardware at the outset

Nothing gets bought for the house to start the project. This reverses the
station purchase in "Our world around us" (2026-10-30) and puts the wall
screen off until later.

- **Weather comes from the neighbourhood, not our own station.** Home's
  measured weather comes from the nearest public citizen weather station
  (the Citizen Weather Observer Program, which NOAA's MADIS publishes with
  no restrictions), with the next nearest standing in when one goes quiet,
  and the nearest official station (Ontario airport, through
  api.weather.gov) as the last resort. Read through Synoptic's free
  non-commercial tier (a free token) or from findU. No Weather Underground
  key is needed. Still to check: how many stations report near home, how
  reliably, and Synoptic's current limits. Air quality would come from the
  EPA's AirNow monitors (a free key; to check). A station of our own stays
  a "maybe later".
- **Photos: Amazon stays exactly as it is, and the app reads a second copy
  we pay for.** The phones keep backing up to Amazon Photos, which keeps
  making the TV's smart albums. Each phone also backs up to Backblaze B2
  (about $6.95 a terabyte a month in October 2026; check before signing
  up) with an uploader app such as PhotoSync, whose paid tier sends new
  photos in the background. The existing library is downloaded from Amazon
  once, by hand. **The app never signs in to Amazon:** a nightly robot
  holding the family's Amazon login risks the whole account (shopping,
  cards, Prime) for photos we can get from the phones directly. No photo
  server at home.
- **The wall screen waits.** The Hearth starts on the phones, laptops and
  any tablet already in the house; a touch monitor comes once it earns its
  place.
- **Recipe pictures:** each ingredient's round of colour now sits centred
  behind its drawing, not offset.

## 2026-10-31 — Recipe pictures from the Food Icon Pack

Each recipe gets a simple, descriptive picture built from its main
ingredients, using the free **Food Icon Pack** that SOAR's Meals card uses
(draft PR #478 there): https://github.com/michaelbollin/food-icons, release
v1.0.0, by Michael Bollin, **CC BY 4.0**. It has 451 ingredients, 74
dishes, 121 utensils and 97 drinks, all in one consistent outline style.

- **How a picture is made:** two or three of the recipe's ingredients (or a
  pot for a stew), the pack's own line drawing in espresso ink, each over a
  soft dot of that ingredient's colour (coral salmon, amber squash, oat
  rice), on a warm peach-to-cream tile. A recipe card shows three in a row;
  a list row shows the main one with the second on a small badge.
- **Built, not hand-edited:** a small script takes only each icon's path
  data, checks it's plain drawing commands, rounds the numbers and fits
  each drawing to its own square, so a long fish and a tall squash sit at
  the same size.
- **Credit, as the licence asks:** the Kitchen shows "Pictures: line
  drawings from the free Food Icon Pack (CC BY 4.0), with a dot of colour
  added behind each", linked, and the app's credits list it. No AI-made art.
- In the full app, the ingredients for a picture come from the recipe's own
  ingredient list (the recipe format in the meal-planning spec), with Jason
  able to swap one.

## 2026-10-31 — A greeting by name, a quieter sunset, and "Meanwhile…"

- **The greeting says your name:** "Good evening, Jason", for whoever is
  signed in. The shared wall display greets the Hicks family. Evening runs
  from 5 PM to midnight, so the app never says "Good night" as if it were
  leaving.
- **The sunset is no longer a headline.** It sits in a small weather line
  under the date, with a little moving weather picture: "62° and raining ·
  sunset 5:58 PM", or the next sunrise after dark. The leaves' Pause is now
  a small icon button (it still says what it does to screen readers), so
  that line fits on a phone.
- **The other place is brought into the conversation, not announced.** No
  "Today's place" label. The card opens casually, "Meanwhile, up the
  mountain…", "Meanwhile, just down the 210…", "Meanwhile, back East…", and
  Home's weather card mentions it in passing: "Meanwhile in Big Bear Lake
  34°". Still one place a day, in turn.

## 2026-10-31 — Caprasimo, not Fraunces; outlined tiles; a floating tab bar

- **Caprasimo replaces Fraunces** for headings and big numbers. SOAR already
  uses Fraunces, and this app shares none of SOAR's look. Caprasimo is a free
  face drawn after Cooper Black: classic, curvy and very 1970s, and it pairs
  with Shrikhand. The weather sentence moves to Nunito, with the comparison
  word in its heaviest weight. Fonts SOAR uses (Fraunces, Instrument Sans,
  Russo One, Atkinson Hyperlegible) stay out of this app.
- **The label tiles are outlined, not filled.** Each card's tile has a thin
  outline in its place's colour (a gradient where the place has one) with
  the picture in that colour, on a light face. The filled tiles read as dark
  blocks.
- **The phone's tab bar floats.** It's a rounded rectangle (14px corners)
  sitting above the bottom edge and the home indicator, not a full-width bar.
  The open place gets a tile in its colour. On a computer it stays a side
  rail.

## 2026-10-31 — Warmer, cozier, friendlier

Jason found the first mockup boring: clean, but cool and plain, closer to a
tool than a home. The warm pass, with no handwriting anywhere:

- **Nunito**, a round and friendly sans, for everything read or tapped,
  replacing Instrument Sans. Small labels are no longer typewriter capitals;
  DM Mono is kept only for the old-school show tickets.
- **Warm materials:** cream paper cards with a faint grain, espresso ink and
  warm brown greys, warm-tinted shadows, and each card blushing at the top
  with its own place's colour.
- **A warmer sky:** peach horizons by day, a plum night with embers at the
  bottom, and a lamplight glow rising from the foot of every screen.
- **Friendly colour icons:** every card's label has a small glossy tile in
  its place's colour, with a white picture of what it is (a pot, a bird, a
  candle, a cross).
- **Things you can feel:** buttons with a solid edge that presses down, a
  tab that pops when it's chosen, and cards that rise in gently whenever a
  screen opens (a soft fade instead, for anyone with Reduce Motion on).

Corners stay nearly square, and controls stay bold and dependable.

## 2026-10-31 — Lettering: classic, curvy and a little psychedelic, not handwriting

Replaces "Handwritten, and still professional" in the look brief below. Jason
didn't like the handwriting face (Shantell Sans), so it's gone. Now:

- **Shrikhand** for the loud moments: the greeting, place names, the brand
  and show tickets. A heavy 1970s swash display face.
- **Fraunces, at full softness and with its "wonky" letters on,** for
  headings, big numbers and the weather sentence. A classic serif with
  rounded, Cooper-like curves.
- **Instrument Sans** stays for anything tapped or counted, and **DM Mono**
  for small labels, so controls stay bold and dependable.

All four are free on Google Fonts. Settled for now; open to another try if
it still isn't psychedelic enough.

## 2026-10-31 — One place a day, and weather you can wind back

Replaces the list of places in the entry below; the places themselves stay.

- **One place a day, not a list.** A list of nine places gets skimmed and
  then ignored, so World features one place each day in turn: its own sky
  right now, its local time, how far ahead or behind home it is, its sunrise
  or sunset, its weather in a sentence, and the land it's known for drawn
  along the bottom (mountains, sea, city, hills). Tomorrow's place is named
  underneath. Home and the three schools aren't in the turn: home has the
  top of the screen and the schools have their alerts.
- **Gorgeous weather everywhere, after SOAR.** Hand-drawn weather art that
  moves gently (sun rays turn, clouds drift, rain and snow fall, stars
  twinkle), still under Reduce Motion, and only while it's on screen. Home's
  weather is said in SOAR's sentence: "It is raining and mild, nearly the
  same as yesterday", with only the comparison word coloured, orange for
  warmer and blue for cooler.
- **Weather Underground's two strips, day by day and hour by hour, that wind
  back as well as forward.** Each opens on now. Swiping back shows what
  actually happened, measured by our own station; ahead is the forecast,
  drawn dashed. Measured rain is shown as an amount; forecast rain as a
  chance plus an amount. A missing hour says "No reading" rather than being
  filled in. Behind the hours is the sky at every hour, worked out from the
  sun's height and greyed by the clouds. Day by day goes a week each way,
  hour by hour three days each way, and the station keeps every hour, so
  going further back is possible later.

Shown with example numbers in the mockup.

## 2026-10-30 — Our world around us, front and centre: weather in depth

Weather and the rest of "our world around us" (sky, sun and moon, air,
birds nearby) sit front and centre: a World card near the top of Home and a
World place of its own.

- **Places that matter to the family, not random ones:** home (Fontana);
  the three schools, Nancy R. Kordyak Elementary (Laurie's, Fontana), Wayne
  Ruble Middle School (Anna's, Fontana) and SOAR (Jason's, San Bernardino);
  San Dimas, Long Beach, San Diego and Big Bear; and around the world, Kona,
  Washington DC, New York, Paris and Beijing, each with its local time and
  its sky right now.
- **The home address is never written into documents or pages.** Home is
  set inside the app and kept in the family's own database; maps show it at
  town level.
- **Weather alerts for home and all three schools**, from the National
  Weather Service, pushed to every phone, since everyone spends the day at
  a school.
- **Birds around us:** the common birds are celebrated for showing up, and
  an uncommon bird actively being seen nearby (eBird's notable sightings)
  gets the Field Journal's green shine, with how far away and how recently.
- **We're buying a backyard station** as part of the plan. Recommended: an
  Ecowitt Wittboy (about $200 in 2026 reviews) with Ecowitt's outdoor PM2.5
  and lightning sensors, so smoke and storms are measured at home too.
  Simpler alternative: a WeatherFlow Tempest (about $349). Prices to check
  before buying.
- **Microclimate from a chosen station.** Each place's weather can come from
  a particular station picked on a map, as Weather Underground's map used to
  allow. Weather Underground now issues API keys only to people who run a
  station, so the options are a backyard station of our own (which also gets
  us a key) or public CWOP stations (citizen stations shared through NOAA's
  MADIS). Not yet checked against current terms.
- **Forecasts and comparisons** from Open-Meteo (no key, free for
  non-commercial use, credited under CC BY 4.0); **alerts and official
  stations** from the National Weather Service; **air** from a nearby
  sensor (PurpleAir now bills for API use except on your own sensors).
- In smoke season the air card rises to the top and takes its warning colour.

## 2026-10-30 — Anna's colours: Wildcat black and green

Anna attends Wayne Ruble Middle School in Fontana: the Wildcats (a tiger, a
cheetah and a panther), black and green, per Jason. The school's own site
couldn't be opened from the planning session, so the exact green and the
mascot art are still to be confirmed. Her house is Isibindi, so black
leads. That's the draft colour for Anna's corner; the exact green is a
guess until we see the school's own. Her academy's name, crest and rooms
remain hers to choose.

## 2026-10-30 — Ombré everywhere, the sky celebrated, and sunsets every day

Ombré is part of the app's language in general, as on Eastern Parkway's
site, and above all it celebrates the sky:

- **The sky of the hour sits behind everything.** It follows the real time of
  day through night, dawn, morning, day, golden hour, sunset and dusk,
  worked out on the device from home's location with no outside service.
  The colours come from the vision board's pins.
- **Ombré beyond the sky:** each place's colour as a fade, show tickets and
  stickers in their own fades, and progress that fills like a lightening sky.
  Never under words you need: anything read or tapped sits on a solid face.
- **Sunsets are celebrated every day.** The app knows tonight's sunset time
  and shows it; golden hour warms the screens; at sunset the sky peaks and
  the wall says so quietly. The family's own sunset photos go into a sunset
  log and their colours are sampled into the app's sunset sky.

Live sketch on the vision board (times for San Bernardino as an example).

## 2026-10-30 — Concerts are celebrated like no other calendar event

Jason's concerts come up on the calendar and get a celebration of their own:

- **A custom old-school ticket for each show**, in the band's colours (from
  the poster or Jason's photos, so no two match), with a rainbow foil strip.
  The stub tears off once the show has happened.
- **Trippy animation:** on show day the Hearth becomes a slow liquid light
  show in the ticket's colours, always with a visible Pause and still under
  Reduce Motion. On the calendar, the show's row wears the rainbow gleam and
  a countdown builds.
- **A scrapbook per show:** photos and art from the actual show, the poster,
  Jason's notes in his words, who went. The setlist comes from setlist.fm (API
  free for non-commercial use, with a followable link back; check its rules on
  caching), and a recording, when the band allows taping, from the Internet
  Archive's Live Music Archive.

An "Add your photos" shine (in the corner's own colour) waits after a show
until the scrapbook has something in it. Sketch on the vision board.

## 2026-10-30 — Colour means something, and the rainbow means wonder

Colour carries meaning, as SOAR's per-module colours do, even though this app
won't have modules in the same way. Each place has its own colour so you
always know where you are. The draft, on the vision board and not final:
each person's corner wears that person's colour (the Kitchen spatula red,
the Field Journal monstera green, the Academy whatever Anna chooses); the
Hearth's colour is the sky ombré itself; the Chapel's is the Church's colour
of the day; the family's shared things are mission purple; the Workshop is
brushed steel.

There is room for gleaming rainbow buttons and icons, used for effect. Two
kinds of gleam, so both keep their meaning:

- **A shine in the place's own colour means something is waiting on you.**
  SOAR's rule (`ui-btn-shine`): one at a time, the count on its face, gone
  once the job is done.
- **A rainbow gleam means something wonderful happened:** a life bird, a
  dinner with top marks from everyone, a goal Anna met, a family Moment.
  Rainbow icons are earned stickers. Rare, one at a time, never on everyday
  buttons, words always on a solid face, still under Reduce Motion.

This deliberately departs from SOAR, where the shine is never a rainbow.

## 2026-10-30 — The look starts from the family's own vision board

None of the researched references (artists, then sites and apps) has hit the
look yet. The direction now comes from photos Jason takes: Laurie's paintings
(rough shots are fine), menus he likes, record art and similar. The website of
the band Eastern Parkway (parkwayjams.com) stays as the touchstone for
"simple but full of vibe." Art the
app uses comes from Laurie, Anna, Jason, or free or cheap libraries of
human-made assets, with each item's licence and source recorded. The
inspiration board and the sites-and-apps page stay as reference, not as the
direction.

From the touchstone, Jason named the two things to carry over: **the
background is an ombré that fades through sky tones**, and **hand-drawn
leaves fall gently through the interface**. Both go in. The leaves are cut
from Laurie's paintings, never block a tap, have a visible Pause as well as
following Reduce Motion, and the sky's tones can follow the real time of day.

## 2026-10-30 — The look: friendly art, bold and dependable controls

Jason's brief, to be kept on every screen:

- **Friendly colour and art; bold, dependable function.** The art can play;
  the controls never do. Filled buttons, heavy labels, high contrast, about
  48-point targets.
- **Corners nearly square from the start**: about 4px on controls and 6px on
  cards. No pill shapes anywhere.
- **Nature and colour celebrated**, not used as decoration.
- **Handwritten, and still professional.** A handwriting voice for greetings
  and notes, a plain sturdy face for anything tapped or counted. Candidates:
  Shantell Sans (Informality and Bounce axes), Playpen Sans, or fonts made
  from the family's own handwriting. Not chosen yet.
- **Laurie's paintings are cut-out material.** Each season gets one moment cut
  from one of her paintings. In autumn, leaves snipped from her painting drift
  through and settle on the tree from that painting, which sits in the
  interface in some jaunty way. It plays once per season, never blocks a tap,
  and with Reduce Motion the leaves are simply already settled.
- **Art never sits behind words you need.** Text that matters gets a solid
  backing.

The first four looks (Cabin, Trailhead, Journal, Field Guide) were set aside:
none landed. The direction now starts from the inspiration board
(cut-paper artists, nature illustrators, album art, prints, games,
handwriting typefaces). Hiring an artist is on the table; Laurie's paintings
lead and an artist would build lettering and icons around them.

## 2026-10-30 — Mobile first, with the desktop built to match

Every screen is drawn for a phone first, then gets a full desktop layout
with the same features. This covers previews and documents too: nobody
scrolls sideways to read a sentence. (Principle 3.)

## 2026-10-30 — Jason's cooking joins: the Kitchen

Jason's meal planning, run in another chat since mid-2026, becomes the
Kitchen. `docs/MEAL-PLANNING-HANDOFF.md` is its spec as written on
2026-10-30: versioned food rules, one dinner with three finishes, the weekly
ten ideas, the recipe format contract, the substitution engine and the data
model. The Kitchen also celebrates his cooking: his cookbook with photos and
ratings, tonight's dinner on the wall, a hall of fame of favourites, and a
Moment when a dish earns top marks.

Laurie's food rules are health information. Only Jason and Laurie see them,
they never reach the wall, and the planning assistant (Claude) receives them
only with Laurie's yes, which the app says on screen. (Principle 17.)

## 2026-10-30 — Bird photos on species pages, paintings in the gallery

A species page shows Laurie's bird photos. Her paintings are featured in
their own gallery, and a species page links to her painting of that bird
when there is one.

## 2026-10-30 — Photos come from Amazon Photos by hand

Amazon Photos has no official API. The one library that reaches it uses
copied browser cookies against undocumented endpoints, so the app doesn't
use it. Favourites are downloaded and added in the Workshop; the app keeps
resized copies, never the library.

## 2026-10-30 — Logins are stored with their owner's yes

Laurie's eBird login can be lent to a nightly browser job: it's her own
account. Merlin is a phone app with no API, but every sighting she saves in
it appears among her eBird checklists, so the eBird job covers both. The job
keeps the password as a secret, backs off for a day after a rejected login,
and records no personal data in its diagnostics. Her full history comes in
once from eBird's "Download My Data" file. (Principle 16, reworded.)

## 2026-10-30 — A new project, apart from SOAR

The Hicks Family App is a new private repo with its own Supabase project,
sharing nothing with the school's. It takes SOAR's working principles and
stack, and none of SOAR's look.
