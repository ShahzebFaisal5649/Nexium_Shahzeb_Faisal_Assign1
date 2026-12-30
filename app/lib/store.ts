'use client'
import { useSyncExternalStore } from 'react'
import { EMPTY, applyOp, checkOp, operationsFrom, type Library, type Op } from './library.mjs'
import { QUOTES, type Quote } from './quotes'
import { toast } from './toast'

export type { Library }
export interface User { name: string; email: string; since: string; hasRecoveryCode?: boolean }
export interface Postcard { id: string; text: string; author: string; source: string; message: string; sender: string; paper: string; sent: string }
export interface State {
  ready: boolean
  accounts: 'checking' | 'ready' | 'unavailable'
  user: User | null
  library: Library
  recent: string[]
}

/** Signed out, the library lives in this browser. Signed in, the server holds it. */
const KEY = 'quotegen:v2'
const RECENT = 'quotegen:recent'
const SERVER: State = { ready: false, accounts: 'checking', user: null, library: EMPTY, recent: [] }

let state = SERVER
let started = false
let queue: Promise<unknown> = Promise.resolve()
// Changes made while the account is still loading, replayed once it is known where they belong.
let early: Op[] = []
const listeners = new Set<() => void>()

function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

function readJson(key: string) {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}
function writeJson(key: string, value: unknown) {
  // Storage blocked or full: the change still lasts until the page is closed.
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}

const readDevice = (): Library => operationsFrom(readJson(KEY)).reduce(applyOp, EMPTY)

export async function api<T = Record<string, unknown>>(path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/${path}`, body === undefined
      ? { cache: 'no-store' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'quotegen' }, body: JSON.stringify(body) })
  } catch {
    throw new Error('No connection. Check your network and try again.')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(data.error || 'That did not work. Please try again.'), { status: response.status })
  return data as T
}

async function start() {
  if (started) return
  started = true
  const recent = readJson(RECENT)
  set({ library: readDevice(), recent: Array.isArray(recent) ? recent.filter((r) => typeof r === 'string') : [] })
  window.addEventListener('storage', (e) => { if (e.key === KEY && !state.user) set({ library: readDevice() }) })
  try {
    const me = await api<{ available: boolean; user: User | null }>('me')
    if (me.user) {
      const { library } = await api<{ library: Library }>('library')
      set({ ready: true, accounts: 'ready', user: me.user, library })
    } else set({ ready: true, accounts: me.available ? 'ready' : 'unavailable' })
  } catch {
    set({ ready: true, accounts: 'unavailable' })
  }
  early.splice(0).forEach(dispatch)
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  void start()
  return () => { listeners.delete(listener) }
}

export const useStore = () => useSyncExternalStore(subscribe, () => state, () => SERVER)

export function dispatch(raw: Op) {
  const op = checkOp(raw)
  if (!op) return
  const library = applyOp(state.library, op)
  set({ library })
  if (!state.ready) return void early.push(op)
  if (!state.user) return writeJson(KEY, library)
  // Changes are sent one at a time, in the order they were made.
  queue = queue.then(() => api('library', { ops: [op] })).catch(async (e) => {
    toast(e.status === 401 ? 'You were signed out. Sign in to keep saving to your account.' : `Not saved: ${e.message}`)
    if (e.status === 401) set({ user: null, library: readDevice() })
    else await api<{ library: Library }>('library').then((r) => set({ library: r.library })).catch(() => {})
  })
}

/** Waits for pending changes, for actions that need the server to be up to date. */
export const settled = () => queue

export async function merge(data: unknown) {
  if (state.user) {
    const { library } = await api<{ library: Library }>('library', { merge: data })
    set({ library })
  } else {
    const library = operationsFrom(data).reduce(applyOp, state.library)
    set({ library })
    writeJson(KEY, library)
  }
}

export async function signIn(mode: 'login' | 'register' | 'recover', fields: Record<string, string>) {
  const { user, recoveryCode } = await api<{ user: User; recoveryCode?: string }>(`auth/${mode}`, fields)
  const device = readDevice()
  const carried = device.saved.length + device.own.length + device.collections.length + Object.keys(device.learning).length
  let { library } = await api<{ library: Library }>('library')
  if (carried) {
    library = (await api<{ library: Library }>('library', { merge: device })).library
    try { localStorage.removeItem(KEY) } catch {}
    toast('What you saved on this device is now in your account.')
  }
  set({ user, library })
  return recoveryCode
}

export async function signOut() {
  await queue
  await api('auth/logout', {})
  set({ user: null, library: readDevice() })
}

export function accountRemoved() {
  set({ user: null, library: readDevice() })
}
export const renameUser = (user: User) => set({ user })
export function setShare(id: string, shareId: string | null) {
  set({ library: { ...state.library, collections: state.library.collections.map((c) => (c.id === id ? { ...c, shareId } : c)) } })
}

export function markRead(slug: string) {
  void start()
  const recent = [slug, ...state.recent.filter((s) => s !== slug)].slice(0, 30)
  writeJson(RECENT, recent)
  set({ recent })
}
export function clearRecent() {
  writeJson(RECENT, [])
  set({ recent: [] })
}

export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`)

/** Every quote this reader can see: the library and their own. */
export const allQuotes = (library: Library): Quote[] => [...library.own, ...QUOTES]
