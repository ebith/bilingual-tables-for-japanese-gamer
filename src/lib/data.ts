import type { GameData, GameIndexEntry } from './schema'

let indexPromise: Promise<GameIndexEntry[]> | undefined
const gameCache = new Map<string, Promise<GameData>>()

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) throw new Error(`Failed to load ${url}: HTTP ${response.status}`)
  return (await response.json()) as T
}

export function loadIndex(): Promise<GameIndexEntry[]> {
  if (indexPromise === undefined) {
    indexPromise = fetchJson<GameIndexEntry[]>('/data/index.json', { cache: 'no-cache' }).catch((error) => {
      indexPromise = undefined
      throw error
    })
  }
  return indexPromise
}

export function loadGame(entry: GameIndexEntry): Promise<GameData> {
  const cached = gameCache.get(entry.dataUrl)
  if (cached !== undefined) return cached

  const promise = fetchJson<GameData>(entry.dataUrl).catch((error) => {
    gameCache.delete(entry.dataUrl)
    throw error
  })
  gameCache.set(entry.dataUrl, promise)
  return promise
}

export function resetDataCache(): void {
  indexPromise = undefined
  gameCache.clear()
}
