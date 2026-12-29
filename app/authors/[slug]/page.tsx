import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import QuoteList from '../../components/QuoteList'
import { AUTHORS, cap } from '../../lib/quotes'

type Props = { params: Promise<{ slug: string }> }
const find = async (params: Props['params']) => {
  const { slug } = await params
  return AUTHORS.find((a) => a.slug === slug)
}

export const generateStaticParams = () => AUTHORS.map((a) => ({ slug: a.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const author = await find(params)
  return author ? { title: author.name, description: `${author.about}. ${author.quotes.length} quotes with their sources.` } : {}
}

export default async function AuthorPage({ params }: Props) {
  const author = await find(params)
  if (!author) notFound()
  const works = [...new Set(author.quotes.map((q) => q.source))]
  return (
    <section className="wrap page">
      <p className="crumbs"><Link href="/authors">Authors</Link></p>
      <h1>{author.name}</h1>
      <p className="lede">{author.about}{author.life && `, ${author.life}`}</p>
      <div className="shell">
        <aside>
          <h2>Quoted from</h2>
          <ul className="works">{works.map((w) => <li key={w}>{w}</li>)}</ul>
          <h2>Subjects</h2>
          <ul className="works">{[...new Set(author.quotes.map((q) => q.topic))].map((t) => <li key={t}><Link href={`/quotes?topic=${t}`}>{cap(t)}</Link></li>)}</ul>
        </aside>
        <QuoteList quotes={author.quotes} />
      </div>
    </section>
  )
}
