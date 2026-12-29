'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { INTERVALS, review } from '../lib/library.mjs'
import { QUOTES, type Quote } from '../lib/quotes'
import { dayNumber, maskWords } from '../lib/search.mjs'
import { allQuotes, dispatch, useStore } from '../lib/store'

const when = (days: number) => (days <= 0 ? 'Due today' : days === 1 ? 'Tomorrow' : `In ${days} days`)
const STARTERS = [...QUOTES].sort((a, b) => a.text.length - b.text.length).slice(8, 11)

export default function Learn() {
  const { library, ready } = useStore()
  const [today, setToday] = useState<number | null>(null)
  // Lines missed in this sitting go to the back of the queue.
  const [missed, setMissed] = useState<string[]>([])
  useEffect(() => setToday(dayNumber(new Date())), [])

  if (!ready || today === null) return <section className="wrap page"><h1>Learn by heart</h1><div className="skeleton" /></section>

  const all = allQuotes(library)
  const rows = Object.entries(library.learning).flatMap(([id, entry]) => {
    const quote = all.find((q) => q.id === id)
    return quote ? [{ quote, ...entry }] : []
  }).sort((a, b) => a.due - b.due || a.box - b.box)
  const due = rows.filter((r) => r.due <= today).sort((a, b) => missed.indexOf(a.quote.id) - missed.indexOf(b.quote.id))
  const known = rows.filter((r) => r.box >= INTERVALS.length - 2).length
  const unused = library.saved.filter((id) => !library.learning[id])
  const add = (ids: string[]) => ids.forEach((id) => dispatch({ type: 'learn.set', quoteId: id, box: 0, due: today }))

  function answer(quote: Quote, box: number, recalled: boolean) {
    dispatch({ type: 'learn.set', quoteId: quote.id, ...review({ box, due: today! }, recalled, today!) })
    setMissed((list) => [...list.filter((id) => id !== quote.id), ...(recalled ? [] : [quote.id])])
  }

  return (
    <section className="wrap page">
      <h1>Learn by heart</h1>
      <p className="lede">Say the line with words missing. Each time you have it, more is hidden and it comes back later: after {INTERVALS.slice(1).join(', ')} days.</p>
      {rows.length === 0 ? (
        <div className="empty">
          <h2>Nothing to learn yet.</h2>
          <p>Press Learn on any quote, or start with these short ones.</p>
          <ul className="related">{STARTERS.map((q) => <li key={q.id}><Link href={`/quotes/${q.slug}`}><span>{q.text}</span><small>{q.author}</small></Link></li>)}</ul>
          <div className="row pad">
            <button className="btn btn-solid" onClick={() => add(STARTERS.map((q) => q.id))}>Learn these three</button>
            {unused.length > 0 && <button className="btn" onClick={() => add(unused.slice(0, 10))}>Learn my saved quotes</button>}
            <Link className="btn" href="/quotes">Choose from the library</Link>
          </div>
        </div>
      ) : (
        <>
          <ul className="tally">
            <li><b>{due.length}</b><span>due today</span></li>
            <li><b>{rows.length}</b><span>being learned</span></li>
            <li><b>{known}</b><span>known well</span></li>
          </ul>
          {due.length > 0
            ? <Drill key={`${due[0].quote.id}:${due[0].box}:${missed.length}`} quote={due[0].quote} box={due[0].box} onAnswer={(ok) => answer(due[0].quote, due[0].box, ok)} />
            : <div className="drill"><div className="drill-card"><h2>Done for today.</h2><p className="muted">The next line comes back {when(rows[0].due - today).toLowerCase()}.</p></div></div>}
          <div className="history">
            <div className="band-head">
              <h2>Your lines</h2>
              {unused.length > 0 && <button className="link-button" onClick={() => add(unused.slice(0, 50))}>Add my saved quotes ({unused.length})</button>}
            </div>
            <ul className="queue">
              {rows.map((r) => (
                <li key={r.quote.id}>
                  <span>{r.quote.text}</span>
                  <span className="boxes" role="img" aria-label={`Step ${r.box} of ${INTERVALS.length - 1}`}>{INTERVALS.slice(1).map((_, i) => <i key={i} className={i < r.box ? 'on' : ''} />)}</span>
                  <small>{when(r.due - today)}</small>
                  <button className="link-button" onClick={() => dispatch({ type: 'learn.drop', quoteId: r.quote.id })}>Remove</button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  )
}

function Drill({ quote, box, onAnswer }: { quote: Quote; box: number; onAnswer: (recalled: boolean) => void }) {
  const words = maskWords(quote.text, box)
  const [shown, setShown] = useState<number[]>([])
  const [all, setAll] = useState(false)
  return (
    <div className="drill">
      <div className="drill-card">
        <blockquote>
          {words.map((w, i) => (
            <span key={i}>
              {w.hidden ? (
                <button type="button" className={`gap ${w.hint ? 'first' : ''} ${all || shown.includes(i) ? 'shown' : ''}`} aria-label={all || shown.includes(i) ? w.word : 'Hidden word, show it'} onClick={() => setShown([...shown, i])}>{w.word}</button>
              ) : w.word}{' '}
            </span>
          ))}
        </blockquote>
        <p className="attribution"><strong>{quote.author}</strong> · {quote.source}</p>
      </div>
      <div className="drill-actions">
        {all ? (
          <>
            <button className="btn btn-solid" onClick={() => onAnswer(true)}>I had it</button>
            <button className="btn" onClick={() => onAnswer(false)}>Not yet</button>
          </>
        ) : <button className="btn btn-solid" onClick={() => setAll(true)}>Show the whole line</button>}
      </div>
    </div>
  )
}
