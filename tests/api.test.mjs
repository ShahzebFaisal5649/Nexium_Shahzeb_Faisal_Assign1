import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { connectPglite, migrate } from '../server/db.mjs'
import { handle } from '../server/app.mjs'

let db
before(async () => { db = await migrate(await connectPglite()) })
after(() => db.close())

/** A browser: keeps its cookie between calls. */
function client(ip = '1') {
  let cookie = ''
  return async (method, path, body, extra = {}) => {
    const [route, search] = path.split('?')
    const res = await handle({ method, path: route, query: Object.fromEntries(new URLSearchParams(search)), body, ip, headers: { cookie, 'x-requested-with': 'quotegen', ...extra } }, db)
    if (res.cookie) cookie = res.cookie.split(';')[0]
    return res
  }
}
const account = (email) => ({ name: 'Reader', email, password: 'a-long-password' })
const QUOTE = 'life:Our life is frittered away by detail.'

test('every table is in the quotegen schema and none in public', async () => {
  const rows = await db.query(`select table_schema, table_name from information_schema.tables where table_schema not in ('pg_catalog', 'information_schema')`)
  assert.ok(rows.length >= 8)
  assert.deepEqual([...new Set(rows.map((r) => r.table_schema))], ['quotegen'])
})

test('migrating twice is harmless', async () => { await migrate(db) })

test('register, sign out, sign in; passwords are hashed', async () => {
  const me = client()
  assert.equal((await me('POST', 'auth/register', account('A@Example.com'))).status, 200)
  assert.equal((await me('GET', 'me')).data.user.email, 'a@example.com')
  const [row] = await db.query('select password from quotegen.users')
  assert.match(row.password, /^s1\$[0-9a-f]{32}\$[0-9a-f]{128}$/)
  assert.equal((await me('POST', 'auth/register', account('a@example.com'))).status, 409)
  await me('POST', 'auth/logout', {})
  assert.equal((await me('GET', 'me')).data.user, null)
  assert.equal((await me('GET', 'library')).status, 401)
  assert.equal((await me('POST', 'auth/login', { email: 'a@example.com', password: 'wrong-password' })).status, 401)
  assert.equal((await me('POST', 'auth/login', { email: 'a@example.com', password: 'a-long-password' })).status, 200)
})

test('a recovery code is given at sign-up, resets the password once and can be remade', async () => {
  const me = client('8'), other = client('9')
  const made = await me('POST', 'auth/register', account('lost@example.com'))
  assert.match(made.data.recoveryCode, /^[A-Z2-9]{4} [A-Z2-9]{4} [A-Z2-9]{4}$/)
  const input = { email: 'lost@example.com', code: made.data.recoveryCode.toLowerCase(), password: 'another-long-password' }
  assert.equal((await other('POST', 'auth/recover', { ...input, code: 'AAAA AAAA AAAA' })).status, 401)
  const used = await other('POST', 'auth/recover', input)
  assert.equal(used.status, 200)
  assert.notEqual(used.data.recoveryCode, made.data.recoveryCode)
  assert.equal((await me('GET', 'me')).data.user, null)
  assert.equal((await other('POST', 'auth/recover', input)).status, 401)
  assert.equal((await me('POST', 'auth/login', { email: input.email, password: 'a-long-password' })).status, 401)
  assert.equal((await me('POST', 'auth/login', { email: input.email, password: input.password })).status, 200)
  assert.equal((await me('POST', 'account/recovery-code', { password: 'wrong-one' })).status, 403)
  assert.ok((await me('POST', 'account/recovery-code', { password: input.password })).data.recoveryCode)
})

test('bad input, unknown routes and cross-site posts are refused', async () => {
  const me = client('2')
  assert.equal((await me('POST', 'auth/register', account('not-an-email'))).status, 400)
  assert.equal((await me('POST', 'auth/register', { ...account('b@example.com'), password: 'short' })).status, 400)
  assert.equal((await me('POST', 'auth/register', account('b@example.com'), { 'x-requested-with': '' })).status, 403)
  assert.equal((await me('GET', 'toString')).status, 404)
})

