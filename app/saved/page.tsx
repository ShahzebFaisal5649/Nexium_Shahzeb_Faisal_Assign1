import type { Metadata } from 'next'
import { Suspense } from 'react'
import Saved from './Saved'

export const metadata: Metadata = { title: 'My library' }

export default function SavedPage() {
  return (
    <Suspense fallback={<section className="wrap page"><h1>My library</h1><div className="skeleton" /></section>}>
      <Saved />
    </Suspense>
  )
}
