import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './supabase.js'
import { fetchAll } from './useCalendar.js'
import { cleanEntry, retryable, enqueue, dequeue, keyOf, ingredientsOf } from './feel.js'
import { parseRecipe } from './kitchen/recipe.js'
import { findTriggers } from './triggers.js'

// The signed-in person's own Food & Feel notes. The database returns only the
// keeper's rows (the food_and_feel migration), so a screen can't show anyone
// else's even by mistake. Nothing here goes to Claude.

const COLS = 'id, at, on_date, meal, foods, portions, pain, words, body, tags, note'
// A save that couldn't go yet waits here, under the drafts' prefix, so signing out clears it
const OUTBOX = 'teamhicks.draft.feel.outbox'
export const readOutbox = () => { try { return JSON.parse(localStorage.getItem(OUTBOX) || '[]') } catch { return [] } }
const writeOutbox = (list) => { try { if (list.length) localStorage.setItem(OUTBOX, JSON.stringify(list)); else localStorage.removeItem(OUTBOX) } catch { /* a private window: it can't wait, the form says so */ } }

const newestFirst = (a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)
const message = (error) => (error && (error.message || String(error))) || 'It couldn’t be kept just now.'

export function useFeel(session, me) {
  const [state, setState] = useState({ entries: [], prefs: {}, hasPrefs: false, loaded: false, error: null })
  const [queued, setQueued] = useState(readOutbox)
  const [n, setN] = useState(0)
  const flushing = useRef(false), prefsRef = useRef({})

  useEffect(() => {
    let live = true
    if (!supabase || !session) { setState((s) => ({ ...s, loaded: Boolean(supabase && session === null) })); return undefined }
    const since = new Date(Date.now() - 400 * 864e5).toISOString()
    Promise.all([
      fetchAll(() => supabase.from('feel_entries').select(COLS).gte('at', since).order('at', { ascending: false }).order('id')),
      supabase.from('feel_settings').select('prefs').maybeSingle(),
    ]).then(([e, st]) => {
      if (!live) return
      prefsRef.current = (st.data && st.data.prefs) || {}
      setState({ entries: e.data || [], prefs: prefsRef.current, hasPrefs: Boolean(st.data), loaded: true, error: (e.error || st.error || {}).message || null })
    })
    return () => { live = false }
  }, [session, n])

  /** Send what's waiting on the phone, oldest first, stopping at the first that still can't go. */
  const flush = useCallback(async () => {
    if (flushing.current || !supabase) return
    flushing.current = true
    try {
      for (const q of readOutbox()) {
        const { qid, ...row } = q
        let r
        try { r = await supabase.from('feel_entries').insert(row).select(COLS).single() } catch (err) { r = { error: err } }
        if (r.error && retryable(r.error)) break
        writeOutbox(dequeue(readOutbox(), qid))
        if (r.data) setState((s) => ({ ...s, entries: [r.data, ...s.entries].sort(newestFirst) }))
      }
    } finally { flushing.current = false; setQueued(readOutbox()) }
  }, [])

  useEffect(() => {
    if (!session) return undefined
    const go = () => { if (readOutbox().length && navigator.onLine !== false) flush() }
    go()
    window.addEventListener('online', go)
    const t = setInterval(go, 2 * 60e3)
    return () => { window.removeEventListener('online', go); clearInterval(t) }
  }, [session, flush])

  /** Keep an entry. { row, queued, error }: when there's no signal it waits on the phone and goes later. */
  const add = useCallback(async (form) => {
    const row = cleanEntry(form)
    if (!row) return { error: 'There’s nothing in it to keep yet.' }
    let r
    try { r = await supabase.from('feel_entries').insert(row).select(COLS).single() } catch (err) { r = { error: err } }
    if (!r.error) { setState((s) => ({ ...s, entries: [r.data, ...s.entries].sort(newestFirst) })); return { row: r.data } }
    if (retryable(r.error)) {
      const list = enqueue(readOutbox(), row)
      writeOutbox(list); setQueued(list)
      return { row: { ...row, id: list[list.length - 1].qid, queued: true }, queued: true }
    }
    return { error: message(r.error) }
  }, [])

  const update = useCallback(async (id, form) => {
    const row = cleanEntry(form)
    if (!row) return { error: 'There’s nothing in it to keep. Remove it instead?' }
    const r = await supabase.from('feel_entries').update(row).eq('id', id).select(COLS).single()
    if (r.error) return { error: message(r.error) }
    setState((s) => ({ ...s, entries: s.entries.map((e) => (e.id === id ? r.data : e)).sort(newestFirst) }))
    return { row: r.data }
  }, [])

  /** Remove one at once (the screen offers an Undo, which keeps it again). */
  const remove = useCallback(async (entry) => {
    if (entry.queued) { const list = dequeue(readOutbox(), entry.id); writeOutbox(list); setQueued(list); return { error: null } }
    setState((s) => ({ ...s, entries: s.entries.filter((e) => e.id !== entry.id) }))
    const r = await supabase.from('feel_entries').delete().eq('id', entry.id)
    if (r.error) { setState((s) => ({ ...s, entries: [entry, ...s.entries].sort(newestFirst) })); return { error: message(r.error) } }
    return { error: null }
  }, [])

  const restore = useCallback(async (entry) => {
    const { id, queued: q, ...rest } = entry // eslint-disable-line no-unused-vars
    return add({ ...rest, at: entry.at })
  }, [add])

  /** The keeper's own choices, merged in and kept (buttons, patterns read, a test). */
  const savePrefs = useCallback(async (patch) => {
    const next = { ...prefsRef.current, ...patch }
    prefsRef.current = next
    setState((s) => ({ ...s, prefs: next, hasPrefs: true }))
    if (!me) return { error: 'Signed in, but not found on the family list.' }
    const r = await supabase.from('feel_settings').upsert({ member_id: me.id, prefs: next }, { onConflict: 'member_id' })
    return { error: r.error ? message(r.error) : null }
  }, [me])

  // The same list until something changes, so the buttons and the trigger finder only work again when it does
  const entries = useMemo(() => (queued.length ? [...queued.map((q) => ({ ...q, id: q.qid, queued: true })), ...state.entries].sort(newestFirst) : state.entries), [queued, state.entries])
  return { ...state, entries, waiting: queued.length, add, update, remove, restore, savePrefs, flush, reload: useCallback(() => setN((x) => x + 1), []) }
}

