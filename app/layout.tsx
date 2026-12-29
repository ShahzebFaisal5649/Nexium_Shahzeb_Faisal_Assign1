import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import '@fontsource/libre-caslon-display/400.css'
import '@fontsource/libre-caslon-text/400.css'
import '@fontsource/libre-caslon-text/400-italic.css'
import '@fontsource/libre-caslon-text/700.css'
import '@fontsource/libre-franklin/400.css'
import '@fontsource/libre-franklin/600.css'
import './globals.css'
import SiteHeader from './components/SiteHeader'
import Toasts from './components/Toasts'

export const metadata: Metadata = {
  title: { default: 'QuoteGen · quotes with their sources', template: '%s · QuoteGen' },
  description: 'A library of quotes, each with the work it comes from. Save them, sort them into collections, add your own and make cards.',
  authors: [{ name: 'Shahzeb Faisal', url: 'https://github.com/ShahzebFaisal5649' }],
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#a8503a' }

// Applies the saved theme before the first paint.
const THEME = `try{var t=localStorage.getItem('quotegen:theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
        <a className="skip" href="#content">Skip to content</a>
        <SiteHeader />
        <main id="content">{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <div>
              <p className="wordmark">QuoteGen</p>
              <p>A small library that names its sources. Built by Shahzeb Faisal for Nexium Assignment 1.</p>
            </div>
            <nav aria-label="Footer">
              <Link href="/quotes">Library</Link>
              <Link href="/authors">Authors</Link>
              <Link href="/learn">Learn by heart</Link>
              <Link href="/checked">Often misattributed</Link>
              <Link href="/about">About</Link>
              <Link href="/contact">Contact</Link>
              <a href="https://github.com/ShahzebFaisal5649/Nexium_Shahzeb_Faisal_Assign1">Source on GitHub</a>
            </nav>
          </div>
        </footer>
        <Toasts />
      </body>
    </html>
  )
}
