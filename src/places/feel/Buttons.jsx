import { useMemo, useState } from 'react'
import { Card } from '../../ui/Card.jsx'
import { Toast } from '../../ui/Toast.jsx'
import { FoodIcon } from '../../kitchen/FoodIcon.jsx'
import { iconFor } from '../../lib/kitchen/food.js'
import { Head, TINT, PRIVATE } from './shared.jsx'
import { buttons, chipsOf, keyOf, splitItems, shown, tally, LIMITS, LEARN } from '../../lib/feel.js'

// /feel/buttons: the keeper's own buttons. Taking one away happens at once, with an Undo; one taken
// away is never learned back on its own; one added by hand is a button straight away. Kept in
// feel_settings.prefs.chips, so every phone of hers shows the same.
const FIELDS = [['foods', 'Foods', 'Add a food'], ['words', 'What it feels like', 'Add a word'], ['body', 'Where', 'Add a place']]

export default function Buttons({ f }) {
  const [undo, setUndo] = useState(null)
  const save = (field, next) => f.savePrefs({ chips: { ...(f.prefs.chips || {}), [field]: next } })
  return (
    <>
      <Head title="Your buttons" crumb={['/feel', 'Food & Feel']} />
      <Card tint={TINT} label="How they’re learned" glyph="star" className="span-6">
        <p>Anything you write on {LEARN.days} different days in {LEARN.window} becomes a button by itself, and the buttons line up for the hour: your usual breakfast things first in the morning. The same plate three times becomes one button. Take away any you don’t want and it stays away.</p>
      </Card>
      {FIELDS.map(([field, title, add]) => <Field key={field} field={field} title={title} add={add} f={f} onChange={(next, said) => { const before = chipsOf(f.prefs, field); save(field, next); setUndo({ said, back: () => save(field, before) }) }} />)}
      <Card tint={TINT} label="Yours alone" glyph="pot" className="span-6">
        <p>{PRIVATE}</p>
        <button type="button" className="btn ghost" onClick={() => download(f.entries)}>Download everything you’ve kept</button>
      </Card>
      {undo && <Toast action="Undo" onAction={() => { undo.back(); setUndo(null) }} onClose={() => setUndo(null)}>{undo.said}</Toast>}
    </>
  )
}

function Field({ field, title, add, f, onChange }) {
  const list = useMemo(() => buttons(f.entries, field, { prefs: f.prefs }), [f.entries, f.prefs, field])
  const mine = chipsOf(f.prefs, field)
  const names = useMemo(() => tally(f.entries, field), [f.entries, field])
  const [text, setText] = useState('')
  const hide = (b) => onChange({ pinned: mine.pinned.filter((p) => keyOf(p) !== b.key), hidden: [...mine.hidden, b.key] }, `Took away ${b.label}.`)
  const back = (k) => onChange({ ...mine, hidden: mine.hidden.filter((h) => h !== k) }, 'Brought it back.')
  const pin = () => {
    const items = splitItems(text, LIMITS[field][1])
    if (!items.length) return
    const keys = new Set(items.map(keyOf))
    onChange({ pinned: [...mine.pinned.filter((p) => !keys.has(keyOf(p))), ...items].slice(-60), hidden: mine.hidden.filter((h) => !keys.has(h)) }, `Added ${items.join(', ')}.`)
    setText('')
  }
  return (
    <Card tint={TINT} label={title} glyph="star" className="span-3">
      <ul className="fe-manage">
        {list.map((b) => (
          <li key={b.key}>
            {field === 'foods' && iconFor(b.label) && <FoodIcon name={iconFor(b.label)} size={22} />}
            <span>{b.label}<small>{b.pinned ? 'added by you' : b.learned ? `learned: written ${b.n} times` : 'to start with'}</small></span>
            <button type="button" aria-label={`Take away ${b.label}`} onClick={() => hide(b)}>✕</button>
          </li>
        ))}
      </ul>
      <div className="fe-own-row">
        <label><span className="sr">{add}</span><input value={text} placeholder={`${add}…`} maxLength={200} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); pin() } }} /></label>
        <button type="button" className="btn ghost" disabled={!text.trim()} onClick={pin}>Add</button>
      </div>
      {mine.hidden.length > 0 && (
        <details className="fe-hidden">
          <summary>Taken away ({mine.hidden.length})</summary>
          <ul>{mine.hidden.map((k) => <li key={k}><span>{(names.get(k) || {}).label || shown(k)}</span><button type="button" className="fe-link" onClick={() => back(k)}>Bring back</button></li>)}</ul>
        </details>
      )}
    </Card>
  )
}

function download(entries) {
  const data = { kind: 'teamhicks-food-and-feel', version: 1, made: new Date().toISOString().slice(0, 10), entries: entries.filter((e) => !e.queued).map(({ at, on_date, meal, foods, pain, words, body, note }) => ({ at, on_date, meal, foods, pain, words, body, note })) }
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `food-and-feel-${data.made}.json` })
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000)
}
