// A small router over plain values, shared by the Next.js route handler and the tests.
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import rows from '../app/lib/quotes.json' with { type: 'json' }
import { LIMITS, PAPER_KEYS, checkOp, operationsFrom } from '../app/lib/library.mjs'
import { getDb } from './db.mjs'

const derive = promisify(scrypt)
const COOKIE = 'qg_session'
const DAYS = 30
const LIBRARY_IDS = new Map(rows.map(([topic, text, author, source]) => [`${topic}:${text.slice(0, 40)}`, { text, author, source }]))

class Fail extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function hashPassword(password, salt = randomBytes(16)) {
  const key = await derive(password, salt, 64)
  return `s1$${salt.toString('hex')}$${key.toString('hex')}`
}

async function checkPassword(password, stored) {
  const [, salt, key] = stored.split('$')
  const found = await derive(password, Buffer.from(salt, 'hex'), 64)
  return timingSafeEqual(found, Buffer.from(key, 'hex'))
}

const sha = (value) => createHash('sha256').update(value).digest('hex')

async function limit(db, key, max, minutes) {
  const [row] = await db.query(
    `insert into quotegen.rate_limits as r (key, hits, reset_at) values ($1, 1, now() + make_interval(mins => $2))
     on conflict (key) do update set
       hits = case when r.reset_at < now() then 1 else r.hits + 1 end,
       reset_at = case when r.reset_at < now() then excluded.reset_at else r.reset_at end
     returning hits`,
    [key, minutes],
  )
  if (row.hits > max) throw new Fail(429, 'Too many attempts. Please wait a few minutes and try again.')
}

const publicUser = (u) => ({ name: u.name, email: u.email, since: new Date(u.created_at).toISOString(), hasRecoveryCode: !!u.recovery_hash })

function readEmail(value) {
  const email = String(value ?? '').trim().toLowerCase()
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Fail(400, 'Enter a valid email address.')
  return email
}
function readPassword(value) {
  const password = String(value ?? '')
  if (password.length < 8 || password.length > 200) throw new Fail(400, 'Use a password of at least 8 characters.')
  return password
}
function readName(value) {
  const name = String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)
  if (!name) throw new Fail(400, 'Enter your name.')
  return name
}

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const recoveryHash = (code) => sha(String(code ?? '').slice(0, 40).replace(/[\s-]/g, '').toUpperCase())

/** A new code replaces the old one. It is shown once; only its hash is stored. */
async function newRecoveryCode(ctx, userId) {
  const code = [...randomBytes(12)].map((byte) => LETTERS[byte % 32]).join('')
  await ctx.db.query('update quotegen.users set recovery_hash = $2 where id = $1', [userId, recoveryHash(code)])
  return code.match(/.{4}/g).join(' ')
}

