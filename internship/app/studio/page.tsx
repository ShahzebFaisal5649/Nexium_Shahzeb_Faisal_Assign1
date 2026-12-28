import type { Metadata } from 'next'
import { Suspense } from 'react'
import Studio from './Studio'

export const metadata: Metadata = { title: 'Card studio' }

export default function Page() {
  return (
    <Suspense fallback={<section className="wrap page"><h1>Card studio</h1><div className="skeleton" /></section>}>
      <Studio />
    </Suspense>
  )
}
