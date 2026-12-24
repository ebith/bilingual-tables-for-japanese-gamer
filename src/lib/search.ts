import type { GameEntry } from './schema'

export const PAGE_SIZE = 20

type SearchableEntry = {
  en: string
  ja: string
  haystack: string
}

function normalizeForSearch(value: string): string {
  return value.normalize('NFKC').toLowerCase()
}

export function createSearchIndex(entries: GameEntry[]): SearchableEntry[] {
  return entries.map(([en, ja]) => ({
    en,
    ja,
    haystack: normalizeForSearch(`${en}\u0000${ja}`),
  }))
}

export function filterEntries(entries: SearchableEntry[], query: string): SearchableEntry[] {
  const normalizedQuery = normalizeForSearch(query.trim())
  if (normalizedQuery === '') return entries
  return entries.filter((entry) => entry.haystack.includes(normalizedQuery))
}

export function getPageCount(total: number): number {
  return Math.ceil(total / PAGE_SIZE)
}

export function getPageSlice<T>(items: T[], page: number): T[] {
  const start = (page - 1) * PAGE_SIZE
  return items.slice(start, start + PAGE_SIZE)
}

export function buildSearchUrl(template: string, query: string, gameName: string): string {
  return template.replaceAll('{game}', encodeURIComponent(gameName)).replaceAll('{query}', encodeURIComponent(query))
}
