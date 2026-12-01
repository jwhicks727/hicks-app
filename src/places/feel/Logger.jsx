import { useMemo, useState } from 'react'
import { useDraft } from '../../lib/useDraft.js'
import { FoodIcon } from '../../kitchen/FoodIcon.jsx'
import { iconFor } from '../../lib/kitchen/food.js'
import {
  buttons, suggest, usuals, splitItems, addItems, hasItem, dropItem, blankEntry, instantFor, hmAt, clockAt, dayAt, mealAt, hourAt,
  saveWords, painColour, inkOn, PAIN_WORDS, painBand, MEALS, MEAL_NAMES, LIMITS, TAGS, AMOUNTS, nextAmount, keyOf,
} from '../../lib/feel.js'

// The form for one moment: what was eaten, how the pain is, or both. Her buttons are learned from
// what she writes (src/lib/feel.js) and ordered for the hour; typing suggests what she's written
// before. Half-done, it waits on the device (useDraft) until kept or cancelled.
const fromEntry = (e) => ({ at: e.at, timeSet: true, meal: e.meal || mealAt(hourAt(e.at)), foods: [...(e.foods || [])], portions: { ...(e.portions || {}) }, pain: e.pain, words: [...(e.words || [])], body: [...(e.body || [])], tags: [...(e.tags || [])], note: e.note || '', typing: { foods: '', words: '', body: '' }, noteOpen: Boolean(e.note) })

