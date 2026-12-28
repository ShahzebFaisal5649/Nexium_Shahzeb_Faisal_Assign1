'use client'
import { useCallback, useSyncExternalStore } from 'react'
import type { Quote } from './quotes'

/** Saved quotes and the reader's own quotes live in this browser only. */
const KEY = 'quotegen:v2'
export interface Library { saved: string[]; own: Quote[] }
const EMPTY: Library = { saved: [], own: [] }

let cache: Library | null = null
const listeners = new Set<() => void>()

function read(): Library {
  if (cache) return cache
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    cache = data && Array.isArray(data.saved) && Array.isArray(data.own) ? data : EMPTY
  } catch {
    cache = EMPTY
  }
  return cache!
}

function write(next: Library) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage blocked or full: the change still lasts until the page is closed.
  }
  listeners.forEach((l) => l())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useLibrary() {
  const library = useSyncExternalStore(subscribe, read, () => EMPTY)
  const toggle = useCallback((id: string) => {
    const now = read()
    write({ ...now, saved: now.saved.includes(id) ? now.saved.filter((s) => s !== id) : [id, ...now.saved] })
  }, [])
  const add = useCallback((text: string, author: string) => {
    const now = read()
    const quote: Quote = { id: `own:${Date.now()}`, topic: 'yours', text, author: author || 'Unknown', source: 'Added by you' }
    write({ saved: [quote.id, ...now.saved], own: [quote, ...now.own] })
  }, [])
  const remove = useCallback((id: string) => {
    const now = read()
    write({ saved: now.saved.filter((s) => s !== id), own: now.own.filter((q) => q.id !== id) })
  }, [])
  return { library, toggle, add, remove }
}
