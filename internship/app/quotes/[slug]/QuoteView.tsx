'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { QUOTES, authorOf, bySlug, cap, isTranslated, type ListedQuote } from '../../lib/quotes'
import { LIMITS } from '../../lib/library.mjs'
import { eraOf } from '../../lib/search.mjs'
import { dispatch, markRead, useStore } from '../../lib/store'
import { toast } from '../../lib/toast'
import QuoteActions from '../../components/QuoteActions'

export default function QuoteView({ slug }: { slug: string }) {
  const quote = bySlug(slug)!
  const { library, ready } = useStore()
  const author = authorOf(quote.author)!
  const at = QUOTES.indexOf(quote)
  const neighbour = (by: number) => QUOTES[(at + by + QUOTES.length) % QUOTES.length]
  const related = [
    ...author.quotes.filter((q) => q.id !== quote.id),
    ...QUOTES.filter((q) => q.topic === quote.topic && q.author !== quote.author),
  ].slice(0, 4)

  useEffect(() => { if (ready) markRead(slug) }, [slug, ready])

  return (
    <article className="wrap page">
      <p className="crumbs"><Link href="/quotes">Library</Link> / <Link href={`/quotes?topic=${quote.topic}`}>{cap(quote.topic)}</Link></p>
      <div className="feature">
        <blockquote className={quote.text.length > 140 ? 'long' : ''}>{quote.text}</blockquote>
        <p className="feature-by"><Link href={`/authors/${author.slug}`}>{quote.author}</Link><span>{quote.source}</span></p>
        <QuoteActions quote={quote} />
      </div>

      <div className="split">
        <dl className="facts">
          <div><dt>Subject</dt><dd>{cap(quote.topic)}</dd></div>
          <div><dt>Form</dt><dd>{cap(quote.kind)}</dd></div>
          <div><dt>Period</dt><dd>{eraOf(quote.year)}</dd></div>
          <div><dt>Wording</dt><dd>{isTranslated(quote) ? 'A translation; other editions word it differently' : 'English; punctuation can differ between editions'}</dd></div>
          <div><dt>Something wrong?</dt><dd><Link href={`/contact?quote=${quote.slug}`}>Report this attribution</Link></dd></div>
        </dl>
        <div>
          {library.saved.includes(quote.id) && <Note key={`${quote.id}:${ready}`} quote={quote} initial={library.notes[quote.id] ?? ''} />}
          <h2>Read next</h2>
          <ul className="related">
            {related.map((q) => <li key={q.id}><Link href={`/quotes/${q.slug}`}><span>{q.text}</span><small>{q.author}</small></Link></li>)}
          </ul>
        </div>
      </div>

      <nav className="turner" aria-label="Previous and next quote">
        <Link className="btn" href={`/quotes/${neighbour(-1).slug}`}>Previous quote</Link>
        <Link className="btn" href={`/quotes/${neighbour(1).slug}`}>Next quote</Link>
      </nav>
    </article>
  )
}

function Note({ quote, initial }: { quote: ListedQuote; initial: string }) {
  const [note, setNote] = useState(initial)
  return (
    <form className="note-form" onSubmit={(e) => { e.preventDefault(); dispatch({ type: 'note', quoteId: quote.id, note }); toast(note.trim() ? 'Note saved' : 'Note removed') }}>
      <label>Your private note<textarea rows={3} maxLength={LIMITS.note} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why this one, or where you used it" /></label>
      <button className="btn">Save note</button>
    </form>
  )
}
