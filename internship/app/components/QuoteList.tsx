'use client'
import type { Quote } from '../lib/quotes'
import QuoteActions from './QuoteActions'

export default function QuoteList({ quotes, onRemove }: { quotes: Quote[]; onRemove?: (id: string) => void }) {
  return (
    <ol className="entries">
      {quotes.map((q) => (
        <li key={q.id}>
          <p className="entry-topic">{q.topic}</p>
          <div>
            <blockquote>{q.text}</blockquote>
            <p className="attribution"><strong>{q.author}</strong> · {q.source}</p>
            <QuoteActions quote={q} />
            {onRemove && q.topic === 'yours' && (
              <button className="link-button" onClick={() => onRemove(q.id)}>Delete this quote</button>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
