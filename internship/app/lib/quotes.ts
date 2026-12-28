import rows from './quotes.json'
import { findQuotes, type Quote } from './search.mjs'

export type { Quote }

export const QUOTES: Quote[] = (rows as string[][]).map(([topic, text, author, source]) => ({
  id: `${topic}:${text.slice(0, 40)}`,
  topic,
  text,
  author,
  source,
}))

export const TOPICS = [...new Set(QUOTES.map((q) => q.topic))]

export const search = (query: string, pool: Quote[] = QUOTES) => findQuotes(pool, query)