/**
 * The trigger finder, run off the main thread (src/lib/triggerWorker.js) a moment after the notes
 * change; only what it needs goes to it (never a note's words), with what it noticed and confirmed
 * before and the cookbook's ingredients. Null until the first answer.
 */
export function useTriggers(entries, loaded, { noticed = {}, confirmed = {}, recipes = {} } = {}) {
  const [res, setRes] = useState(null)
  const worker = useRef(null), seq = useRef(0)
  const memo = JSON.stringify([noticed, confirmed]), recipesKey = Object.keys(recipes).length
  useEffect(() => {
    if (!loaded) return undefined
    const id = ++seq.current
    const send = entries.filter((e) => !e.queued).map(({ at, on_date, meal, foods, portions, pain, words, body, tags }) => ({ at, on_date, meal, foods, portions, pain, words, body, tags }))
    const opts = { now: Date.now(), noticed, confirmed, recipes }
    const here = () => setRes(findTriggers(send, opts))
    const t = setTimeout(() => {
      try {
        if (!worker.current && typeof Worker !== 'undefined') worker.current = new Worker(new URL('./triggerWorker.js', import.meta.url), { type: 'module' })
        if (!worker.current) { here(); return }
        worker.current.onmessage = (e) => { if (e.data && e.data.id === seq.current) { if (e.data.result) setRes(e.data.result); else here() } }
        worker.current.onerror = () => { worker.current = null; here() }
        worker.current.postMessage({ id, entries: send, ...opts })
      } catch { here() }
    }, 350)
    return () => clearTimeout(t)
  }, [entries, loaded, memo, recipesKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (worker.current) worker.current.terminate() }, [])
  return res
}

/** The family cookbook's titles and each dish's ingredients, so a dish she ate counts as what was in it. */
export function useFeelRecipes(session) {
  const [state, setState] = useState({ titles: [], map: {} })
  useEffect(() => {
    let live = true
    if (!supabase || !session) return undefined
    fetchAll(() => supabase.from('recipes').select('id, title, body').order('title').order('id')).then(({ data }) => {
      if (!live || !data) return
      const map = {}
      for (const r of data) { try { const ings = ingredientsOf(parseRecipe(r.body).groups); if (ings.length) map[keyOf(r.title)] = ings } catch { /* a recipe that won't read is left out */ } }
      setState({ titles: data.map((r) => r.title), map })
    })
    return () => { live = false }
  }, [session])
  return state
}

/**
 * Home's glance: does this person keep Food & Feel, is a pattern waiting to be read, what does a test
 * ask of today, and when was pain last kept (for the check-in)? Their own rows only.
 */
export function useFeelGlance(session, on) {
  const [g, setG] = useState({ loaded: false, keeps: false, unread: 0, test: null, lastPain: null })
  const [n, setN] = useState(0)
  useEffect(() => {
    let live = true
    if (!supabase || !session || !on) return undefined
    Promise.all([
      supabase.from('feel_settings').select('prefs').maybeSingle(),
      supabase.from('feel_entries').select('at').not('pain', 'is', null).order('at', { ascending: false }).limit(1),
    ]).then(([st, last]) => {
      if (!live) return
      const prefs = (st.data && st.data.prefs) || {}
      setG({ loaded: true, keeps: Boolean(st.data), unread: +prefs.unread || 0, test: prefs.test || null, lastPain: (last.data && last.data[0] && last.data[0].at) || null })
    })
    return () => { live = false }
  }, [session, on, n])
  return { ...g, reload: useCallback(() => setN((x) => x + 1), []) }
}

/** A pain reading kept straight from Home's check-in (its keeper's own row, like any other). */
export async function keepPainNow(pain) {
  const row = cleanEntry({ at: new Date().toISOString(), foods: [], pain })
  if (!row || !supabase) return { error: 'It couldn’t be kept just now.' }
  const r = await supabase.from('feel_entries').insert(row)
  return { error: r.error ? message(r.error) : null }
}
