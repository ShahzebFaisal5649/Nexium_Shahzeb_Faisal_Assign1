import type { Metadata } from 'next'
import Today from './Today'

export const metadata: Metadata = { title: 'Quote of the day' }

export default function Page() {
  return <Today />
}
