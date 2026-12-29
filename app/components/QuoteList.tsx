'use client'
import Link from 'next/link'
import { authorOf, cap, type Quote } from '../lib/quotes'
import QuoteActions from './QuoteActions'

export default function QuoteList({ quotes, extra }: { quotes: Quote[]; extra?: (q: Quote, index: number) => React.ReactNode }) {
  return (
    <ol className="entries">
      {quotes.map((q, i) => {
        const author = authorOf(q.author)
        return (
          <li key={q.id} style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}>
            <p className="entry-topic">{q.topic ? cap(q.topic) : 'Your quote'}</p>
            <div>
              <blockquote>{q.slug ? <Link href={`/quotes/${q.slug}`}>{q.text}</Link> : q.text}</blockquote>
              <p className="attribution">
                <strong>{q.slug && author ? <Link href={`/authors/${author.slug}`}>{q.author}</Link> : q.author}</strong> · {q.source}
              </p>
              <QuoteActions quote={q} />
              {extra?.(q, i)}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
