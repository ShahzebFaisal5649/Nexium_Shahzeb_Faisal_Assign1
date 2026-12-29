import type { Quote } from './quotes'
export interface Collection { id: string; name: string; about: string; shareId: string | null; items: string[] }
export interface Learning { box: number; due: number }
export interface Library { saved: string[]; notes: Record<string, string>; own: Quote[]; collections: Collection[]; learning: Record<string, Learning> }
export type Op =
  | { type: 'save' | 'unsave'; quoteId: string }
  | { type: 'note'; quoteId: string; note: string }
  | { type: 'own.put'; id: string; text: string; author: string; source: string }
  | { type: 'own.remove' | 'col.remove'; id: string }
  | { type: 'col.put'; id: string; name: string; about: string }
  | { type: 'col.add' | 'col.take'; id: string; quoteId: string }
  | { type: 'col.move'; id: string; quoteId: string; by: 1 | -1 }
  | { type: 'learn.set'; quoteId: string; box: number; due: number }
  | { type: 'learn.drop'; quoteId: string }
export const LIMITS: Record<'text' | 'author' | 'source' | 'name' | 'about' | 'note' | 'message' | 'sender' | 'postcards' | 'saved' | 'own' | 'collections' | 'items', number>
export const EMPTY: Library
export const INTERVALS: number[]
export const PAPER_KEYS: string[]
export function review(entry: Learning | undefined, recalled: boolean, today: number): Learning
export function checkOp(op: unknown): Op | null
export function applyOp(lib: Library, op: Op): Library
export function operationsFrom(data: unknown): Op[]
