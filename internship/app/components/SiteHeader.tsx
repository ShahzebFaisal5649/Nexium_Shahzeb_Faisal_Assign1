'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import CommandPalette from './CommandPalette'
import { flipTheme, isDark } from '../lib/theme'

const LINKS = [['/quotes', 'Library'], ['/authors', 'Authors'], ['/today', 'Today'], ['/studio', 'Studio'], ['/saved', 'My library']]

export default function SiteHeader() {
  const path = usePathname()
  const { library, user } = useStore()
  const [dark, setDark] = useState<boolean | null>(null)
  const [menu, setMenu] = useState(false)
  const [palette, setPalette] = useState(false)

  useEffect(() => {
    setDark(isDark())
    const changed = () => setDark(isDark())
    window.addEventListener('quotegen:theme', changed)
    return () => window.removeEventListener('quotegen:theme', changed)
  }, [])
  useEffect(() => setMenu(false), [path])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, textarea, select')
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
      } else if (e.key === '/' && !typing) {
        e.preventDefault()
        setPalette(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className={`site-header ${path === '/' ? 'on-hero' : ''}`}>
      <div className="wrap">
        <Link href="/" className="wordmark">QuoteGen</Link>
        <nav aria-label="Main" className={menu ? 'open' : ''} id="main-nav">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href || path.startsWith(`${href}/`) ? 'page' : undefined}>
              {label}{href === '/saved' && library.saved.length > 0 && <span className="count">{library.saved.length}</span>}
            </Link>
          ))}
          <Link href="/account" className="nav-account" aria-current={path === '/account' ? 'page' : undefined}>{user ? 'Account' : 'Sign in'}</Link>
        </nav>
        <div className="header-tools">
          <button className="search-button" onClick={() => setPalette(true)}><span>Search</span><kbd>Ctrl K</kbd></button>
          <button className="link-button" onClick={flipTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}>{dark ? 'Light' : 'Dark'}</button>
          <Link href="/account" className="account-link">{user ? user.name.split(' ')[0] : 'Sign in'}</Link>
          <button className="menu-button" aria-expanded={menu} aria-controls="main-nav" onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
        </div>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </header>
  )
}
