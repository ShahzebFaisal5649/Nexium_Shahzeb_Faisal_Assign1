'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import QuoteActions from '../components/QuoteActions'
import { QUOTES, bySlug } from '../lib/quotes'
import { quoteOfTheDay } from '../lib/search.mjs'
import { clearRecent, useStore } from '../lib/store'

const long = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })

export default function Today() {
  const { recent } = useStore()
  const [now, setNow] = useState<Date | null>(null)
  const [day, setDay] = useState<Date | null>(null)
  const [shown, setShown] = useState<Date | null>(null)

  useEffect(() => {
    const d = new Date()
    d.setHours(12, 0, 0, 0)
    setNow(d)
    setDay(d)
    setShown(new Date(d.getFullYear(), d.getMonth(), 1, 12))
  }, [])

  if (!now || !day || !shown) return <section className="wrap page"><h1>Quote of the day</h1><div className="skeleton" /></section>

  const quote = quoteOfTheDay(QUOTES, day)
  const offset = (shown.getDay() + 6) % 7
  const days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate()
  const turnMonth = (by: number) => setShown(new Date(shown.getFullYear(), shown.getMonth() + by, 1, 12))
  const read = recent.flatMap((s) => bySlug(s) ?? [])

  return (
    <section className="wrap page">
      <h1>{day.getTime() === now.getTime() ? 'Quote of the day' : 'From the calendar'}</h1>
      <p className="lede">{long.format(day)}. Everyone sees the same line on the same date.</p>
      <div className="split split-even">
        <div className="leaf" key={quote.id}>
          <p className="leaf-date"><b>{day.getDate()}</b><span>{month.format(day)}</span></p>
          <blockquote><Link href={`/quotes/${quote.slug}`}>{quote.text}</Link></blockquote>
          <p className="feature-by">{quote.author}<span>{quote.source}</span></p>
          <QuoteActions quote={quote} />
        </div>
        <div className="calendar">
          <div className="calendar-head">
            <button className="btn" onClick={() => turnMonth(-1)}>Earlier</button>
            <h2 aria-live="polite">{month.format(shown)}</h2>
            <button className="btn" onClick={() => turnMonth(1)} disabled={shown.getFullYear() === now.getFullYear() && shown.getMonth() === now.getMonth()}>Later</button>
          </div>
          <div className="calendar-grid">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
            {Array.from({ length: offset }, (_, i) => <span key={`x${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const date = new Date(shown.getFullYear(), shown.getMonth(), i + 1, 12)
              return <button key={i} disabled={date > now} aria-pressed={date.getTime() === day.getTime()} aria-label={long.format(date)} onClick={() => setDay(date)}>{i + 1}</button>
            })}
          </div>
          <p className="muted small">Days still to come stay closed.</p>
        </div>
      </div>

      <div className="history">
        <div className="band-head">
          <h2>Recently opened on this device</h2>
          {read.length > 0 && <button className="link-button" onClick={clearRecent}>Clear history</button>}
        </div>
        {read.length
          ? <ul className="related">{read.slice(0, 8).map((q) => <li key={q.id}><Link href={`/quotes/${q.slug}`}><span>{q.text}</span><small>{q.author}</small></Link></li>)}</ul>
          : <p className="muted">Quotes you open will be listed here.</p>}
      </div>
    </section>
  )
}
