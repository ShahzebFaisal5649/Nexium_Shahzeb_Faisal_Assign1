'use client'
import Link from 'next/link'
import { useState } from 'react'
import { LIMITS } from '../lib/library.mjs'
import type { Quote } from '../lib/quotes'
import { api, settled, useStore, type Postcard } from '../lib/store'
import { copyText } from '../lib/toast'
import Dialog from './Dialog'

/** Sends the chosen line, with a few words of your own, as a link that opens a postcard. */
export default function SendPostcard({ quote, paper }: { quote: Quote; paper: string }) {
  const { user, accounts } = useStore()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [sender, setSender] = useState('')
  const [sent, setSent] = useState<Postcard | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const link = sent ? `${location.origin}/p/${sent.id}` : ''

  async function send(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      // A quote written a moment ago must reach the account first.
      await settled()
      const { postcard } = await api<{ postcard: Postcard }>('postcards', { quoteId: quote.id, message, sender, paper })
      setSent(postcard)
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }

  return (
    <>
      <button type="button" className="btn" aria-haspopup="dialog" onClick={() => { setSent(null); setError(''); setSender(user?.name ?? ''); setOpen(true) }}>Send as a postcard</button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Send as a postcard">
        <h2>Send as a postcard</h2>
        {!user ? (
          <>
            <p className="muted">{accounts === 'unavailable' ? 'Postcards need an account, and accounts are unavailable right now.' : 'Postcards are kept with your account, so you can take them back later.'}</p>
            <div className="row">
              {accounts !== 'unavailable' && <Link className="btn btn-solid" href="/account">Sign in</Link>}
              <button type="button" className="btn" onClick={() => setOpen(false)}>Close</button>
            </div>
          </>
        ) : sent ? (
          <>
            <p className="muted">Anyone with this link can open the postcard. You can delete it from My library.</p>
            <input readOnly value={link} aria-label="Postcard link" onFocus={(e) => e.target.select()} />
            <div className="row">
              <button type="button" className="btn btn-solid" onClick={() => copyText(link, 'Link copied')}>Copy link</button>
              <Link className="btn" href={`/p/${sent.id}`}>Open it</Link>
              <button type="button" className="btn" onClick={() => setOpen(false)}>Done</button>
            </div>
          </>
        ) : (
          <form className="stack" onSubmit={send}>
            <label>Message on the back<textarea autoFocus rows={5} maxLength={LIMITS.message} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
            <label>Signed<input maxLength={LIMITS.sender} value={sender} onChange={(e) => setSender(e.target.value)} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="row">
              <button className="btn btn-solid" disabled={busy}>{busy ? 'One moment' : 'Make the link'}</button>
              <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  )
}
