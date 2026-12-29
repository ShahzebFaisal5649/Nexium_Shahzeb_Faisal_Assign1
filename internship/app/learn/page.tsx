import type { Metadata } from 'next'
import Learn from './Learn'

export const metadata: Metadata = { title: 'Learn by heart' }

export default function Page() {
  return <Learn />
}
