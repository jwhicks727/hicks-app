import { useMemo, useState } from 'react'
import { Card } from '../../ui/Card.jsx'
import { Head, TINT } from './shared.jsx'
import { headline } from './Patterns.jsx'
import { addDays } from '../../lib/cal/dates.js'
import { report, longDay, shortDay, clockAt, painColour, MEAL_NAMES, AMOUNTS, TAG_WORDS } from '../../lib/feel.js'

// /feel/report: a stretch of days summed up for a doctor's visit, laid out to print (or save as a
// PDF from the phone's share sheet) and to download for a spreadsheet. Made here on the phone:
// nothing is sent anywhere until she prints or shares it herself.
const RANGES = [[14, 'Two weeks'], [30, 'A month'], [90, 'Three months']]

export default function Report({ f, me, today, found }) {
  const [days, setDays] = useState(30), [notes, setNotes] = useState(false), [finds, setFinds] = useState(true), [quick, setQuick] = useState(true)
  const from = addDays(today, -days + 1)
  const r = useMemo(() => report(f.entries.filter((e) => !e.queued), from, today), [f.entries, from, today])
  const likely = found && found.ready ? found.findings : []
  return (
    <>
      <Head title="For the doctor" crumb={['/feel', 'Food & Feel']} />
      <Card tint={TINT} label="What to include" glyph="calendar" className="span-6 fe-noprint">
        <div className="choice-row" role="group" aria-label="How far back">{RANGES.map(([n, l]) => <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}>{l}</button>)}</div>
        <label className="check-row"><input type="checkbox" checked={finds} onChange={(e) => setFinds(e.target.checked)} /> What the trigger finder found</label>
        <label className="check-row"><input type="checkbox" checked={quick} onChange={(e) => setQuick(e.target.checked)} /> Quick notes (medicine, sleep, stress, period)</label>
        <label className="check-row"><input type="checkbox" checked={notes} onChange={(e) => setNotes(e.target.checked)} /> My notes (off unless you want them shown)</label>
        <div className="form-actions">
          <button type="button" className="btn" onClick={() => window.print()}>Print or save as PDF</button>
          <button type="button" className="btn ghost" onClick={() => downloadCsv(r, notes, quick)}>Download for a spreadsheet</button>
        </div>
        <p className="muted">Made here on your phone. Nothing leaves it until you print, save or share it yourself.</p>
      </Card>
      <article className="card span-6 fe-report fe-printable" style={{ '--tint': TINT }}>
        <header className="fe-r-head">
          <h2>Food &amp; Feel{me ? `: ${me.name}` : ''}</h2>
          <p>{longDay(from)} to {longDay(today)}. Pain is 0 (none) to 10 (the worst imaginable), noted a few times a day.</p>
        </header>
        {!r.entries ? <p className="muted">Nothing kept in these days yet.</p> : (
          <>
            <div className="figures fe-r-figs">
              <div><b>{r.avg ?? '–'}</b><span>average pain</span></div>
              <div><b>{r.max ?? '–'}</b><span>highest</span></div>
              <div><b>{r.daysWithPain}</b><span>days with readings</span></div>
              <div><b>{r.gentle}</b><span>gentle days (3 or under)</span></div>
              <div><b>{r.hard}</b><span>hard days (7 or more)</span></div>
            </div>
            <DailyChart days={r.days} />
            <div className="fe-r-cols">
              {r.words.length > 0 && <section><h3>How it felt</h3><ul>{r.words.map((x) => <li key={x.label}>{x.label} <b>{x.n}</b></li>)}</ul></section>}
              {r.body.length > 0 && <section><h3>Where</h3><ul>{r.body.map((x) => <li key={x.label}>{x.label} <b>{x.n}</b></li>)}</ul></section>}
              {r.foods.length > 0 && <section><h3>Eaten most</h3><ul>{r.foods.map((x) => <li key={x.label}>{x.label} <b>{x.n}</b></li>)}</ul></section>}
            </div>
            {finds && likely.length > 0 && (
              <section className="fe-r-finds">
                <h3>What the trigger finder found</h3>
                <p className="muted">Worked out from these notes by comparing pain after each food and habit with pain otherwise, allowing for how many were compared. Patterns, not diagnoses.</p>
                {likely.map((x) => <div key={x.id}><b>{headline(x)}</b> ({x.sure.toLowerCase()}). {x.lines[0]}</div>)}
              </section>
            )}
            <h3>Every entry</h3>
            <table className="fe-r-table">
              <colgroup><col style={{ width: '17%' }} /><col style={{ width: '39%' }} /><col style={{ width: '9%' }} /><col style={{ width: '35%' }} /></colgroup>
              <thead><tr><th>When</th><th>Ate</th><th>Pain</th><th>{notes ? 'Felt, and notes' : 'Felt'}</th></tr></thead>
              <tbody>
                {r.list.map((e) => (
                  <tr key={e.id}>
                    <td>{shortDay(e.on_date)}<br /><small>{clockAt(e.at)}</small></td>
                    <td>{e.meal && (e.foods || []).length ? <small>{MEAL_NAMES[e.meal]}: </small> : null}{ate(e)}</td>
                    <td>{e.pain != null ? <b className="fe-r-pain" style={{ '--pc': painColour(e.pain) }}>{e.pain}</b> : ''}</td>
                    <td>{[...(e.words || []), ...(e.body || [])].join(', ')}{quick && (e.tags || []).length ? <><br /><small>{tagWords(e)}</small></> : null}{notes && e.note ? <><br /><small>{e.note}</small></> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </article>
    </>
  )
}

const ate = (e) => (e.foods || []).map((x) => (e.portions && e.portions[x] ? `${x} (${AMOUNTS[e.portions[x]]})` : x)).join(', ')
const tagWords = (e) => (e.tags || []).map((t) => TAG_WORDS[t]).filter(Boolean).join('; ')

/** Each day's average pain as a bar, its highest as a tick above it. */
function DailyChart({ days }) {
  const n = days.length, w = 300 / n
  const y = (p) => 92 - p * 8.5
  return (
    <svg className="fe-r-chart" viewBox="0 0 320 112" role="img" aria-label="Average and highest pain each day">
      {[0, 5, 10].map((p) => <g key={p}><line x1="18" x2="318" y1={y(p)} y2={y(p)} className="fe-grid" /><text x="2" y={y(p) + 3} className="fe-ax">{p}</text></g>)}
      {days.map((d, i) => d.readings ? (
        <g key={d.date}>
          <rect x={18 + i * w + w * 0.15} y={y(d.avg)} width={w * 0.7} height={Math.max(1, 92 - y(d.avg))} fill={painColour(d.avg)} rx="1" />
          <rect x={18 + i * w + w * 0.1} y={y(d.max) - 1} width={w * 0.8} height="2" className="fe-r-max" />
        </g>
      ) : null)}
      {days.map((d, i) => (i === 0 || i === n - 1 || ((n > 20 ? i % 7 === 0 : i % 3 === 0) && n - 1 - i >= (n > 20 ? 4 : 2))) && <text key={d.date + 't'} x={18 + i * w + w / 2} y="108" textAnchor="middle" className="fe-ax">{shortDay(d.date)}</text>)}
    </svg>
  )
}

/** A spreadsheet of every entry in the stretch, made on the phone. */
function downloadCsv(r, notes, quick) {
  const cell = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const head = ['Date', 'Time', 'Meal', 'Ate', 'Pain (0-10)', 'Felt like', 'Where', ...(quick ? ['Also'] : []), ...(notes ? ['Note'] : [])]
  const rows = r.list.map((e) => [e.on_date, clockAt(e.at), e.meal ? MEAL_NAMES[e.meal] : '', ate(e).replace(/, /g, '; '), e.pain ?? '', (e.words || []).join('; '), (e.body || []).join('; '), ...(quick ? [tagWords(e)] : []), ...(notes ? [e.note || ''] : [])])
  const csv = [head, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `food-and-feel-${r.from}-to-${r.to}.csv` })
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000)
}
