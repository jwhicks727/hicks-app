import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { tidyRooms, tidyEvent } from '../src/lib/rooms.js'

test('a room the words name is written without its hyphen', () => {
  assert.equal(tidyRooms('Room B-10'), 'Room B10')
  assert.equal(tidyRooms('Parent meeting, Room B-10'), 'Parent meeting, Room B10')
  assert.equal(tidyRooms('Homeroom B-10 first'), 'Homeroom B10 first')
  assert.equal(tidyRooms('Classroom #AB-102'), 'Classroom #AB102')
  assert.equal(tidyRooms('Rm. b-10'), 'Rm. B10', 'the letters in capitals')
  assert.equal(tidyRooms('room: c – 3'), 'room: C3', 'an en dash and spaces too')
  assert.equal(tidyRooms('Rooms B-10, B-12 and C-3'), 'Rooms B10, B12 and C3')
  assert.equal(tidyRooms('Rooms B-10/B-12'), 'Rooms B10/B12')
  assert.equal(tidyRooms('Portable 4-A'), 'Portable 4A', 'a number first')
  assert.equal(tidyRooms('Room K-1'), 'Room K1', 'a kindergarten room is a room when the words say so')
  assert.equal(tidyRooms('Room B-10A'), 'Room B10A')
})

test('a code standing alone is a room', () => {
  assert.equal(tidyRooms('B-10'), 'B10')
  assert.equal(tidyRooms('B-10, Wayne Ruble'), 'B10, Wayne Ruble')
  assert.equal(tidyRooms('Open house (B-10)'), 'Open house (B10)')
  assert.equal(tidyRooms('Back-to-School Night - B-10'), 'Back-to-School Night - B10', 'the spaced dash is a break, the joined one is not')
  assert.equal(tidyRooms('Back to School Night – B-10'), 'Back to School Night – B10')
  assert.equal(tidyRooms('Science fair: C-3'), 'Science fair: C3')
  assert.equal(tidyRooms('B-10/B-12'), 'B10/B12')
  assert.equal(tidyRooms('Tutoring in B-10 after school'), 'Tutoring in B10 after school')
  assert.equal(tidyRooms('Pick-up at C-3.'), 'Pick-up at C3.')
  assert.equal(tidyRooms('Staff meeting @ B-10'), 'Staff meeting @ B10')
})

test('a grade span, a road, a rating, a form and plain numbers keep their hyphens', () => {
  for (const s of ['Grades K-5', 'K-8 Spirit Day', 'TK-2 picnic', 'TK-2', 'Spirit week: K-5', 'Traffic on the I-10', 'Drive in on I-10',
    'Closed at SR-210', 'Movie night (PG-13)', 'W-2', 'Room 2-14', 'Call 555-1234', 'Grades 6-8', 'COVID-19 clinic', 'B-10th anniversary',
    'Field trip to the Lab-2 site', 'Plan for the 2026-27 year', 'T-shirt day', 'Bring a b-10 form', 'Main B-10 hallway', 'in B-10.5 hours']) {
    assert.equal(tidyRooms(s), s, s)
  }
})

test('a room’s own name: every code in it is a room’s', () => {
  assert.equal(tidyRooms('B-10', { room: true }), 'B10')
  assert.equal(tidyRooms('Science b-10', { room: true }), 'Science B10')
  assert.equal(tidyRooms('Room 4 - a', { room: true }), 'Room 4A')
  assert.equal(tidyRooms('Room 2-14', { room: true }), 'Room 2-14')
  assert.equal(tidyRooms('Cat café', { room: true }), 'Cat café')
})

test('anything else passes through', () => {
  for (const v of [null, undefined, '', 'No numbers here', 42]) assert.equal(tidyRooms(v), v)
  assert.equal(tidyEvent(null), null)
  const e = { id: 1, title: 'Open house, Room B-10', place: 'B-10, Wayne Ruble', notes: null, lat: 1 }
  assert.deepEqual(tidyEvent(e), { id: 1, title: 'Open house, Room B10', place: 'B10, Wayne Ruble', notes: null, lat: 1 })
  assert.equal(e.title, 'Open house, Room B-10', 'the event read is never changed, only what is shown')
})

test('events, academy rooms and tasks are shown through it', () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
  const cal = read('../src/lib/useCalendar.js')
  assert.match(cal, /\(data \|\| \[\]\)\.map\(tidyEvent\)/, 'every event a screen lists')
  assert.match(cal, /event: tidyEvent\(data\) \|\| null/, 'one event on its page')
  const ac = read('../src/academy/useAcademy.js')
  assert.match(ac, /tidyRooms\(r\.name, \{ room: true \}\)/, 'a room Anna named')
  assert.match(ac, /tidyRooms\(t\.title\)/, 'her tasks')
  assert.match(read('../src/consoles/CalendarFromPicture.jsx'), /tidyRooms\(e\.title\)/, 'a calendar read from a picture, before it is kept')
})
