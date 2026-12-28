'use client'
import { usePathname, useSearchParams } from 'next/navigation'
import { AUTHORS, KINDS, QUOTES, TOPICS, cap, isTranslated, search, type ListedQuote } from '../lib/quotes'
import { ERAS, eraOf } from '../lib/search.mjs'
import QuoteList from '../components/QuoteList'

const SORTS: Record<string, [string, (a: ListedQuote, b: ListedQuote) => number]> = {
  topic: ['By subject', () => 0],
  oldest: ['Oldest first', (a, b) => a.year - b.year],
  newest: ['Newest first', (a, b) => b.year - a.year],
  short: ['Shortest first', (a, b) => a.text.length - b.text.length],
  author: ['Author A to Z', (a, b) => a.author.localeCompare(b.author)],
}

export default function Library() {
  const params = useSearchParams()
  const path = usePathname()
  const get = (key: string) => params.get(key) ?? ''
  const [query, topic, era, kind, author, translated] = ['q', 'topic', 'era', 'form', 'author', 'translated'].map(get)
  const sort = SORTS[get('sort')] ? get('sort') : 'topic'

  // Filters live in the address, so a view can be bookmarked or shared.
  function set(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    window.history.replaceState(null, '', next.size ? `${path}?${next}` : path)
  }

  const found = search(query, QUOTES)
    .filter((q) => (!topic || q.topic === topic) && (!era || eraOf(q.year) === era) && (!kind || q.kind === kind) && (!author || q.author === author) && (!translated || isTranslated(q)))
    .sort(SORTS[sort][1])
  const filtered = Boolean(query || topic || era || kind || author || translated)

  const select = (label: string, key: string, value: string, all: string, options: [string, string][]) => (
    <label>{label}
      <select value={value} onChange={(e) => set(key, e.target.value)}>
        {all && <option value="">{all}</option>}
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  )

  return (
    <section className="wrap page">
      <h1>Library</h1>
      <p className="lede">All {QUOTES.length} quotes, with where each one comes from.</p>
      <div className="shell">
        <form className="filters" onSubmit={(e) => e.preventDefault()}>
          <label>Search<input type="search" value={query} onChange={(e) => set('q', e.target.value)} placeholder="Word, author or work" /></label>
          {select('Subject', 'topic', topic, 'All subjects', TOPICS.map((t) => [t, `${cap(t)} (${QUOTES.filter((q) => q.topic === t).length})`]))}
          {select('Author', 'author', author, 'Everyone', AUTHORS.map((a) => [a.name, a.name]))}
          {select('Period', 'era', era, 'Any period', ERAS.map((e) => [e, e]))}
          {select('Form', 'form', kind, 'Any form', KINDS.map((k) => [k, cap(k)]))}
          {select('Order', 'sort', sort, '', Object.entries(SORTS).map(([k, [text]]) => [k, text]))}
          <label className="check"><input type="checkbox" checked={Boolean(translated)} onChange={(e) => set('translated', e.target.checked ? '1' : '')} />Translated lines only</label>
          {filtered && <button type="button" className="link-button" onClick={() => window.history.replaceState(null, '', path)}>Clear filters</button>}
        </form>
        <div>
          <p className="result-count" role="status">{found.length} {found.length === 1 ? 'quote' : 'quotes'}</p>
          {found.length
            ? <QuoteList key={params.toString()} quotes={found} />
            : <div className="empty"><h2>Nothing matches.</h2><p>Try a shorter word or remove a filter.</p><button className="btn" onClick={() => window.history.replaceState(null, '', path)}>Show everything</button></div>}
        </div>
      </div>
    </section>
  )
}
