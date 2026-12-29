import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { QUOTES, bySlug } from '../../lib/quotes'
import QuoteView from './QuoteView'

type Props = { params: Promise<{ slug: string }> }

export const generateStaticParams = () => QUOTES.map((q) => ({ slug: q.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const quote = bySlug((await params).slug)
  return quote ? { title: `${quote.author}: ${quote.text.slice(0, 50)}`, description: `${quote.text} (${quote.author}, ${quote.source})` } : {}
}

export default async function Page({ params }: Props) {
  const quote = bySlug((await params).slug)
  if (!quote) notFound()
  return <QuoteView slug={quote.slug} />
}
