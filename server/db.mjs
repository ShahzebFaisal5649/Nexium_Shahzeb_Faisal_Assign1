// DATABASE_URL (or POSTGRES_URL) in production; an embedded PGlite for local work and tests.
import { TABLES, VERSION } from './schema.mjs'

async function connectPg(url) {
  const { default: pg } = await import('pg')
  const local = /@(localhost|127\.0\.0\.1)/.test(url)
  const pool = new pg.Pool({ connectionString: url, max: 3, ssl: local || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: true } })
  const wrap = (c) => async (sql, params = []) => (await c.query(sql, params)).rows
  return {
    query: wrap(pool),
    async tx(fn) {
      const client = await pool.connect()
      try {
        await client.query('begin')
        const out = await fn(wrap(client))
        await client.query('commit')
        return out
      } catch (e) {
        await client.query('rollback')
        throw e
      } finally {
        client.release()
      }
    },
    close: () => pool.end(),
  }
}

export async function connectPglite(dir) {
  // The name is built at run time so the production bundle never includes PGlite.
  const name = ['@electric-sql', 'pglite'].join('/')
  const { PGlite } = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ name)
  const db = new PGlite(dir)
  const wrap = (c) => async (sql, params = []) => (await c.query(sql, params)).rows
  return { query: wrap(db), tx: (fn) => db.transaction((t) => fn(wrap(t))), close: () => db.close() }
}

/** Safe on every cold start: normally one query, and an advisory lock stops two instances racing. */
export async function migrate(db) {
  const [found] = await db.query(`select to_regclass('quotegen.meta') is not null as ok`)
  if (found.ok) {
    const [row] = await db.query('select version from quotegen.meta where id = 1')
    if (row?.version >= VERSION) return db
  }
  await db.tx(async (q) => {
    await q('select pg_advisory_xact_lock(58214031)')
    await q('create schema if not exists quotegen')
    for (const statement of TABLES) await q(statement)
    await q('insert into quotegen.meta (id, version) values (1, $1) on conflict (id) do update set version = excluded.version', [VERSION])
  })
  return db
}

/** Returns null when accounts cannot work (production without a database). */
export function getDb() {
  globalThis.__quotegenDb ??= (async () => {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
    if (url) return migrate(await connectPg(url))
    // QUOTEGEN_LOCAL_DB lets a production build run against PGlite on this computer only.
    if (process.env.VERCEL || (process.env.NODE_ENV === 'production' && !process.env.QUOTEGEN_LOCAL_DB)) return null
    return migrate(await connectPglite(process.env.PGLITE_DIR))
  })().catch((e) => {
    globalThis.__quotegenDb = undefined
    throw e
  })
  return globalThis.__quotegenDb
}
