// Winter's shows (decisions log, 2026-12-09), each with the witch's shape: a lead that carries you down Home to the painting,
// the painting's own show, and something subtle on every screen all day; and, once the show has played, a toy: a tap on the
// painting (a swipe, or for the snow globe a shake of the phone) plays with it. Each module gives { start, land, lead, act,
// toy, linger }; src/shell/HarvestShow.jsx, harvest/lead.js and harvest/linger.js play them.
import * as globe from './globe.js'
import * as starlight from './starlight.js'
import * as lamplight from './lamplight.js'
import * as cardinal from './cardinal.js'
import * as ice from './ice.js'
import * as frost from './frost.js'
import * as aurora from './aurora.js'

export const WINTER = { globe, starlight, lamplight, cardinal, ice, frost, aurora }
