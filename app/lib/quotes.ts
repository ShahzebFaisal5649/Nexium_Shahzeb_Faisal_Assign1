import rows from './quotes.json'
import people from './authors.json'
import { eraOf, findQuotes, slugify } from './search.mjs'

export interface Quote {
  id: string
  text: string
  author: string
  source: string
  /** Library quotes also carry the fields below; a reader's own quotes do not. */
  slug?: string
  topic?: string
  year?: number
  kind?: string
}
export interface ListedQuote extends Quote { slug: string; topic: string; year: number; kind: string }

export const QUOTES: ListedQuote[] = (rows as [string, string, string, string, number, string][]).map(([topic, text, author, source, year, kind]) => ({
  id: `${topic}:${text.slice(0, 40)}`,
  slug: slugify(`${author} ${text.split(/\s+/).slice(0, 6).join(' ')}`),
  topic,
  text,
  author,
  source,
  year,
  kind,
}))

export const TOPICS = [...new Set(QUOTES.map((q) => q.topic))]
export const KINDS = [...new Set(QUOTES.map((q) => q.kind))].sort()
export const isTranslated = (q: Quote) => /translat/i.test(q.source)

type Person = [string, number | string | null, number | string | null]
export interface Author { name: string; slug: string; about: string; life: string; quotes: ListedQuote[]; year: number; era: string }

export const AUTHORS: Author[] = Object.entries(people as unknown as Record<string, Person>)
  .map(([name, [about, born, died]]) => {
    const quotes = QUOTES.filter((q) => q.author === name)
    const year = Math.min(...quotes.map((q) => q.year))
    const life = born && died ? `${born} to ${died}` : born ? `born ${born}` : ''
    return { name, slug: slugify(name), about, life, quotes, year, era: eraOf(year) }
  })
  .sort((a, b) => a.name.localeCompare(b.name))

export const authorOf = (name: string) => AUTHORS.find((a) => a.name === name)
export const bySlug = (slug: string) => QUOTES.find((q) => q.slug === slug)
export const search = <T extends Quote>(query: string, pool: T[]) => findQuotes(pool, query)

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