async function startSession(ctx, userId) {
  const token = randomBytes(32).toString('base64url')
  await ctx.db.query('delete from quotegen.sessions where expires_at < now()')
  await ctx.db.query('delete from quotegen.rate_limits where reset_at < now()')
  await ctx.db.query(`insert into quotegen.sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [sha(token), userId, DAYS])
  ctx.setCookie(token, DAYS * 86400)
}

async function loadLibrary(q, userId) {
  const saves = await q('select quote_id, note from quotegen.saves where user_id = $1 order by saved_at desc, quote_id', [userId])
  const own = await q('select id, text, author, source from quotegen.own_quotes where user_id = $1 order by created_at desc, id', [userId])
  const cols = await q('select id, name, about, share_id from quotegen.collections where user_id = $1 order by created_at, id', [userId])
  const items = await q('select collection_id, quote_id from quotegen.collection_items where user_id = $1 order by position', [userId])
  const learning = await q('select quote_id, box, due from quotegen.learning where user_id = $1', [userId])
  return {
    learning: Object.fromEntries(learning.map((l) => [l.quote_id, { box: l.box, due: l.due }])),
    saved: saves.map((s) => s.quote_id),
    notes: Object.fromEntries(saves.filter((s) => s.note).map((s) => [s.quote_id, s.note])),
    own,
    collections: cols.map((c) => ({ id: c.id, name: c.name, about: c.about, shareId: c.share_id, items: items.filter((i) => i.collection_id === c.id).map((i) => i.quote_id) })),
  }
}

const count = async (q, table, userId) => (await q(`select count(*)::int as n from quotegen.${table} where user_id = $1`, [userId]))[0].n
const known = async (q, userId, quoteId) =>
  LIBRARY_IDS.has(quoteId) || (await q('select 1 from quotegen.own_quotes where user_id = $1 and id = $2', [userId, quoteId])).length > 0

/** Stores one checked operation. Mirrors applyOp in app/lib/library.mjs. */
async function storeOp(q, uid, op) {
  switch (op.type) {
    case 'save':
      if ((await count(q, 'saves', uid)) >= LIMITS.saved || !(await known(q, uid, op.quoteId))) return
      await q('insert into quotegen.saves (user_id, quote_id, saved_at) values ($1, $2, clock_timestamp()) on conflict do nothing', [uid, op.quoteId])
      return
    case 'unsave':
      await q('delete from quotegen.saves where user_id = $1 and quote_id = $2', [uid, op.quoteId])
      return
    case 'note':
      await q('update quotegen.saves set note = $3 where user_id = $1 and quote_id = $2', [uid, op.quoteId, op.note])
      return
    case 'own.put': {
      const has = (await q('select 1 from quotegen.own_quotes where user_id = $1 and id = $2', [uid, op.id])).length
      if (!has && (await count(q, 'own_quotes', uid)) >= LIMITS.own) return
      await q(
        `insert into quotegen.own_quotes (user_id, id, text, author, source, created_at) values ($1, $2, $3, $4, $5, clock_timestamp())
         on conflict (user_id, id) do update set text = excluded.text, author = excluded.author, source = excluded.source`,
        [uid, op.id, op.text, op.author, op.source],
      )
      return
    }
    case 'own.remove':
      await q('delete from quotegen.saves where user_id = $1 and quote_id = $2', [uid, op.id])
      await q('delete from quotegen.collection_items where user_id = $1 and quote_id = $2', [uid, op.id])
      await q('delete from quotegen.learning where user_id = $1 and quote_id = $2', [uid, op.id])
      await q('delete from quotegen.own_quotes where user_id = $1 and id = $2', [uid, op.id])
      return
    case 'col.put': {
      const has = (await q('select 1 from quotegen.collections where user_id = $1 and id = $2', [uid, op.id])).length
      if (!has && (await count(q, 'collections', uid)) >= LIMITS.collections) return
      await q(
        `insert into quotegen.collections (user_id, id, name, about, created_at) values ($1, $2, $3, $4, clock_timestamp())
         on conflict (user_id, id) do update set name = excluded.name, about = excluded.about`,
        [uid, op.id, op.name, op.about],
      )
      return
    }
    case 'col.remove':
      await q('delete from quotegen.collections where user_id = $1 and id = $2', [uid, op.id])
      return
    case 'col.add': {
      if (!(await q('select 1 from quotegen.collections where user_id = $1 and id = $2', [uid, op.id])).length) return
      if (!(await known(q, uid, op.quoteId))) return
      const [size] = await q('select count(*)::int as n, coalesce(max(position), 0)::int as last from quotegen.collection_items where user_id = $1 and collection_id = $2', [uid, op.id])
      if (size.n >= LIMITS.items) return
      await q('insert into quotegen.collection_items (user_id, collection_id, quote_id, position) values ($1, $2, $3, $4) on conflict do nothing', [uid, op.id, op.quoteId, size.last + 1])
      return
    }
    case 'col.take':
      await q('delete from quotegen.collection_items where user_id = $1 and collection_id = $2 and quote_id = $3', [uid, op.id, op.quoteId])
      return
    case 'learn.set': {
      const has = (await q('select 1 from quotegen.learning where user_id = $1 and quote_id = $2', [uid, op.quoteId])).length
      if (has && op.keep) return
      if (!has && ((await count(q, 'learning', uid)) >= LIMITS.saved || !(await known(q, uid, op.quoteId)))) return
      await q(
        `insert into quotegen.learning (user_id, quote_id, box, due) values ($1, $2, $3, $4)
         on conflict (user_id, quote_id) do update set box = excluded.box, due = excluded.due`,
        [uid, op.quoteId, op.box, op.due],
      )
      return
    }
    case 'learn.drop':
      await q('delete from quotegen.learning where user_id = $1 and quote_id = $2', [uid, op.quoteId])
      return
    case 'col.move': {
      const items = await q('select quote_id, position from quotegen.collection_items where user_id = $1 and collection_id = $2 order by position', [uid, op.id])
      const from = items.findIndex((i) => i.quote_id === op.quoteId)
      const other = items[from + op.by]
      if (from < 0 || !other) return
      const set = (quoteId, position) => q('update quotegen.collection_items set position = $4 where user_id = $1 and collection_id = $2 and quote_id = $3', [uid, op.id, quoteId, position])
      await set(op.quoteId, other.position)
      await set(other.quote_id, items[from].position)
    }
  }
}

const line = (value, max) => String(value ?? '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max)
const publicCard = (c) => ({ id: c.id, text: c.text, author: c.author, source: c.source, message: c.message, sender: c.sender, paper: c.paper, sent: new Date(c.created_at).toISOString() })

const routes = {
  'GET me': { open: true, run: async ({ me }) => ({ available: true, user: me ? publicUser(me) : null }) },

  'POST auth/register': {
    open: true,
    async run(ctx) {
      await limit(ctx.db, `register:${ctx.ip}`, 10, 60)
      const name = readName(ctx.body.name)
      const email = readEmail(ctx.body.email)
      const password = readPassword(ctx.body.password)
      const [user] = await ctx.db.query(
        'insert into quotegen.users (id, email, name, password) values ($1, $2, $3, $4) on conflict (email) do nothing returning *',
        [randomUUID(), email, name, await hashPassword(password)],
      )
      if (!user) throw new Fail(409, 'An account with that email already exists. Sign in instead.')
      await startSession(ctx, user.id)
      // Given at sign-up, so nobody has to remember to make one before they need it.
      const recoveryCode = await newRecoveryCode(ctx, user.id)
      return { user: { ...publicUser(user), hasRecoveryCode: true }, recoveryCode }
    },
  },

  'POST auth/recover': {
    open: true,
    async run(ctx) {
      const email = readEmail(ctx.body.email)
      const password = readPassword(ctx.body.password)
      await limit(ctx.db, `recover:${ctx.ip}`, 10, 60)
      await limit(ctx.db, `recover:${ctx.ip}:${email}`, 5, 15)
      // One statement, so a code cannot be used twice.
      const [user] = await ctx.db.query(
        'update quotegen.users set password = $3, recovery_hash = null where email = $1 and recovery_hash = $2 returning *',
        [email, recoveryHash(ctx.body.code), await hashPassword(password)],
      )
      if (!user) throw new Fail(401, 'That email and recovery code do not match.')
      // Whoever was signed in with the old password has to sign in again.
      await ctx.db.query('delete from quotegen.sessions where user_id = $1', [user.id])
      await ctx.db.query('delete from quotegen.rate_limits where key = $1', [`login:${email}`])
      await startSession(ctx, user.id)
      const recoveryCode = await newRecoveryCode(ctx, user.id)
      return { user: { ...publicUser(user), hasRecoveryCode: true }, recoveryCode }
    },
  },

  'POST auth/login': {
    open: true,
    async run(ctx) {
      const email = readEmail(ctx.body.email)
      await limit(ctx.db, `login:${ctx.ip}`, 30, 15)
      // The tight limit is per address and network, so a stranger cannot lock someone else out;
      // the wide one still slows guessing spread across many networks.
      await limit(ctx.db, `login:${ctx.ip}:${email}`, 8, 15)
      await limit(ctx.db, `login:${email}`, 100, 15)
      const [user] = await ctx.db.query('select * from quotegen.users where email = $1', [email])
      // The same work is done for an unknown address, so timing does not reveal which emails exist.
      const stored = user?.password ?? `s1$${'0'.repeat(32)}$${'0'.repeat(128)}`
      const ok = await checkPassword(String(ctx.body.password ?? '').slice(0, 200), stored)
      if (!user || !ok) throw new Fail(401, 'That email and password do not match.')
      await ctx.db.query('delete from quotegen.rate_limits where key = $1 or key = $2', [`login:${ctx.ip}:${email}`, `login:${email}`])
      await startSession(ctx, user.id)
      return { user: publicUser(user) }
    },
  },

  'POST auth/logout': {
    open: true,
    async run(ctx) {
      if (ctx.token) await ctx.db.query('delete from quotegen.sessions where token_hash = $1', [sha(ctx.token)])
      ctx.setCookie('', 0)
      return { ok: true }
    },
  },

  'POST account/profile': {
    async run({ db, me, body }) {
      const [user] = await db.query('update quotegen.users set name = $2 where id = $1 returning *', [me.id, readName(body.name)])
      return { user: publicUser(user) }
    },
  },

  'POST account/password': {
    async run(ctx) {
      await limit(ctx.db, `password:${ctx.me.id}`, 8, 15)
      const next = readPassword(ctx.body.next)
      if (!(await checkPassword(String(ctx.body.current ?? '').slice(0, 200), ctx.me.password))) throw new Fail(403, 'Your current password is not right.')
      await ctx.db.query('update quotegen.users set password = $2 where id = $1', [ctx.me.id, await hashPassword(next)])
      // Every other session ends; this browser gets a new one.
      await ctx.db.query('delete from quotegen.sessions where user_id = $1', [ctx.me.id])
      await startSession(ctx, ctx.me.id)
      return { ok: true }
    },
  },

  'POST account/recovery-code': {
    async run(ctx) {
      await limit(ctx.db, `password:${ctx.me.id}`, 8, 15)
      if (!(await checkPassword(String(ctx.body.password ?? '').slice(0, 200), ctx.me.password))) throw new Fail(403, 'Your password is not right.')
      return { recoveryCode: await newRecoveryCode(ctx, ctx.me.id) }
    },
  },

  'POST account/delete': {
    async run(ctx) {
      await limit(ctx.db, `password:${ctx.me.id}`, 8, 15)
      if (!(await checkPassword(String(ctx.body.password ?? '').slice(0, 200), ctx.me.password))) throw new Fail(403, 'Your password is not right.')
      await ctx.db.query('delete from quotegen.users where id = $1', [ctx.me.id])
      ctx.setCookie('', 0)
      return { ok: true }
    },
  },

  'GET library': { run: async ({ db, me }) => ({ library: await loadLibrary(db.query, me.id) }) },

  'POST library': {
    async run({ db, me, body }) {
      await limit(db, `write:${me.id}`, 600, 5)
      // Either a few live changes, or a whole library brought over from this device or a backup.
      const ops = body.merge ? operationsFrom(body.merge) : (Array.isArray(body.ops) ? body.ops.slice(0, 50).map(checkOp) : [null])
      if (ops.some((op) => !op)) throw new Fail(400, 'That change could not be read.')
      if (ops.length > 3000) throw new Fail(413, 'That library is too large to import at once.')
      const library = await db.tx(async (q) => {
        for (const op of ops) await storeOp(q, me.id, op)
        return loadLibrary(q, me.id)
      })
      return { library }
    },
  },

  'POST share': {
    async run({ db, me, body }) {
      const shareId = body.shared ? randomBytes(9).toString('base64url') : null
      const [row] = await db.query(
        `update quotegen.collections set share_id = case when $3::text is null then null else coalesce(share_id, $3) end
         where user_id = $1 and id = $2 returning share_id`,
        [me.id, String(body.id ?? ''), shareId],
      )
      if (!row) throw new Fail(404, 'That collection was not found.')
      return { shareId: row.share_id }
    },
  },

  'GET postcards': {
    run: async ({ db, me }) => ({ postcards: (await db.query('select * from quotegen.postcards where user_id = $1 order by created_at desc, id', [me.id])).map(publicCard) }),
  },

  'POST postcards': {
    async run({ db, me, body }) {
      await limit(db, `postcard:${me.id}`, 30, 60)
      const quoteId = String(body.quoteId ?? '')
      let quote = LIBRARY_IDS.get(quoteId)
      if (!quote) [quote] = await db.query('select text, author, source from quotegen.own_quotes where user_id = $1 and id = $2', [me.id, quoteId])
      if (!quote) throw new Fail(404, 'That quote was not found. Save your own quotes before sending them.')
      const paper = PAPER_KEYS.includes(body.paper) ? body.paper : PAPER_KEYS[0]
      const sender = line(body.sender, LIMITS.sender).replace(/\n/g, ' ') || me.name
      const [size] = await db.query('select count(*)::int as n from quotegen.postcards where user_id = $1', [me.id])
      if (size.n >= LIMITS.postcards) throw new Fail(409, `You can keep up to ${LIMITS.postcards} postcards. Delete an old one first.`)
      const [card] = await db.query(
        `insert into quotegen.postcards (id, user_id, text, author, source, message, sender, paper)
         values ($1, $2, $3, $4, $5, $6, $7, $8) returning *`,
        [randomBytes(12).toString('base64url'), me.id, quote.text, quote.author, quote.source, line(body.message, LIMITS.message), sender, paper],
      )
      return { postcard: publicCard(card) }
    },
  },

  'POST postcards/delete': {
    async run({ db, me, body }) {
      const [row] = await db.query('delete from quotegen.postcards where id = $1 and user_id = $2 returning id', [String(body.id ?? ''), me.id])
      if (!row) throw new Fail(404, 'That postcard was not found.')
      return { ok: true }
    },
  },

  'GET postcard': {
    open: true,
    async run({ db, query }) {
      const [card] = await db.query('select * from quotegen.postcards where id = $1', [String(query.id ?? '')])
      if (!card) throw new Fail(404, 'This postcard was taken back, or the link is wrong.')
      return { postcard: publicCard(card) }
    },
  },

  'GET shared': {
    open: true,
    async run({ db, query }) {
      const [col] = await db.query(
        `select c.user_id, c.id, c.name, c.about, u.name as owner from quotegen.collections c
         join quotegen.users u on u.id = c.user_id where c.share_id = $1`,
        [String(query.id ?? '')],
      )
      if (!col) throw new Fail(404, 'This collection is not shared any more, or the link is wrong.')
      const items = await db.query('select quote_id from quotegen.collection_items where user_id = $1 and collection_id = $2 order by position', [col.user_id, col.id])
      const own = await db.query('select id, text, author, source from quotegen.own_quotes where user_id = $1', [col.user_id])
      const quotes = items.flatMap(({ quote_id: id }) => {
        const listed = LIBRARY_IDS.get(id)
        if (listed) return [{ id, ...listed, listed: true }]
        const mine = own.find((o) => o.id === id)
        return mine ? [{ ...mine, listed: false }] : []
      })
      return { name: col.name, about: col.about, owner: col.owner, quotes }
    },
  },
}

const readCookie = (header = '') => header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? ''

export async function handle({ method, path, query = {}, headers = {}, body = {}, ip = 'local' }, db) {
  const cookies = []
  const secure = headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
  const reply = (status, data) => ({ status, data, cookie: cookies.at(-1) })
  try {
    const route = Object.hasOwn(routes, `${method} ${path}`) ? routes[`${method} ${path}`] : null
    if (!route) return reply(404, { error: 'Not found.' })
    // Another site cannot set this header on a cross-site request, which blocks request forgery.
    if (method !== 'GET' && headers['x-requested-with'] !== 'quotegen') return reply(403, { error: 'Request blocked.' })

    db ??= await getDb()
    if (!db) {
      if (path === 'me') return reply(200, { available: false, user: null })
      return reply(503, { error: 'Accounts are unavailable right now. Everything else still works, saved on this device.' })
    }

    const token = readCookie(headers.cookie)
    let me = null
    if (token) {
      ;[me = null] = await db.query('select u.* from quotegen.sessions s join quotegen.users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()', [sha(token)])
    }
    if (!route.open && !me) return reply(401, { error: 'Sign in to continue.' })

    return reply(200, await route.run({
      db, me, token, ip, query, body: body && typeof body === 'object' ? body : {},
      setCookie: (value, maxAge) => cookies.push(`${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`),
    }))
  } catch (e) {
    if (e instanceof Fail) return reply(e.status, { error: e.message })
    console.error('API error:', e.message)
    if (path === 'me') return reply(200, { available: false, user: null })
    return reply(500, { error: 'Something went wrong on our side. Please try again.' })
  }
}
