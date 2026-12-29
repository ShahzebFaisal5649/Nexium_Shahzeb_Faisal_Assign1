'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { QUOTES, TOPICS, cap, search, type Quote } from '../lib/quotes'
import { quoteOfTheDay } from '../lib/search.mjs'
import { allQuotes, useStore } from '../lib/store'
import QuoteActions from './QuoteActions'

const Book = dynamic(() => import('./Book'), { ssr: false, loading: () => <div className="book-stage" aria-hidden /> })

export default function Desk() {
  const { library } = useStore()
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState('')
  const [index, setIndex] = useState(0)
  const [today, setToday] = useState<Quote | null>(null)

  // Picked in the browser so the date is the reader's, not the server's.
  useEffect(() => setToday(quoteOfTheDay(QUOTES)), [])

  const first = today ?? QUOTES[0]
  const start = QUOTES.findIndex((q) => q.id === first.id)
  // Without a search the book starts at today's quote and runs through the whole library.
  const list: Quote[] = term ? search(term, allQuotes(library)) : [...QUOTES.slice(start), ...QUOTES.slice(0, start)]
  const total = list.length
  const position = total ? index % total : 0
  const quote: Quote | undefined = list[position]

  const step = useCallback((by: number) => setIndex((i) => (i + by + Math.max(1, total)) % Math.max(1, total)), [total])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, dialog') || e.metaKey || e.ctrlKey || e.altKey) return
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
    <section className="hero">
      <div className="wrap">
        <div className="hero-copy">
          <h1>Quotes you can check.</h1>
          <p>{QUOTES.length} lines, each with the book, play, poem or speech it comes from. Keep the ones that stay with you.</p>
          <form className="finder" role="search" onSubmit={(e) => { e.preventDefault(); pick(query) }}>
            <div className="row">
              <input aria-label="Topic, word or author" value={query} maxLength={60} placeholder="Try courage, Seneca or dreams" onChange={(e) => setQuery(e.target.value)} />
              <button className="btn btn-solid">Find</button>
            </div>
            <ul className="topics" aria-label="Topics">
              {TOPICS.map((t) => (
                <li key={t}><button type="button" aria-pressed={term.toLowerCase() === t} onClick={() => pick(t)}>{cap(t)}</button></li>
              ))}
              {term && <li><button type="button" className="clear" onClick={() => pick('')}>Clear</button></li>}
            </ul>
          </form>
        </div>

        {quote ? (
          <>
            <Book quote={quote} onTurn={(by) => step(by)} />
            <figure className="current" aria-live="polite">
              <div key={quote.id} className="current-text">
                <p className="current-label">
                  {term ? `${position + 1} of ${total} for “${term}”` : position === 0 ? 'Quote of the day' : cap(quote.topic ?? '')}
                </p>
                <blockquote>{quote.slug ? <Link href={`/quotes/${quote.slug}`}>{quote.text}</Link> : quote.text}</blockquote>
                <figcaption><strong>{quote.author}</strong><span>{quote.source}</span></figcaption>
              </div>
              <div className="controls">
                <div className="pager">
                  <button className="btn" onClick={() => step(-1)} disabled={total < 2}>Previous</button>
                  <button className="btn btn-solid" onClick={() => step(1)} disabled={total < 2}>Turn the page</button>
                </div>
                <QuoteActions quote={quote} />
              </div>
            </figure>
          </>
        ) : (
          <div className="hero-empty">
            <h2>Nothing on “{term}” yet.</h2>
            <p>Try one of the topics above, or an author such as Thoreau or Laozi.</p>
            <button className="btn btn-solid" onClick={() => pick('')}>Back to today&apos;s quote</button>
          </div>
        )}
      </div>
    </section>
  )
}
