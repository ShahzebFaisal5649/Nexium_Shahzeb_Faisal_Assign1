/**
 * The reader's library and the changes that can be made to it. The browser applies the same
 * operations the server stores, so signed-out and signed-in behaviour match.
 */
export const LIMITS = { text: 500, author: 80, source: 160, name: 60, about: 280, note: 500, saved: 1000, own: 300, collections: 50, items: 300 }

export const EMPTY = Object.freeze({ saved: [], notes: {}, own: [], collections: [] })

const clean = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '')
export const isQuoteId = (id) => typeof id === 'string' && id.length > 0 && id.length <= 80
const isOwnId = (id) => typeof id === 'string' && /^own:[\w-]{1,60}$/.test(id)
const isColId = (id) => typeof id === 'string' && /^[\w-]{1,60}$/.test(id)

/** Returns a tidy copy of an operation, or null when it is not one. */
export function checkOp(op) {
  if (!op || typeof op !== 'object') return null
  const { type, id, quoteId } = op
  switch (type) {
    case 'save':
    case 'unsave':
      return isQuoteId(quoteId) ? { type, quoteId } : null
    case 'note':
      return isQuoteId(quoteId) ? { type, quoteId, note: clean(op.note, LIMITS.note) } : null
    case 'own.put': {
      const text = clean(op.text, LIMITS.text)
      if (!isOwnId(id) || !text) return null
      return { type, id, text, author: clean(op.author, LIMITS.author) || 'Unknown', source: clean(op.source, LIMITS.source) || 'Added by you' }
    }
    case 'own.remove':
      return isOwnId(id) ? { type, id } : null
    case 'col.put': {
      const name = clean(op.name, LIMITS.name)
      return isColId(id) && name ? { type, id, name, about: clean(op.about, LIMITS.about) } : null
    }
    case 'col.remove':
      return isColId(id) ? { type, id } : null
    case 'col.add':
    case 'col.take':
      return isColId(id) && isQuoteId(quoteId) ? { type, id, quoteId } : null
    case 'col.move':
      return isColId(id) && isQuoteId(quoteId) && (op.by === 1 || op.by === -1) ? { type, id, quoteId, by: op.by } : null
    default:
      return null
  }
}

const without = (list, value) => list.filter((v) => v !== value)

/** Applies one checked operation and returns a new library. */
export function applyOp(lib, op) {
  const collection = (change) => ({ ...lib, collections: lib.collections.map((c) => (c.id === op.id ? change(c) : c)) })
  switch (op.type) {
    case 'save':
      if (lib.saved.includes(op.quoteId) || lib.saved.length >= LIMITS.saved) return lib
      return { ...lib, saved: [op.quoteId, ...lib.saved] }
    case 'unsave': {
      const notes = { ...lib.notes }
      delete notes[op.quoteId]
      return { ...lib, saved: without(lib.saved, op.quoteId), notes }
    }
    case 'note': {
      if (!lib.saved.includes(op.quoteId)) return lib
      const notes = { ...lib.notes, [op.quoteId]: op.note }
      if (!op.note) delete notes[op.quoteId]
      return { ...lib, notes }
    }
    case 'own.put': {
      const quote = { id: op.id, text: op.text, author: op.author, source: op.source }
      if (lib.own.some((q) => q.id === op.id)) return { ...lib, own: lib.own.map((q) => (q.id === op.id ? quote : q)) }
      return lib.own.length >= LIMITS.own ? lib : { ...lib, own: [quote, ...lib.own] }
    }
    case 'own.remove': {
      const next = applyOp(lib, { type: 'unsave', quoteId: op.id })
      return {
        ...next,
        own: next.own.filter((q) => q.id !== op.id),
        collections: next.collections.map((c) => ({ ...c, items: without(c.items, op.id) })),
      }
    }
    case 'col.put': {
      if (lib.collections.some((c) => c.id === op.id)) return collection((c) => ({ ...c, name: op.name, about: op.about }))
      if (lib.collections.length >= LIMITS.collections) return lib
      return { ...lib, collections: [...lib.collections, { id: op.id, name: op.name, about: op.about, shareId: null, items: [] }] }
    }
    case 'col.remove':
      return { ...lib, collections: lib.collections.filter((c) => c.id !== op.id) }
    case 'col.add':
      return collection((c) => (c.items.includes(op.quoteId) || c.items.length >= LIMITS.items ? c : { ...c, items: [...c.items, op.quoteId] }))
    case 'col.take':
      return collection((c) => ({ ...c, items: without(c.items, op.quoteId) }))
    case 'col.move':
      return collection((c) => {
        const from = c.items.indexOf(op.quoteId)
        const to = from + op.by
        if (from < 0 || to < 0 || to >= c.items.length) return c
        const items = [...c.items]
        ;[items[from], items[to]] = [items[to], items[from]]
        return { ...c, items }
      })
    default:
      return lib
  }
}

/** Reads anything that might be a stored or imported library, keeping only what is valid. */
export function operationsFrom(data) {
  const list = (v) => (Array.isArray(v) ? v : [])
  const ops = []
  for (const q of list(data?.own).slice(0, LIMITS.own).reverse()) ops.push({ type: 'own.put', ...q })
  for (const id of list(data?.saved).slice(0, LIMITS.saved).reverse()) ops.push({ type: 'save', quoteId: id })
  for (const [quoteId, note] of Object.entries(data?.notes ?? {})) ops.push({ type: 'note', quoteId, note })
  for (const c of list(data?.collections).slice(0, LIMITS.collections)) {
    ops.push({ type: 'col.put', id: c?.id, name: c?.name, about: c?.about })
    for (const quoteId of list(c?.items).slice(0, LIMITS.items)) ops.push({ type: 'col.add', id: c?.id, quoteId })
  }
  return ops.map(checkOp).filter(Boolean)
}
