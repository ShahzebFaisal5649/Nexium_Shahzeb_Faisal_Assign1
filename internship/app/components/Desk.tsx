'use client'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useState } from 'react'
import { QUOTES, TOPICS, search, type Quote } from '../lib/quotes'
import { quoteOfTheDay } from '../lib/search.mjs'
import { useLibrary } from '../lib/store'
import QuoteActions from './QuoteActions'

const Book = dynamic(() => import('./Book'), { ssr: false, loading: () => <div className="book-stage" aria-hidden /> })

export default function Desk() {
  const { library } = useLibrary()
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState('')
  const [index, setIndex] = useState(0)
  const [today, setToday] = useState<Quote | null>(null)

  // Picked in the browser so the date is the reader's, not the server's.
  useEffect(() => setToday(quoteOfTheDay(QUOTES)), [])

  const first = today ?? QUOTES[0]
  // Without a search the list starts at today's quote and runs through the whole library.
  const start = QUOTES.indexOf(first)
  const list = term ? search(term, [...library.own, ...QUOTES]) : [...QUOTES.slice(start), ...QUOTES.slice(0, start)]
  const total = list.length
  const position = total ? index % total : 0
  const quote: Quote | undefined = list[position]

  const step = useCallback((by: number) => setIndex((i) => (i + by + Math.max(1, total)) % Math.max(1, total)), [total])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step])

  function pick(value: string) {
    setQuery(value)
    setTerm(value.trim())
    setIndex(0)
  }

  return (
    <section className="desk">
      <div className="desk-head">
        <h1>Quotes you can check.</h1>
        <p>{QUOTES.length} lines from {new Set(QUOTES.map((q) => q.author)).size} sources, each with the book, play or speech it comes from.</p>
      </div>

      <form className="finder" role="search" onSubmit={(e) => { e.preventDefault(); pick(query) }}>
        <label htmlFor="topic">Topic, word or author</label>
        <div className="finder-row">
          <input id="topic" value={query} maxLength={60} placeholder="courage, Seneca, dreams" onChange={(e) => setQuery(e.target.value)} />
          <button className="btn btn-solid">Find</button>
        </div>
        <ul className="topics" aria-label="Topics">
          {TOPICS.map((t) => (
            <li key={t}><button type="button" aria-pressed={term.toLowerCase() === t} onClick={() => pick(t)}>{t}</button></li>
          ))}
          {term && <li><button type="button" onClick={() => pick('')}>Clear</button></li>}
        </ul>
      </form>

      <div className="reading">
        {quote ? (
          <>
            <Book quote={quote} onTurn={() => step(1)} />
            <figure className="current" aria-live="polite">
              <p className="current-label">
                {term ? `${position + 1} of ${total} for “${term}”` : position === 0 ? 'Quote of the day' : quote.topic}
              </p>
              <blockquote>{quote.text}</blockquote>
              <figcaption><strong>{quote.author}</strong><span>{quote.source}</span></figcaption>
              <div className="pager">
                <button className="btn" onClick={() => step(-1)} disabled={total < 2}>Previous</button>
                <button className="btn btn-solid" onClick={() => step(1)} disabled={total < 2}>Turn the page</button>
              </div>
              <QuoteActions quote={quote} />
            </figure>
          </>
        ) : (
          <div className="empty">
            <h2>Nothing on “{term}” yet.</h2>
            <p>Try one of the topics above, or an author such as Thoreau or Laozi.</p>
            <button className="btn btn-solid" onClick={() => pick('')}>Back to today&apos;s quote</button>
          </div>
        )}
      </div>
    </section>
  )
}
