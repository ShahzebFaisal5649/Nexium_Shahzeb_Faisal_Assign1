'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import QuoteList from '../components/QuoteList'
import Dialog from '../components/Dialog'
import { LIMITS } from '../lib/library.mjs'
import Postcards from './Postcards'
import type { Quote } from '../lib/quotes'
import { allQuotes, dispatch, merge, newId, useStore } from '../lib/store'
import { download, toast } from '../lib/toast'

const TABS = [['saved', 'Saved'], ['collections', 'Collections'], ['mine', 'My quotes'], ['postcards', 'Postcards']] as const

export default function Saved() {
  const wanted = useSearchParams().get('tab')
  const tab = TABS.find(([k]) => k === wanted)?.[0] ?? 'saved'
  const { library, user, ready } = useStore()
  const all = allQuotes(library)
  const saved = library.saved.flatMap((id) => all.find((q) => q.id === id) ?? [])
  const counts = { saved: saved.length, collections: library.collections.length, mine: library.own.length, postcards: null }

  const show = (key: string) => window.history.replaceState(null, '', key === 'saved' ? '/saved' : `/saved?tab=${key}`)

  async function importFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > 1_000_000) throw new Error('That file is too large to be a QuoteGen backup.')
      const data = JSON.parse(await file.text())
      if (!data || !Array.isArray(data.saved)) throw new Error('That is not a QuoteGen backup.')
      await merge(data)
      toast('Backup added to your library')
    } catch (err) {
      toast(err instanceof SyntaxError ? 'That file could not be read.' : (err as Error).message)
    }
  }

  const asText = () => download('my-quotes.txt', [...saved, ...library.own.filter((q) => !library.saved.includes(q.id))]
    .map((q) => `"${q.text}"\n${q.author}, ${q.source}${library.notes[q.id] ? `\nNote: ${library.notes[q.id]}` : ''}`).join('\n\n'))

  return (
    <section className="wrap page">
      <h1>My library</h1>
      <p className="lede">
        {!ready ? 'Loading your library.' : user ? `Saved to your account (${user.email}).` : <>Saved on this device. <Link href="/account">Sign in</Link> to keep it on every device.</>}
      </p>
      <div className="shell">
        <aside className="side">
          <div className="tabs" role="tablist" aria-label="My library">
            {TABS.map(([key, label]) => (
              <button key={key} role="tab" aria-selected={tab === key} onClick={() => show(key)}>{label}<span>{counts[key]}</span></button>
            ))}
          </div>
          <div className="side-tools">
            <button className="link-button" onClick={asText} disabled={!saved.length && !library.own.length}>Download as text</button>
            <button className="link-button" onClick={() => download('quotegen-backup.json', JSON.stringify(library, null, 2), 'application/json')}>Download backup</button>
            <label className="link-button file">Restore a backup<input type="file" accept="application/json,.json" onChange={importFile} /></label>
          </div>
        </aside>
        <div role="tabpanel" key={tab} className="panel">
          {!ready ? <div className="skeleton" />
            : tab === 'saved' ? <SavedTab quotes={saved} notes={library.notes} />
            : tab === 'collections' ? <CollectionsTab />
            : tab === 'mine' ? <MineTab />
            : <Postcards />}
        </div>
      </div>
    </section>
  )
}

function SavedTab({ quotes, notes }: { quotes: Quote[]; notes: Record<string, string> }) {
  const [query, setQuery] = useState('')
  const [noting, setNoting] = useState<{ id: string; note: string } | null>(null)
  if (!quotes.length) {
    return (
      <div className="empty">
        <h2>Nothing saved yet.</h2>
        <p>Press Save on any quote and it will be kept here, newest first.</p>
        <Link className="btn btn-solid" href="/quotes">Browse the library</Link>
      </div>
    )
  }
  const found = quotes.filter((q) => `${q.text} ${q.author} ${notes[q.id] ?? ''}`.toLowerCase().includes(query.toLowerCase()))
  return (
    <>
      <input type="search" aria-label="Search your saved quotes" placeholder="Search your saved quotes and notes" value={query} onChange={(e) => setQuery(e.target.value)} />
      {!found.length && <p className="muted pad">Nothing you saved matches that.</p>}
      <QuoteList quotes={found} extra={(q) => (
        <div className="entry-note">
          {notes[q.id] && <p>{notes[q.id]}</p>}
          <button className="link-button" onClick={() => setNoting({ id: q.id, note: notes[q.id] ?? '' })}>{notes[q.id] ? 'Edit note' : 'Add a note'}</button>
        </div>
      )} />
      <Dialog open={noting !== null} onClose={() => setNoting(null)} label="Private note">
        <form className="stack" onSubmit={(e) => { e.preventDefault(); dispatch({ type: 'note', quoteId: noting!.id, note: noting!.note }); setNoting(null) }}>
          <h2>Private note</h2>
          <textarea aria-label="Note" autoFocus rows={4} maxLength={LIMITS.note} value={noting?.note ?? ''} onChange={(e) => setNoting({ id: noting!.id, note: e.target.value })} />
          <div className="row"><button className="btn btn-solid">Save note</button><button type="button" className="btn" onClick={() => setNoting(null)}>Cancel</button></div>
        </form>
      </Dialog>
    </>
  )
}

