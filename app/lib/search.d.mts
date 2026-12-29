import type { Quote } from './quotes'
export function findQuotes<T extends Quote>(pool: T[], query: string): T[]
export function quoteOfTheDay<T>(pool: T[], date?: Date): T
export function dayNumber(date: Date): number
export function fold(s: string): string
export function slugify(s: string): string
export function eraOf(year: number): string
export const ERAS: string[]
export function maskWords(text: string, box: number): { word: string; hidden: boolean; hint: boolean }[]