export default function Logger({ f, today, date = today, entry = null, onKept, onCancel, startOn = null, cookbook = [] }) {
  const past = date !== today
  const blank = useMemo(() => (entry ? fromEntry(entry) : { ...(past ? { ...blankEntry(instantFor(date, '12:00')), timeSet: true } : blankEntry()), typing: { foods: '', words: '', body: '' }, noteOpen: false }), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [d, setD, clear] = useDraft(entry ? `feel.edit.${entry.id}` : `feel.new.${past ? date : 'now'}`, blank)
  const [tab, setTab] = useState(startOn || (entry && !(entry.foods || []).length ? 'feel' : 'food'))
  const [busy, setBusy] = useState(false), [err, setErr] = useState(null)
  const set = (patch) => { setErr(null); setD({ ...d, ...patch }) }
  const typing = d.typing || { foods: '', words: '', body: '' }
  const setTyping = (field, v) => set({ typing: { ...typing, [field]: v } })
  const toggle = (field, label) => set({ [field]: hasItem(d[field], label) ? dropItem(d[field], label) : addItems(d[field], [label], LIMITS[field][0]) })
  // How much: a tap on a food in the tray says a lot, then a little, then a normal amount again
  const portions = d.portions || {}
  const amountOf = (label) => { const k = Object.keys(portions).find((x) => keyOf(x) === keyOf(label)); return k ? portions[k] : null }
  const cycle = (label) => {
    const next = nextAmount(amountOf(label)), rest = Object.fromEntries(Object.entries(portions).filter(([x]) => keyOf(x) !== keyOf(label)))
    set({ portions: next ? { ...rest, [label]: next } : rest })
  }
  const tags = d.tags || []
  const tag = (k) => set({ tags: tags.includes(k) ? tags.filter((x) => x !== k) : [...tags, k] })
  const addTo = (field, items) => set({ [field]: addItems(d[field], items, LIMITS[field][0]), typing: { ...typing, [field]: '' } })

  // With what's typed but not yet added, so nothing written is lost on Keep
  const form = () => ({
    ...d,
    foods: addItems(d.foods, splitItems(typing.foods, LIMITS.foods[1]), LIMITS.foods[0]),
    words: addItems(d.words, splitItems(typing.words, LIMITS.words[1]), LIMITS.words[0]),
    body: addItems(d.body, splitItems(typing.body, LIMITS.body[1]), LIMITS.body[0]),
    at: d.timeSet ? d.at : new Date().toISOString(),
  })
  async function keep() {
    const fm = form()
    if (Date.parse(fm.at) > Date.now() + 10 * 60e3) { setErr('That time hasn’t come yet today.'); return }
    if (dayAt(fm.at) !== date && !entry) { setErr(`That time falls on another day. Pick a time on ${date === today ? 'today' : 'this day'}.`); return }
    setBusy(true)
    const r = entry ? await f.update(entry.id, fm) : await f.add(fm)
    setBusy(false)
    if (r.error) { setErr(r.error); return }
    clear()
    setTab('food')
    onKept && onKept(r.row, r.queued)
  }
  const full = form()
  const has = { food: full.foods.length, feel: (full.pain != null ? 1 : 0) + full.words.length + full.body.length + (full.tags || []).length }
  const nothing = !full.foods.length && full.pain == null && !full.words.length && !full.body.length && !(full.tags || []).length && !String(d.note || '').trim()

  return (
    <div className="fe-logger">
      <div className="fe-tabs" role="tablist" aria-label="What to keep">
        <button type="button" role="tab" aria-selected={tab === 'food'} onClick={() => setTab('food')}>What I ate{has.food > 0 && <b>{has.food}</b>}</button>
        <button type="button" role="tab" aria-selected={tab === 'feel'} onClick={() => setTab('feel')}>How I feel{has.feel > 0 && <b>{full.pain != null ? full.pain : has.feel}</b>}</button>
      </div>

      {tab === 'food' ? (
        <div className="fe-pane" role="tabpanel">
          <div className="choice-row fe-meals" role="group" aria-label="Which meal">
            {MEALS.map((m) => <button key={m} type="button" aria-pressed={d.meal === m} onClick={() => set({ meal: m })}>{MEAL_NAMES[m]}</button>)}
          </div>
          <Usuals f={f} meal={d.meal} chosen={d.foods} onAdd={(u) => set({ foods: addItems(d.foods, u.items, LIMITS.foods[0]), meal: u.meal || d.meal })} />
          <Chips field="foods" f={f} meal={d.meal} chosen={d.foods} onToggle={(l) => toggle('foods', l)} />
          <Own field="foods" f={f} chosen={d.foods} value={typing.foods} onChange={(v) => setTyping('foods', v)} onAdd={(items) => addTo('foods', items)} placeholder="Something else, or a dish from the cookbook…" label="Something else you ate" cookbook={cookbook} />
          <Tray field="foods" list={d.foods} onRemove={(l) => toggle('foods', l)} amountOf={amountOf} onAmount={cycle} />
          {d.foods.length > 0 && <p className="muted fe-hint">Tap a food above to say you had a lot or a little.</p>}
        </div>
      ) : (
        <div className="fe-pane" role="tabpanel">
          <PainScale value={d.pain} onChange={(v) => set({ pain: v })} />
          <h3 className="fe-h">What it feels like</h3>
          <Chips field="words" f={f} chosen={d.words} onToggle={(l) => toggle('words', l)} max={10} />
          <Own field="words" f={f} chosen={d.words} value={typing.words} onChange={(v) => setTyping('words', v)} onAdd={(items) => addTo('words', items)} placeholder="In your own words…" label="Another word for it" />
          <h3 className="fe-h">Where</h3>
          <Chips field="body" f={f} chosen={d.body} onToggle={(l) => toggle('body', l)} max={10} />
          <Own field="body" f={f} chosen={d.body} value={typing.body} onChange={(v) => setTyping('body', v)} onAdd={(items) => addTo('body', items)} placeholder="Somewhere else…" label="Somewhere else" />
          <Tray field="words" list={[...d.words, ...d.body]} onRemove={(l) => (hasItem(d.words, l) ? toggle('words', l) : toggle('body', l))} />
          <h3 className="fe-h">Anything else today?</h3>
          <div className="fe-chips fe-tags">
            {TAGS.map(([k, words]) => <button key={k} type="button" className="fe-chip" aria-pressed={tags.includes(k)} onClick={() => tag(k)}><span>{words}</span></button>)}
          </div>
          {tags.includes('meds') && <p className="muted fe-hint">The trigger finder leaves out the next few hours of pain readings: medicine hides what food did.</p>}
        </div>
      )}

      <div className="fe-when">
        {past || entry ? (
          <label className="fe-time">At<input type="time" value={hmAt(d.at)} onChange={(e) => e.target.value && set({ at: instantFor(entry ? dayAt(entry.at) : date, e.target.value), timeSet: true })} /></label>
        ) : (
          <div className="choice-row" role="group" aria-label="When">
            <button type="button" aria-pressed={!d.timeSet} onClick={() => set({ timeSet: false, at: new Date().toISOString() })}>Now</button>
            <button type="button" aria-pressed={d.timeSet} onClick={() => set({ timeSet: true, at: d.timeSet ? d.at : new Date(Date.now() - 60 * 60e3).toISOString() })}>Earlier today</button>
            {d.timeSet && <label className="fe-time"><span className="sr">The time</span><input type="time" value={hmAt(d.at)} onChange={(e) => e.target.value && set({ at: instantFor(today, e.target.value), timeSet: true, meal: d.foods.length ? d.meal : mealAt(+e.target.value.slice(0, 2)) })} /></label>}
          </div>
        )}
        {!d.noteOpen ? <button type="button" className="fe-link" onClick={() => set({ noteOpen: true })}>Add a note</button> : null}
      </div>
      {d.noteOpen && <label className="fe-note"><span className="sr">A note</span><textarea rows={2} maxLength={4000} value={d.note} placeholder="Anything else: sleep, stress, the weather, what helped…" onChange={(e) => set({ note: e.target.value })} /></label>}

      <div className="form-actions">
        <button type="button" className="btn" disabled={busy || nothing} onClick={keep}>{busy ? 'Keeping…' : entry ? 'Keep the changes' : saveWords(full)}</button>
        {(onCancel || !nothing) && <button type="button" className="btn ghost" onClick={() => { clear(); setTab('food'); onCancel && onCancel() }}>{entry ? 'Cancel' : 'Clear'}</button>}
      </div>
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  )
}

/** The buttons for one field, best for the hour first; a few, and the rest a tap away. */
function Chips({ field, f, chosen, onToggle, meal = null, max = 12 }) {
  const list = useMemo(() => buttons(f.entries, field, { prefs: f.prefs, meal }), [f.entries, f.prefs, field, meal])
  const [all, setAll] = useState(false)
  const shown = all ? list : list.slice(0, max)
  if (!list.length) return null
  return (
    <div className="fe-chips">
      {shown.map((b) => {
        const icon = field === 'foods' ? iconFor(b.label) : null
        return (
          <button key={b.key} type="button" className="fe-chip" aria-pressed={hasItem(chosen, b.label)} onClick={() => onToggle(b.label)}>
            {icon && <FoodIcon name={icon} size={24} />}
            <span>{b.label}</span>
            {b.fresh && <i className="fe-new" title="Learned from what you write">new</i>}
          </button>
        )
      })}
      {list.length > max && <button type="button" className="fe-chip fe-more" onClick={() => setAll(!all)}>{all ? 'Fewer' : `${list.length - max} more`}</button>}
    </div>
  )
}

/** The plates she has again and again, one tap each. */
function Usuals({ f, meal, chosen, onAdd }) {
  const list = useMemo(() => usuals(f.entries, { meal, prefs: f.prefs }), [f.entries, f.prefs, meal])
  if (!list.length) return null
  return (
    <div className="fe-usuals">
      {list.map((u) => {
        const all = u.items.every((i) => hasItem(chosen, i))
        return (
          <button key={u.id} type="button" className="fe-usual" aria-pressed={all} onClick={() => onAdd(u)}>
            <span className="fe-usual-art" aria-hidden="true">{u.items.slice(0, 3).map((i) => iconFor(i)).filter(Boolean).map((n) => <FoodIcon key={n} name={n} size={26} />)}</span>
            <span className="fe-usual-t"><b>{u.title}</b><span>{u.items.join(' · ')}</span></span>
          </button>
        )
      })}
    </div>
  )
}

/** Typing her own: Enter or a comma adds it; what she's written before is suggested as she types. */
function Own({ field, f, chosen, value, onChange, onAdd, placeholder, label, cookbook = [] }) {
  const sugg = useMemo(() => {
    const mine = suggest(value, f.entries, field, { prefs: f.prefs, exclude: chosen })
    const q = value.trim().toLowerCase()
    if (q.length < 2 || !cookbook.length) return mine
    // Dishes from the family cookbook: the trigger finder counts what's in them
    const have = new Set([...mine.map((x) => x.key), ...chosen.map(keyOf)])
    const dishes = cookbook.filter((t) => t.toLowerCase().split(/\s+/).some((w) => w.startsWith(q)) && !have.has(keyOf(t))).slice(0, 3).map((t) => ({ key: keyOf(t), label: t, dish: true }))
    return [...mine.slice(0, 5), ...dishes]
  }, [value, f.entries, f.prefs, field, chosen, cookbook])
  const commit = (t) => { const items = splitItems(t, LIMITS[field][1]); if (items.length) onAdd(items); else onChange('') }
  return (
    <div className="fe-own">
      <div className="fe-own-row">
        <label><span className="sr">{label}</span>
          <input value={value} placeholder={placeholder} enterKeyHint="done" autoCapitalize="sentences" maxLength={300}
            onChange={(e) => { const v = e.target.value; if (/[,;\n]/.test(v)) commit(v); else onChange(v) }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(value) } }} />
        </label>
        <button type="button" className="btn ghost" disabled={!value.trim()} onClick={() => commit(value)}>Add</button>
      </div>
      {sugg.length > 0 && (
        <div className="fe-sugg" aria-label="You’ve written before">
          {sugg.map((s) => <button key={s.key} type="button" className="fe-chip" onClick={() => onAdd([s.label])}>{field === 'foods' && iconFor(s.label) && <FoodIcon name={iconFor(s.label)} size={22} />}<span>{s.label}</span>{s.dish && <i className="fe-dish">cookbook</i>}</button>)}
        </div>
      )}
    </div>
  )
}

