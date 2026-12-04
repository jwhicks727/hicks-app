// ============================================
// rooms.js -- a room is written without its hyphen: B10, never B-10
// ============================================
// Rooms reach the screen in words others wrote: a school's calendar ("Homeroom
// B-10"), a flyer Claude read, an event someone typed, a room Anna named in her
// academy. Each is shown the one way (decisions log, 2026-12-04): the letters
// and number run together, the letters in capitals (B10, AB102, 10B). It is done
// as the words are shown: nothing in the database is rewritten, though an event
// or room someone edits is saved as it was shown. Pure, so it is tested.
//
// A code is a room's when the words say so: after "room" (homeroom, classroom,
// rooms ... and ...), "rm" or "portable"; in a room's own name (`{ room: true }`);
// or standing alone, as a whole part of the words ("B-10", "Open house (B-10)",
// "B-10, Wayne Ruble") or after "in", "at" or "@". Alone, a code is never a
// grade span, a road or a film's rating (K-5, TK-2, I-10, SR-210, PG-13), and a
// number on both sides (2-14) is left as it is: without the hyphen it would read
// as another room.

const DASH = '[-\\u2010\\u2011\\u2012\\u2013\\u2014]'
const LETTERS = `([A-Za-z]{1,2})\\s*${DASH}\\s*(\\d{1,4}[A-Za-z]?)` // B-10, AB-102, B-10A
const DIGITS = `(\\d{1,4})\\s*${DASH}\\s*([A-Za-z]{1,2})` // 10-B
const CODE = `(?:[A-Za-z]{1,2}\\s*${DASH}\\s*\\d{1,4}[A-Za-z]?|\\d{1,4}\\s*${DASH}\\s*[A-Za-z]{1,2})` // either, captured in neither

// Letters that, standing alone before a hyphen and a number, are something else
const NOT_ROOMS = new Set(['K', 'TK', 'I', 'SR', 'US', 'CA', 'PG', 'W', 'AM', 'PM'])

const joined = (s) => s
  .replace(new RegExp(`\\b${LETTERS}\\b`, 'g'), (_, a, n) => a.toUpperCase() + n.toUpperCase())
  .replace(new RegExp(`\\b${DIGITS}\\b`, 'g'), (_, n, a) => n + a.toUpperCase())

// "Room B-10", "Homeroom #B-10", "Rm. b-10", "Rooms B-10, B-12 and C-3", "Portable 4-A"
const SAID = new RegExp(`\\b((?:[a-z]*rooms?|rm\\.?|portables?)\\s*[:#]?\\s*)(${CODE}(?:\\s*(?:,|&|\\+|/|and|or)\\s*#?\\s*${CODE})*)\\b(?!\\.\\d)`, 'gi')
// A code that is a whole part of the words, between their start or end and a comma, bracket, colon, slash or spaced dash
const EDGE = `(?:[,;·|/:(\\[]|\\s[-\\u2013\\u2014]\\s)`
const ALONE = new RegExp(`(^|${EDGE}\\s*)([A-Z]{1,2})${DASH}(\\d{1,4}[A-Z]?)(?=\\s*(?:$|${EDGE}|[)\\]]|[.!?](?!\\d)))`, 'g')
// "Meeting in B-10", "Pick-up at C-3", "@ B-10"
const AFTER = new RegExp(`(\\b(?:[Ii]n|[Aa]t)\\s+|@\\s*)([A-Z]{1,2})${DASH}(\\d{1,4}[A-Z]?)\\b(?!\\.\\d)`, 'g')

const alone = (pre, a, n) => (NOT_ROOMS.has(a) ? null : pre + a + n)

/**
 * The words with every room in them written without its hyphen ("Homeroom B-10" -> "Homeroom B10").
 * `{ room: true }` when the words are a room's own name, so any code in them is a room's.
 */
export function tidyRooms(text, { room = false } = {}) {
  if (typeof text !== 'string' || !/\d/.test(text)) return text
  if (room) return joined(text)
  return text
    .replace(SAID, (_, word, codes) => word + joined(codes))
    .replace(ALONE, (m, pre, a, n) => alone(pre, a, n) ?? m)
    .replace(AFTER, (m, pre, a, n) => alone(pre, a, n) ?? m)
}

/** A calendar event as it is shown: its title, place and notes with their rooms tidied. */
export const tidyEvent = (e) => (e ? { ...e, title: tidyRooms(e.title), place: tidyRooms(e.place), notes: tidyRooms(e.notes) } : e)
