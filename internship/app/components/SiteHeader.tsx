'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useLibrary } from '../lib/store'

const LINKS = [['/', 'Home'], ['/quotes', 'Library'], ['/saved', 'Saved'], ['/about', 'About'], ['/contact', 'Contact']]

export default function SiteHeader() {
  const path = usePathname()
  const { library } = useLibrary()
  const [dark, setDark] = useState<boolean | null>(null)

  useEffect(() => {
    let stored: string | null = null
    try { stored = localStorage.getItem('quotegen:theme') } catch {}
    setDark(stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches)
  }, [])

  function flip() {
    const next = !dark
    setDark(next)
    document.documentElement.dataset.theme = next ? 'dark' : 'light'
    try { localStorage.setItem('quotegen:theme', next ? 'dark' : 'light') } catch {}
  }

  return (
    <header className="site-header">
      <Link href="/" className="wordmark">QuoteGen</Link>
      <nav aria-label="Main">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
            {label}{href === '/saved' && library.saved.length > 0 ? ` (${library.saved.length})` : ''}
          </Link>
        ))}
      </nav>
      <button className="link-button theme" onClick={flip}>{dark ? 'Light' : 'Dark'}</button>
    </header>
  )
}
