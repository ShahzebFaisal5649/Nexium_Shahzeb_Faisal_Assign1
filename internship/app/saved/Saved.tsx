'use client'
import Link from 'next/link'
import { useState } from 'react'
import { QUOTES } from '../lib/quotes'
import { useLibrary } from '../lib/store'
import QuoteList from '../components/QuoteList'

export default function Saved() {
  const { library, add, remove } = useLibrary()
  const [text, setText] = useState('')
  const [author, setAuthor] = useState('')
  const all = [...library.own, ...QUOTES]
  const saved = library.saved.flatMap((id) => all.find((q) => q.id === id) ?? [])
  const unsavedOwn = library.own.filter((q) => !library.saved.includes(q.id))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    add(text.trim(), author.trim())
    setText('')
    setAuthor('')
  }

  function exportText() {
    const body = [...saved, ...unsavedOwn].map((q) => `"${q.text}"\n${q.author}, ${q.source}`).join('\n\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }))
    link.download = 'my-quotes.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  return (
    <section>
      <h1>Saved</h1>
      <p className="lede">Kept in this browser only. Nothing is sent anywhere.</p>
      <form className="own-form" onSubmit={submit}>
        <h2>Add a line of your own</h2>
        <label>Quote<textarea required maxLength={400} rows={3} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <label>Who said it<input maxLength={80} value={author} onChange={(e) => setAuthor(e.target.value)} /></label>
        <button className="btn btn-solid">Add to my quotes</button>
      </form>
      {saved.length + unsavedOwn.length ? (
        <>
          <p><button className="btn" onClick={exportText}>Download as text</button></p>
          <QuoteList quotes={[...saved, ...unsavedOwn]} onRemove={remove} />
        </>
      ) : (
        <p className="empty">Nothing saved yet. Press Save on any quote in the <Link href="/quotes">library</Link>.</p>
      )}
    </section>
  )
}
