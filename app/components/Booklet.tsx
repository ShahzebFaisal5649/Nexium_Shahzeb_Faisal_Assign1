import type { Quote } from '../lib/quotes'

/** Shown only on paper: the collection set as a plain booklet. */
export default function Booklet({ name, about, quotes }: { name: string; about: string; quotes: Quote[] }) {
  return (
    <div className="booklet">
      <h1>{name}</h1>
      {about && <p>{about}</p>}
      <ol>
        {quotes.map((q) => (
          <li key={q.id}>
            <blockquote>{q.text}</blockquote>
            <p>{q.author} · {q.source}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
