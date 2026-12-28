import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { findQuotes, quoteOfTheDay } from '../app/lib/search.mjs'

const rows = JSON.parse(readFileSync(new URL('../app/lib/quotes.json', import.meta.url), 'utf8'))
const pool = rows.map(([topic, text, author, source]) => ({ id: text, topic, text, author, source }))

test('every quote has a topic, text, author and source, and none repeats', () => {
  for (const row of rows) assert.ok(row.length === 4 && row.every((f) => f.trim()), row[1])
  assert.equal(new Set(rows.map((r) => r[1])).size, rows.length)
})

test('a topic returns only that topic', () => {
  const found = findQuotes(pool, ' Courage ')
  assert.ok(found.length >= 5 && found.every((q) => q.topic === 'courage'))
})

test('other words search text, author and source', () => {
  assert.ok(findQuotes(pool, 'seneca').every((q) => q.author === 'Seneca'))
  assert.ok(findQuotes(pool, 'walden').length >= 2)
})

test('an unknown word finds nothing instead of showing unrelated quotes', () => {
  assert.deepEqual(findQuotes(pool, 'qwertyzz'), [])
})

test('quote of the day is stable within a day and changes the next day', () => {
  const a = quoteOfTheDay(pool, new Date(2026, 0, 1, 1))
  assert.equal(a, quoteOfTheDay(pool, new Date(2026, 0, 1, 23)))
  assert.notEqual(a, quoteOfTheDay(pool, new Date(2026, 0, 2, 1)))
})
