'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_CARD, PAPERS, type CardOptions } from '../../lib/card'
import { api, type Postcard as Card } from '../../lib/store'

const CardStage = dynamic(() => import('../../components/CardStage'), { ssr: false, loading: () => <div className="card-stage" aria-hidden /> })

export default function Postcard({ id }: { id: string }) {
  const [card, setCard] = useState<Card | null>(null)
  const [error, setError] = useState('')
  const [flips, setFlips] = useState(0)

  useEffect(() => {
    api<{ postcard: Card }>(`postcard?id=${encodeURIComponent(id)}`).then((r) => setCard(r.postcard)).catch((e) => setError(e.message))
  }, [id])
  const shown = useMemo(() => card && {
    quote: { id: card.id, text: card.text, author: card.author, source: card.source },
    options: { ...DEFAULT_CARD, format: 'portrait', paper: (card.paper in PAPERS ? card.paper : 'chalk') as CardOptions['paper'], border: true } as CardOptions,
    note: { message: card.message, sender: card.sender },
  }, [card])

  if (error) return <section className="wrap page empty"><h1>Nothing to show.</h1><p>{error}</p><Link className="btn btn-solid" href="/quotes">Go to the library</Link></section>
  if (!card || !shown) return <section className="wrap page"><div className="skeleton" /></section>

  return (
    <section className="wrap page">
      <h1>A postcard from {card.sender}</h1>
      <p className="lede">Sent {new Date(card.sent).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. Turn it over to read the back.</p>
      <div className="postcard-stage">
        <CardStage {...shown} flips={flips} />
        <div className="drill-actions">
          <button className="btn btn-solid" onClick={() => setFlips(flips + 1)}>Turn it over</button>
          <Link className="btn" href="/studio">Send one back</Link>
        </div>
      </div>
      <div className="letter">
        <p>“{card.text}”</p>
        <p className="muted">{card.author}, {card.source}</p>
        {card.message && <p>{card.message}</p>}
        <p>{card.sender}</p>
      </div>
    </section>
  )
}
