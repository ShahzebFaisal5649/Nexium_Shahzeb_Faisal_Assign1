import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { findQuotes, maskWords, quoteOfTheDay, slugify } from '../app/lib/search.mjs'
import { EMPTY, applyOp, checkOp, operationsFrom, review } from '../app/lib/library.mjs'

const read = (name) => JSON.parse(readFileSync(new URL(`../app/lib/${name}`, import.meta.url), 'utf8'))
const rows = read('quotes.json')
const authors = read('authors.json')
const pool = rows.map(([topic, text, author, source]) => ({ id: text, topic, text, author, source }))

test('every quote has all its fields, a known author, and none repeats', () => {
  for (const row of rows) {
    assert.ok(row.length === 6 && row.slice(0, 4).every((f) => f.trim()) && Number.isInteger(row[4]) && row[5], row[1])
    assert.ok(authors[row[2]], row[2])
  }
  assert.equal(new Set(rows.map((r) => r[1])).size, rows.length)
  assert.equal(new Set(rows.map((r) => `${r[0]}:${r[1].slice(0, 40)}`)).size, rows.length)
  assert.equal(new Set(rows.map((r) => slugify(`${r[2]} ${r[1].split(/\s+/).slice(0, 6).join(' ')}`))).size, rows.length)
})

test('a topic returns only that topic', () => {
  const found = findQuotes(pool, ' Courage ')
  assert.ok(found.length >= 5 && found.every((q) => q.topic === 'courage'))
})

test('other words search text, author and source, ignoring accents', () => {
  assert.ok(findQuotes(pool, 'seneca').every((q) => q.author === 'Seneca'))
  assert.ok(findQuotes(pool, 'walden').length >= 2)
  assert.ok(findQuotes(pool, 'kierkegaard soren').length === 1)
})

test('an unknown word finds nothing instead of showing unrelated quotes', () => {
  assert.deepEqual(findQuotes(pool, 'qwertyzz'), [])
})

test('quote of the day is stable within a day and uses every quote before repeating', () => {
  const a = quoteOfTheDay(pool, new Date(2026, 0, 1, 1))
  assert.equal(a, quoteOfTheDay(pool, new Date(2026, 0, 1, 23)))
  const run = new Set(pool.map((_, i) => quoteOfTheDay(pool, new Date(2026, 0, 1 + i, 12))))
  assert.equal(run.size, pool.length)
})

test('library operations reject junk and keep collections consistent', () => {
  assert.equal(checkOp({ type: 'save' }), null)
  assert.equal(checkOp({ type: 'own.put', id: 'nope', text: 'x' }), null)
  const lib = operationsFrom({
    saved: ['own:1', 'a', 7, null],
    own: [{ id: 'own:1', text: '  Mine  ', author: '' }],
    collections: [{ id: 'c1', name: 'One', items: ['a', 'own:1'] }, { name: 'no id' }],
  }).reduce(applyOp, EMPTY)
  assert.deepEqual(lib.saved, ['own:1', 'a'])
  assert.equal(lib.own[0].author, 'Unknown')
  const gone = applyOp(lib, { type: 'own.remove', id: 'own:1' })
  assert.deepEqual(gone.saved, ['a'])
  assert.deepEqual(gone.collections[0].items, ['a'])
  assert.deepEqual(applyOp(lib, { type: 'col.move', id: 'c1', quoteId: 'a', by: 1 }).collections[0].items, ['own:1', 'a'])
})

test('practice hides more as a line is better known, and the schedule steps out', () => {
  const line = 'one two three four five six'
  const hidden = (box) => maskWords(line, box).filter((w) => w.hidden).length
  assert.deepEqual([0, 2, 3, 5].map(hidden), [2, 3, 6, 6])
  assert.ok(maskWords(line, 3).every((w) => w.hint) && maskWords(line, 4).every((w) => !w.hint))
  let entry = { box: 0, due: 100 }
  for (const day of [100, 101, 104, 111, 125, 155]) entry = review(entry, true, day)
  assert.deepEqual(entry, { box: 5, due: 185 })
  assert.deepEqual(review(entry, false, 200), { box: 0, due: 200 })
})
