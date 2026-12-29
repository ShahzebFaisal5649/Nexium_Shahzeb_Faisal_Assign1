import { handle } from '../../../server/app.mjs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_BODY = 1_500_000

async function serve(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const url = new URL(request.url)
  let body: unknown = {}
  if (request.method !== 'GET') {
    const raw = await request.text()
    if (raw.length > MAX_BODY) return Response.json({ error: 'That upload is too large.' }, { status: 413 })
    try { body = raw ? JSON.parse(raw) : {} } catch {}
  }
  const headers = Object.fromEntries(request.headers)
  const out = await handle({
    method: request.method,
    path: (await context.params).path.join('/'),
    query: Object.fromEntries(url.searchParams),
    headers: { ...headers, 'x-forwarded-proto': headers['x-forwarded-proto'] ?? url.protocol.slice(0, -1) },
    body,
    ip: (headers['x-real-ip'] || headers['x-forwarded-for'] || 'local').split(',')[0].trim(),
  })
  const response = Response.json(out.data, { status: out.status, headers: { 'Cache-Control': 'no-store' } })
  if (out.cookie) response.headers.set('Set-Cookie', out.cookie)
  return response
}

export { serve as GET, serve as POST }
