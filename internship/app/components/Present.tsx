'use client'
import { useEffect, useRef, useState } from 'react'
import type { Quote } from '../lib/quotes'

/** A collection shown one line at a time, large enough to read from across a room. */
export default function Present({ name, quotes, onClose }: { name: string; quotes: Quote[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [at, setAt] = useState(0)
  const index = Math.min(at, quotes.length - 1)
  const quote = quotes[index]
  const step = (by: number) => setAt(Math.max(0, Math.min(quotes.length - 1, index + by)))

  useEffect(() => { ref.current!.showModal() }, [])

  function key(e: React.KeyboardEvent) {
    if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); step(1) }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1) }
  }

  return (
    <dialog ref={ref} className="present" aria-label={`Presenting ${name}`} onClose={onClose} onKeyDown={key}>
      <header>
        <strong>{name}</strong>
        <div className="row">
          <button className="btn btn-chalk" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : ref.current!.requestFullscreen())?.catch(() => {})}>Full screen</button>
          <button className="btn btn-chalk" onClick={onClose}>Close</button>
        </div>
      </header>
      <figure key={quote.id} aria-live="polite">
        <blockquote>{quote.text}</blockquote>
        <figcaption><strong>{quote.author}</strong>{quote.source}</figcaption>
      </figure>
      <footer>
        <button className="btn btn-chalk" autoFocus onClick={() => step(-1)} disabled={index === 0}>Previous</button>
        <span>{index + 1} of {quotes.length}</span>
        <button className="btn btn-chalk" onClick={() => step(1)} disabled={index === quotes.length - 1}>Next</button>
      </footer>
    </dialog>
  )
}
