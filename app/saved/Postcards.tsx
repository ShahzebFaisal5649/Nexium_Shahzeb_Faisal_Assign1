'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { api, useStore, type Postcard } from '../lib/store'
import { copyText, toast } from '../lib/toast'

export default function Postcards() {
  const { user } = useStore()
  const [cards, setCards] = useState<Postcard[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (user) api<{ postcards: Postcard[] }>('postcards').then((r) => setCards(r.postcards)).catch((e) => setError(e.message))
  }, [user])

  if (!user) return <div className="empty"><h2>Postcards need an account.</h2><p>Sign in to send a line with a message and keep track of what you sent.</p><Link className="btn btn-solid" href="/account">Sign in</Link></div>
  if (error) return <p className="form-error" role="alert">{error}</p>
  if (!cards) return <div className="skeleton" />
  if (!cards.length) return <div className="empty"><h2>No postcards sent yet.</h2><p>Set a line in the card studio and press Send as a postcard.</p><Link className="btn btn-solid" href="/studio">Open the card studio</Link></div>

  async function remove(id: string) {
    if (!confirm('Delete this postcard? Its link will stop working.')) return
    try {
      await api('postcards/delete', { id })
      setCards((list) => list!.filter((c) => c.id !== id))
      toast('Postcard deleted')
    } catch (e) {
      toast((e as Error).message)
    }
  }

  return (
    <ul className="postcards">
      {cards.map((c) => (
        <li key={c.id}>
          <blockquote>{c.text}</blockquote>
          <small>{c.author} · sent {new Date(c.sent).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
          {c.message && <p>{c.message}</p>}
          <div className="row">
            <Link className="link-button" href={`/p/${c.id}`}>Open</Link>
            <button className="link-button" onClick={() => copyText(`${location.origin}/p/${c.id}`, 'Link copied')}>Copy link</button>
            <button className="link-button" onClick={() => remove(c.id)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  )
}
