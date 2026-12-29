'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AUTHORS, QUOTES, cap, search } from '../lib/quotes'
import { fold } from '../lib/search.mjs'
import { allQuotes, useStore } from '../lib/store'
import { flipTheme } from '../lib/theme'
import Dialog from './Dialog'

interface Item { group: string; title: string; detail?: string; run: () => void }

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} label="Search and commands" className="palette">
      <Panel onClose={onClose} />
    </Dialog>
  )
}

function Panel({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const { library } = useStore()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const go = (href: string) => () => router.push(href)
  const pages: Item[] = ([
    ['Library: all quotes', '/quotes'], ['Authors and the bookshelf', '/authors'], ['Quote of the day', '/today'], ['Card studio', '/studio'],
    ['My saved quotes', '/saved'], ['My collections', '/saved?tab=collections'], ['Write a quote of my own', '/saved?tab=mine'],
    ['Learn by heart', '/learn'], ['My postcards', '/saved?tab=postcards'], ['Account and settings', '/account'], ['Often misattributed', '/checked'], ['About', '/about'], ['Report a mistake', '/contact'],
  ] as const).map(([title, href]) => ({ group: 'Go to', title, run: go(href) }))
  const actions: Item[] = [
    { group: 'Actions', title: 'Open a random quote', run: () => router.push(`/quotes/${QUOTES[Math.floor(Math.random() * QUOTES.length)].slug}`) },
    { group: 'Actions', title: 'Switch light or dark theme', run: flipTheme },
  ]

  const q = fold(query.trim())
  const items: Item[] = q
    ? [
        ...[...pages, ...actions].filter((i) => fold(i.title).includes(q)),
        ...AUTHORS.filter((a) => fold(a.name).includes(q)).slice(0, 4).map((a) => ({ group: 'Authors', title: a.name, detail: a.about, run: go(`/authors/${a.slug}`) })),
        ...search(query, allQuotes(library)).slice(0, 8).map((quote) => ({
          group: 'Quotes', title: quote.text, detail: `${quote.author}, ${quote.source}`,
          run: go(quote.slug ? `/quotes/${quote.slug}` : '/saved?tab=mine'),
        })),
      ]
    : [...actions, ...pages]

  useEffect(() => setActive(0), [query])
  useEffect(() => { document.getElementById(`cmd-${active}`)?.scrollIntoView({ block: 'nearest' }) }, [active])

  const run = (item: Item) => {
    onClose()
    item.run()
  }

  function key(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    if (e.key === 'Enter' && items[active]) { e.preventDefault(); run(items[active]) }
  }

  return (
    <>
      <input autoFocus role="combobox" aria-expanded aria-controls="cmd-list" aria-activedescendant={items.length ? `cmd-${active}` : undefined} aria-label="Search quotes, authors and pages" placeholder="Search quotes, authors and pages" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={key} />
      <ul id="cmd-list" role="listbox">
        {items.map((item, i) => (
          <li key={`${item.group}${item.title}`} role="presentation">
            {item.group !== items[i - 1]?.group && <p className="group">{cap(item.group)}</p>}
            <div id={`cmd-${i}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={() => run(item)}>
              <span>{item.title}</span>
              {item.detail && <small>{item.detail}</small>}
            </div>
          </li>
        ))}
      </ul>
      {!items.length && <p className="muted pad">Nothing matches “{query}”.</p>}
      <p className="hint">Arrows to move, Enter to open, Esc to close</p>
    </>
  )
}