function CollectionsTab() {
  const { library } = useStore()
  const [name, setName] = useState('')
  const [about, setAbout] = useState('')
  const all = allQuotes(library)

  function create(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    if (library.collections.length >= LIMITS.collections) return toast('You have reached the limit of 50 collections.')
    dispatch({ type: 'col.put', id: newId(), name, about })
    setName('')
    setAbout('')
  }

  return (
    <>
      <form className="inline-form" onSubmit={create}>
        <label>Name<input required maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} placeholder="For the wedding toast" /></label>
        <label>Description (optional)<input maxLength={LIMITS.about} value={about} onChange={(e) => setAbout(e.target.value)} /></label>
        <button className="btn btn-solid">New collection</button>
      </form>
      {library.collections.length ? (
        <ul className="folders">
          {library.collections.map((c) => (
            <li key={c.id}>
              <Link href={`/collections/${c.id}`}>
                <h2>{c.name}</h2>
                <p>{c.about || all.find((q) => q.id === c.items[0])?.text || 'Empty so far.'}</p>
                <small>{c.items.length} {c.items.length === 1 ? 'quote' : 'quotes'}{c.shareId ? ', shared by link' : ''}</small>
              </Link>
            </li>
          ))}
        </ul>
      ) : <div className="empty"><h2>No collections yet.</h2><p>Name one above, then press Collect on any quote to add it.</p></div>}
    </>
  )
}

function MineTab() {
  const { library } = useStore()
  const blank = { id: '', text: '', author: '', source: '' }
  const [form, setForm] = useState(blank)
  const set = (key: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value })

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.text.trim()) return toast('Write the quote first.')
    if (!form.id && library.own.length >= LIMITS.own) return toast('You have reached the limit of 300 quotes.')
    const id = form.id || `own:${newId()}`
    dispatch({ type: 'own.put', id, text: form.text, author: form.author, source: form.source })
    if (!form.id) dispatch({ type: 'save', quoteId: id })
    toast(form.id ? 'Quote updated' : 'Added and saved')
    setForm(blank)
  }

  return (
    <>
      <form className="stack own-form" onSubmit={submit}>
        <h2>{form.id ? 'Edit your quote' : 'Add a line of your own'}</h2>
        <label>Quote<textarea required maxLength={LIMITS.text} rows={3} value={form.text} onChange={set('text')} /></label>
        <div className="pair">
          <label>Who said it<input maxLength={LIMITS.author} value={form.author} onChange={set('author')} placeholder="Unknown" /></label>
          <label>Where it is from<input maxLength={LIMITS.source} value={form.source} onChange={set('source')} placeholder="A book, a talk, my grandmother" /></label>
        </div>
        <div className="row">
          <button className="btn btn-solid">{form.id ? 'Save changes' : 'Add to my quotes'}</button>
          {form.id && <button type="button" className="btn" onClick={() => setForm(blank)}>Cancel</button>}
        </div>
      </form>
      {library.own.length ? (
        <QuoteList quotes={library.own} extra={(q) => (
          <div className="row entry-note">
            <button className="link-button" onClick={() => { setForm({ id: q.id, text: q.text, author: q.author, source: q.source }); document.querySelector('.own-form')?.scrollIntoView({ behavior: 'smooth' }) }}>Edit</button>
            <button className="link-button" onClick={() => confirm('Delete this quote? It also leaves your collections.') && dispatch({ type: 'own.remove', id: q.id })}>Delete</button>
          </div>
        )} />
      ) : <p className="muted">Lines you add appear here. They are never mixed into the public library.</p>}
    </>
  )
}
