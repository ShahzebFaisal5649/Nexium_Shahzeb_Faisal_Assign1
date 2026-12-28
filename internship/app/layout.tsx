import type { Metadata } from 'next'
import '@fontsource/newsreader/400.css'
import '@fontsource/newsreader/400-italic.css'
import '@fontsource/newsreader/600.css'
import '@fontsource/public-sans/400.css'
import '@fontsource/public-sans/600.css'
import './globals.css'
import SiteHeader from './components/SiteHeader'

export const metadata: Metadata = {
  title: { default: 'QuoteGen · quotes with their sources', template: '%s · QuoteGen' },
  description: 'Search a library of quotes by topic or author, each with the work it comes from. Save, copy, share or make an image.',
  authors: [{ name: 'Shahzeb Faisal', url: 'https://github.com/ShahzebFaisal5649' }],
}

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
          <p>Built by Shahzeb Faisal for Nexium Assignment 1.</p>
          <a href="https://github.com/ShahzebFaisal5649/Nexium_Shahzeb_Faisal_Assign1">Source on GitHub</a>
        </footer>
      </body>
    </html>
  )
}
