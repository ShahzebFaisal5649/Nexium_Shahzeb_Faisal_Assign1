import type { Metadata } from 'next'
import { Suspense } from 'react'
import Library from './Library'

export const metadata: Metadata = { title: 'Library' }

export default function QuotesPage() {
  return (
    <Suspense fallback={<section className="wrap page"><h1>Library</h1><div className="skeleton" /></section>}>
      <Library />
    </Suspense>
  )
}