test('library changes are stored, ordered and private to their owner', async () => {
  const me = client('3')
  await me('POST', 'auth/register', account('c@example.com'))
  const merged = await me('POST', 'library', { merge: {
    saved: ['own:x', QUOTE, 'not-a-quote'], own: [{ id: 'own:x', text: 'Mine', author: 'Me' }], notes: { [QUOTE]: 'keep' },
    collections: [{ id: 'c1', name: 'First', items: [QUOTE, 'own:x'] }],
  } })
  assert.deepEqual(merged.data.library.saved, ['own:x', QUOTE])
  assert.equal(merged.data.library.notes[QUOTE], 'keep')
  const moved = await me('POST', 'library', { ops: [{ type: 'col.move', id: 'c1', quoteId: 'own:x', by: -1 }] })
  assert.deepEqual(moved.data.library.collections[0].items, ['own:x', QUOTE])
  assert.equal((await me('POST', 'library', { ops: [{ type: 'drop' }] })).status, 400)

  const other = client('4')
  await other('POST', 'auth/register', account('d@example.com'))
  assert.deepEqual((await other('GET', 'library')).data.library.saved, [])
  await other('POST', 'library', { ops: [{ type: 'col.add', id: 'c1', quoteId: QUOTE }, { type: 'col.remove', id: 'c1' }] })
  assert.equal((await other('POST', 'share', { id: 'c1', shared: true })).status, 404)
  assert.equal((await me('GET', 'library')).data.library.collections[0].items.length, 2)

  const { data } = await me('POST', 'share', { id: 'c1', shared: true })
  const shared = await client('5')('GET', `shared?id=${data.shareId}`)
  assert.equal(shared.data.owner, 'Reader')
  assert.deepEqual(shared.data.quotes.map((q) => q.listed), [false, true])
  assert.ok(!JSON.stringify(shared.data).includes('keep') && !JSON.stringify(shared.data).includes('c@example.com'))
  await me('POST', 'share', { id: 'c1', shared: false })
  assert.equal((await client('5')('GET', `shared?id=${data.shareId}`)).status, 404)

  const after = await me('POST', 'library', { ops: [{ type: 'own.remove', id: 'own:x' }] })
  assert.deepEqual(after.data.library.collections[0].items, [QUOTE])
})

test('password change ends other sessions, and deleting removes everything', async () => {
  const one = client('6'), two = client('7')
  await one('POST', 'auth/register', account('e@example.com'))
  await two('POST', 'auth/login', account('e@example.com'))
  await one('POST', 'library', { ops: [{ type: 'save', quoteId: QUOTE }] })
  assert.equal((await one('POST', 'account/password', { current: 'bad-password', next: 'another-password' })).status, 403)
  assert.equal((await one('POST', 'account/password', { current: 'a-long-password', next: 'another-password' })).status, 200)
  assert.equal((await two('GET', 'library')).status, 401)
  assert.equal((await one('POST', 'account/delete', { password: 'another-password' })).status, 200)
  const [left] = await db.query(`select count(*)::int as n from quotegen.users where email = 'e@example.com'`)
  assert.equal(left.n, 0)
})

test('repeated wrong passwords are slowed down', async () => {
  const me = client('8')
  let status = 0
  for (let i = 0; i < 9; i++) status = (await me('POST', 'auth/login', { email: 'a@example.com', password: 'nope-nope' })).status
  assert.equal(status, 429)
})

test('a stranger\'s wrong guesses do not lock the owner out', async () => {
  await client('20')('POST', 'auth/register', account('f@example.com'))
  const stranger = client('21')
  for (let i = 0; i < 9; i++) await stranger('POST', 'auth/login', { email: 'f@example.com', password: 'nope-nope' })
  assert.equal((await client('22')('POST', 'auth/login', account('f@example.com'))).status, 200)
})

test('learning progress is stored per reader, and imports do not overwrite it', async () => {
  const me = client('30')
  await me('POST', 'auth/register', account('g@example.com'))
  const set = await me('POST', 'library', { ops: [{ type: 'learn.set', quoteId: QUOTE, box: 3, due: 20000 }, { type: 'learn.set', quoteId: 'not-a-quote', box: 1, due: 1 }] })
  assert.deepEqual(set.data.library.learning, { [QUOTE]: { box: 3, due: 20000 } })
  const merged = await me('POST', 'library', { merge: { learning: { [QUOTE]: { box: 0, due: 1 } } } })
  assert.equal(merged.data.library.learning[QUOTE].box, 3)
  assert.equal((await me('POST', 'library', { ops: [{ type: 'learn.set', quoteId: QUOTE, box: 9, due: 1 }] })).status, 400)
  const gone = await me('POST', 'library', { ops: [{ type: 'learn.drop', quoteId: QUOTE }] })
  assert.deepEqual(gone.data.library.learning, {})
})

test('postcards can be read by link but listed and removed only by their sender', async () => {
  const me = client('40'), other = client('41')
  await me('POST', 'auth/register', account('h@example.com'))
  await other('POST', 'auth/register', account('i@example.com'))
  assert.equal((await client('42')('POST', 'postcards', { quoteId: QUOTE })).status, 401)
  assert.equal((await me('POST', 'postcards', { quoteId: 'nothing' })).status, 404)
  const made = await me('POST', 'postcards', { quoteId: QUOTE, message: ' For you.\n\n\n\nSoon. ', paper: 'neon' })
  const card = made.data.postcard
  assert.equal(card.paper, 'chalk')
  assert.equal(card.message, 'For you.\n\nSoon.')
  assert.equal(card.sender, 'Reader')
  const seen = await client('43')('GET', `postcard?id=${card.id}`)
  assert.equal(seen.data.postcard.author, 'Henry David Thoreau')
  assert.ok(!JSON.stringify(seen.data).includes('h@example.com'))
  assert.equal((await other('GET', 'postcards')).data.postcards.length, 0)
  assert.equal((await other('POST', 'postcards/delete', { id: card.id })).status, 404)
  assert.equal((await me('GET', 'postcards')).data.postcards.length, 1)
  assert.equal((await me('POST', 'postcards/delete', { id: card.id })).status, 200)
  assert.equal((await client('44')('GET', `postcard?id=${card.id}`)).status, 404)
})
