import type { Metadata } from 'next'
import Link from 'next/link'
import ShelfLazy from '../components/ShelfLazy'
import { AUTHORS } from '../lib/quotes'

export const metadata: Metadata = { title: 'Authors' }

export default function Authors() {
  const letters = [...new Set(AUTHORS.map((a) => a.name[0]))]
  return (
    <section className="wrap page">
      <h1>Authors and sources</h1>
      <p className="lede">{AUTHORS.length} of them, on one shelf and in one list.</p>
      <ShelfLazy />
      <div className="directory">
        {letters.map((letter) => (
          <div key={letter}>
            <h2>{letter}</h2>
            <ul>
              {AUTHORS.filter((a) => a.name[0] === letter).map((a) => (
                <li key={a.slug}>
                  <Link href={`/authors/${a.slug}`}>
                    <strong>{a.name}</strong>
                    <small>{a.about}{a.life && `, ${a.life}`}</small>
                    <span>{a.quotes.length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
