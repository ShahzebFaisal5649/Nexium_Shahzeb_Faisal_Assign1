import type { Metadata } from 'next'
import Collection from './Collection'

export const metadata: Metadata = { title: 'Collection' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Collection id={(await params).id} />
}
