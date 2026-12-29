/** A topic name returns that topic. Anything else must match the words, author, source or topic. */
export function findQuotes(pool, query) {
  const q = query.trim().toLowerCase()
  if (!q) return pool
  const byTopic = pool.filter((quote) => quote.topic === q)
  if (byTopic.length) return byTopic
  const words = fold(q).split(/\s+/)
  return pool.filter((quote) => {
    const hay = fold(`${quote.text} ${quote.author} ${quote.source} ${quote.topic}`)
    return words.every((w) => hay.includes(w))
  })
}

/** Lower case without accents, so "kierkegaard", "soren" and "anais" all match. */
export const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o')

export const slugify = (s) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function eraOf(year) {
  if (year < 500) return 'Ancient'
  if (year < 1800) return '1500 to 1799'
  if (year < 1900) return '19th century'
  return '1900 onwards'
}
export const ERAS = ['Ancient', '1500 to 1799', '19th century', '1900 onwards']

const gcd = (a, b) => (b ? gcd(b, a % b) : a)

/** The calendar day number in the reader's own time zone. */
export const dayNumber = (date) => Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000)

/** The same quote for everyone on a given calendar day. Every quote appears once before any repeats. */
export function quoteOfTheDay(pool, date = new Date()) {
  const n = pool.length
  let stride = Math.max(1, Math.floor(n * 0.4))
  while (gcd(stride, n) !== 1) stride += 1
  return pool[(((dayNumber(date) * stride) % n) + n) % n]
}

/**
 * A line with some words taken out for practice. The better it is known, the more is hidden:
 * every third word, then every second, then everything but first letters, then everything.
 */
export function maskWords(text, box) {
  return text.split(/\s+/).map((word, i) => {
    const hidden = box >= 3 ? true : box === 2 ? i % 2 === 1 : i % 3 === 2
    return { word, hidden, hint: hidden && box === 3 }
  })
}
