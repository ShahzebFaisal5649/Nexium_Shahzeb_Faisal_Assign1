import type { Metadata } from 'next'
import Postcard from './Postcard'

// Postcards are private letters: keep them out of search engines.
export const metadata: Metadata = { title: 'A postcard for you', robots: { index: false, follow: false } }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Postcard id={(await params).id} />
}
