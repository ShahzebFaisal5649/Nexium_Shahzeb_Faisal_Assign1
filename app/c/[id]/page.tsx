import type { Metadata } from 'next'
import Shared from './Shared'

export const metadata: Metadata = { title: 'Shared collection', robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Shared id={(await params).id} />
}
