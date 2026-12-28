/** A topic name returns that topic. Anything else is matched against words, author and source. */
export function findQuotes(pool, query) {
  const q = query.trim().toLowerCase()
  if (!q) return pool
  const byTopic = pool.filter((quote) => quote.topic === q)
  if (byTopic.length) return byTopic
  return pool.filter((quote) =>
    [quote.text, quote.author, quote.source, quote.topic].some((field) => field.toLowerCase().includes(q)),
  )
}

/** The same quote for everyone on a given calendar day. */
export function quoteOfTheDay(pool, date = new Date()) {
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000)
  return pool[((day % pool.length) + pool.length) % pool.length]
}
