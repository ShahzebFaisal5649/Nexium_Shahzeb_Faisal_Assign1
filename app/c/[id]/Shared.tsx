'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import Booklet from '../../components/Booklet'
import Present from '../../components/Present'
import { QUOTES, type Quote } from '../../lib/quotes'
import { api, dispatch, newId, useStore } from '../../lib/store'
import { copyText, toast } from '../../lib/toast'

interface Data { name: string; about: string; owner: string; quotes: (Quote & { listed: boolean })[] }

export default function Shared({ id }: { id: string }) {
  const { ready } = useStore()
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [presenting, setPresenting] = useState(false)

  useEffect(() => {
    api<Data>(`shared?id=${encodeURIComponent(id)}`).then(setData).catch((e) => setError(e.message))
  }, [id])

  if (error) return <section className="wrap page empty"><h1>Nothing to show.</h1><p>{error}</p><Link className="btn btn-solid" href="/quotes">Go to the library</Link></section>
  if (!data) return <section className="wrap page"><div className="skeleton" /></section>

  // Only lines from the public library can be copied; a reader's own words stay theirs.
  const listed = data.quotes.filter((q) => q.listed)
  function keep() {
    const col = newId()
    dispatch({ type: 'col.put', id: col, name: data!.name, about: data!.about })
    listed.forEach((q) => dispatch({ type: 'col.add', id: col, quoteId: q.id }))
    toast('Added to your collections')
  }

  return (
    <section className="wrap page">
      <p className="crumbs">Collection shared by {data.owner}</p>
      <h1>{data.name}</h1>
      <p className="lede">{data.about}</p>
      <div className="row">
        <button className="btn btn-solid" onClick={keep} disabled={!ready || !listed.length}>Keep a copy</button>
        <button className="btn" onClick={() => setPresenting(true)} disabled={!data.quotes.length}>Present</button>
        <button className="btn" onClick={() => window.print()} disabled={!data.quotes.length}>Print booklet</button>
        <button className="btn" onClick={() => copyText(location.href, 'Link copied')}>Copy link</button>
      </div>
      <ol className="entries">
        {data.quotes.map((q) => {
          const full = QUOTES.find((x) => x.id === q.id)
          return (
            <li key={q.id}>
              <p className="entry-topic">{full ? 'From the library' : `Added by ${data.owner}`}</p>
              <div>
                <blockquote>{full ? <Link href={`/quotes/${full.slug}`}>{q.text}</Link> : q.text}</blockquote>
                <p className="attribution"><strong>{q.author}</strong> · {q.source}</p>
              </div>
            </li>
          )
        })}
      </ol>
      <Booklet name={data.name} about={data.about} quotes={data.quotes} />
      {presenting && <Present name={data.name} quotes={data.quotes} onClose={() => setPresenting(false)} />}
      {!data.quotes.length && <p className="muted pad">This collection is empty at the moment.</p>}
    </section>
  )
}
