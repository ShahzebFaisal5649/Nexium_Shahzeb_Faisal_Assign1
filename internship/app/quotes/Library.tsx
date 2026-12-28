'use client'
import { useState } from 'react'
import { QUOTES, TOPICS, search } from '../lib/quotes'
import QuoteList from '../components/QuoteList'

export default function Library() {
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState('')
  const found = search(query, topic ? QUOTES.filter((q) => q.topic === topic) : QUOTES)

  return (
    <section>
      <h1>Library</h1>
      <p className="lede">All {QUOTES.length} quotes, with where each one comes from.</p>
      <div className="filters">
        <label>Search<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Word, author or work" /></label>
        <label>Topic
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">All topics</option>
            {TOPICS.map((t) => <option key={t} value={t}>{t} ({QUOTES.filter((q) => q.topic === t).length})</option>)}
          </select>
        </label>
        <p role="status">{found.length} shown</p>
      </div>
      {found.length ? <QuoteList quotes={found} /> : <p className="empty">No quote matches that. Try a shorter word.</p>}
    </section>
  )
}
