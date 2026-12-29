'use client'
import { useState } from 'react'
import { LIMITS } from '../lib/library.mjs'
import { dispatch, newId, useStore } from '../lib/store'
import { toast } from '../lib/toast'
import Dialog from './Dialog'

export default function CollectButton({ quoteId }: { quoteId: string }) {
  const { library } = useStore()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const inAny = library.collections.some((c) => c.items.includes(quoteId))

  function create(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    if (library.collections.length >= LIMITS.collections) return toast('You have reached the limit of 50 collections.')
    const id = newId()
    dispatch({ type: 'col.put', id, name, about: '' })
    dispatch({ type: 'col.add', id, quoteId })
    setName('')
  }

  return (
    <>
      <button className="btn" aria-haspopup="dialog" aria-pressed={inAny} onClick={() => setOpen(true)}>{inAny ? 'Collected' : 'Collect'}</button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add to a collection">
        <h2>Add to a collection</h2>
        {library.collections.length ? (
          <ul className="checklist">
            {library.collections.map((c) => (
              <li key={c.id}>
                <label>
                  <input type="checkbox" checked={c.items.includes(quoteId)} onChange={(e) => dispatch({ type: e.target.checked ? 'col.add' : 'col.take', id: c.id, quoteId })} />
                  <span>{c.name}</span>
                  <small>{c.items.length}</small>
                </label>
              </li>
            ))}
          </ul>
        ) : <p className="muted">No collections yet. Name your first one below.</p>}
        <form className="row" onSubmit={create}>
          <input aria-label="New collection name" placeholder="New collection name" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn btn-solid">Create</button>
        </form>
        <button className="link-button" onClick={() => setOpen(false)}>Done</button>
      </Dialog>
    </>
  )
}
