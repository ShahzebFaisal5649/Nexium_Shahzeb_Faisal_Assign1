export interface Quote {
  id: string
  topic: string
  text: string
  author: string
  source: string
}
export function findQuotes(pool: Quote[], query: string): Quote[]
export function quoteOfTheDay(pool: Quote[], date?: Date): Quote
