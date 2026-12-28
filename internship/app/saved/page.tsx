import type { Metadata } from 'next'
import Saved from './Saved'

export const metadata: Metadata = { title: 'Saved' }

export default function SavedPage() {
  return <Saved />
}