/** What's in this one so far, each with its ✕ (even ones that aren't buttons yet). */
function Tray({ list, onRemove, amountOf = null, onAmount = null }) {
  if (!list.length) return null
  return (
    <ul className="fe-tray" aria-label="In this one">
      {list.map((l) => {
        const a = amountOf ? amountOf(l) : null
        return (
          <li key={l} className={a ? 'fe-amt-' + a : ''}>
            {onAmount
              ? <button type="button" className="fe-tray-name" aria-label={`${l}: ${a ? AMOUNTS[a] : 'a normal amount'}. Tap to change how much.`} onClick={() => onAmount(l)}>{l}{a && <small>{AMOUNTS[a]}</small>}</button>
              : <span>{l}</span>}
            <button type="button" aria-label={`Take out ${l}`} onClick={() => onRemove(l)}>✕</button>
          </li>
        )
      })}
    </ul>
  )
}

/** Pain, 0 to 10: calm sea to deep wine. Tapping the chosen one again clears it. */
export function PainScale({ value, onChange }) {
  return (
    <div className="fe-scale-wrap">
      <div className="fe-scale" role="radiogroup" aria-label="Pain, from 0 (none) to 10 (the worst)">
        {Array.from({ length: 11 }, (_, n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}: ${PAIN_WORDS[n]}`} style={{ '--pc': painColour(n), '--pi': inkOn(n) }} onClick={() => onChange(value === n ? null : n)}>{n}</button>
        ))}
      </div>
      {value != null
        ? <p className="fe-says" style={{ '--pc': painColour(value) }}><b>{value}</b><span>{PAIN_WORDS[value]}<small>{painBand(value)}</small></span></p>
        : <p className="muted fe-says-hint">How much it hurts right now: 0 is none, 10 the worst you can imagine.</p>}
    </div>
  )
}

export { clockAt }
