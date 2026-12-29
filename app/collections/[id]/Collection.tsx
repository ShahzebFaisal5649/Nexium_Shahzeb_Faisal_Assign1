'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import Booklet from '../../components/Booklet'
import Dialog from '../../components/Dialog'
import Present from '../../components/Present'
import QuoteList from '../../components/QuoteList'
import { LIMITS } from '../../lib/library.mjs'
import { search } from '../../lib/quotes'
import { allQuotes, api, dispatch, setShare, settled, useStore } from '../../lib/store'
import { copyText, download, toast } from '../../lib/toast'

export default function Collection({ id }: { id: string }) {
  const router = useRouter()
  const { library, user, ready, accounts } = useStore()
  const [edit, setEdit] = useState<{ name: string; about: string } | null>(null)
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState('')
  const [presenting, setPresenting] = useState(false)
  const col = library.collections.find((c) => c.id === id)

  if (!ready) return <section className="wrap page"><div className="skeleton" /></section>
  if (!col) {
    return (
      <section className="wrap page empty">
        <h1>Collection not found.</h1>
        <p>It may have been deleted, or it belongs to another account or device.</p>
        <Link className="btn btn-solid" href="/saved?tab=collections">Your collections</Link>
      </section>
    )
  }
  const all = allQuotes(library)
  const quotes = col.items.flatMap((qid) => all.find((q) => q.id === qid) ?? [])
  const link = col.shareId ? `${location.origin}/c/${col.shareId}` : ''

  async function share(shared: boolean) {
    try {
      await settled()
      const { shareId } = await api<{ shareId: string | null }>('share', { id, shared })
      setShare(id, shareId)
      toast(shared ? 'Link created' : 'Link turned off')
    } catch (e) {
      toast((e as Error).message)
    }
  }

  return (
    <section className="wrap page">
      <p className="crumbs"><Link href="/saved?tab=collections">Collections</Link></p>
      <h1>{col.name}</h1>
      <p className="lede">{col.about || `${quotes.length} ${quotes.length === 1 ? 'quote' : 'quotes'}`}</p>
      <div className="shell">
        <aside className="side">
          <button className="btn btn-solid" onClick={() => setAdding(true)}>Add quotes</button>
          <button className="btn" disabled={!quotes.length} onClick={() => setPresenting(true)}>Present</button>
          <button className="btn" disabled={!quotes.length} onClick={() => window.print()}>Print booklet</button>
          <button className="btn" onClick={() => setEdit({ name: col.name, about: col.about })}>Rename</button>
          <button className="btn" disabled={!quotes.length} onClick={() => download(`${col.name.replace(/[^\w]+/g, '-')}.txt`, quotes.map((q) => `"${q.text}"\n${q.author}, ${q.source}`).join('\n\n'))}>Download as text</button>
          <button className="btn danger" onClick={() => {
            if (!confirm(`Delete “${col.name}”? The quotes stay in your library.`)) return
            dispatch({ type: 'col.remove', id })
            router.push('/saved?tab=collections')
          }}>Delete collection</button>
          <div className="share-box">
            <h2>Share</h2>
            {!user ? (
              <p className="muted small">{accounts === 'unavailable' ? 'Sharing needs an account, and accounts are unavailable right now.' : <><Link href="/account">Sign in</Link> to share a read-only link to this collection.</>}</p>
            ) : col.shareId ? (
              <>
                <p className="muted small">Anyone with the link can read this collection and your name. Your notes stay private.</p>
                <input readOnly value={link} aria-label="Share link" onFocus={(e) => e.target.select()} />
                <button className="btn" onClick={() => copyText(link, 'Link copied')}>Copy link</button>
                <Link className="link-button" href={`/c/${col.shareId}`}>View shared page</Link>
                <button className="link-button" onClick={() => share(false)}>Turn off link</button>
              </>
            ) : (
              <>
                <p className="muted small">Create a read-only page anyone with the link can open.</p>
                <button className="btn" onClick={() => share(true)}>Create link</button>
              </>
            )}
          </div>
        </aside>
        <div>
          {quotes.length ? (
            <QuoteList quotes={quotes} extra={(q, i) => (
              <div className="row entry-note">
                <button className="link-button" disabled={i === 0} onClick={() => dispatch({ type: 'col.move', id, quoteId: q.id, by: -1 })}>Move up</button>
                <button className="link-button" disabled={i === quotes.length - 1} onClick={() => dispatch({ type: 'col.move', id, quoteId: q.id, by: 1 })}>Move down</button>
                <button className="link-button" onClick={() => dispatch({ type: 'col.take', id, quoteId: q.id })}>Remove</button>
              </div>
            )} />
          ) : <div className="empty"><h2>This collection is empty.</h2><p>Use Add quotes, or press Collect on any quote.</p></div>}
        </div>
      </div>

      <Booklet name={col.name} about={col.about} quotes={quotes} />
      {presenting && quotes.length > 0 && <Present name={col.name} quotes={quotes} onClose={() => setPresenting(false)} />}

      <Dialog open={edit !== null} onClose={() => setEdit(null)} label="Rename collection">
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!edit!.name.trim()) return; dispatch({ type: 'col.put', id, ...edit! }); setEdit(null) }}>
          <h2>Rename collection</h2>
          <label>Name<input autoFocus required maxLength={LIMITS.name} value={edit?.name ?? ''} onChange={(e) => setEdit({ ...edit!, name: e.target.value })} /></label>
          <label>Description<input maxLength={LIMITS.about} value={edit?.about ?? ''} onChange={(e) => setEdit({ ...edit!, about: e.target.value })} /></label>
          <div className="row"><button className="btn btn-solid">Save</button><button type="button" className="btn" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      </Dialog>
      <Dialog open={adding} onClose={() => setAdding(false)} label="Add quotes">
        <h2>Add quotes</h2>
        <input type="search" autoFocus aria-label="Search quotes to add" placeholder="Search by word, author or subject" value={query} onChange={(e) => setQuery(e.target.value)} />
        <ul className="checklist tall">
          {search(query, all).map((q) => (
            <li key={q.id}>
              <label>
                <input type="checkbox" checked={col.items.includes(q.id)} onChange={(e) => dispatch({ type: e.target.checked ? 'col.add' : 'col.take', id, quoteId: q.id })} />
                <span>{q.text}<em>{q.author}</em></span>
              </label>
            </li>
          ))}
        </ul>
        <button className="btn" onClick={() => setAdding(false)}>Done</button>
      </Dialog>
    </section>
  )
}
