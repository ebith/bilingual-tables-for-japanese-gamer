const SCHEMA_VERSION = 1 as const

export const GAME_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type SearchLink = {
  name?: string
  url: string
}

type SearchLinks = {
  en?: SearchLink
  ja?: SearchLink
}

export type GameEntry = [string, string]

export type GameData = {
  schemaVersion: typeof SCHEMA_VERSION
  title: string
  subtitle?: string
  search?: SearchLinks
  updateNote?: string
  entries: GameEntry[]
}

export type GameIndexEntry = {
  id: string
  title: string
  subtitle?: string
  updateNote?: string
  dataUrl: string
}

const topLevelKeys = new Set(['schemaVersion', 'title', 'subtitle', 'search', 'updateNote', 'entries'])
const searchLanguageKeys = ['en', 'ja'] as const
const searchLinkKeys = new Set(['name', 'url'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function invalid(id: string, message: string): never {
  throw new Error(`${id}: ${message}`)
}

function requireString(value: unknown, id: string, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') invalid(id, `${field} must be a non-empty string`)
  return value
}

function optionalString(value: unknown, id: string, field: string): string | undefined {
  if (value === undefined) return undefined
  if (typeof value !== 'string') invalid(id, `${field} must be a string`)
  return value
}

function parseSearch(value: unknown, id: string): SearchLinks | undefined {
  if (value === undefined) return undefined
  if (!isRecord(value)) invalid(id, 'search must be an object')

  for (const key of Object.keys(value)) {
    if (key !== 'en' && key !== 'ja') invalid(id, `search has an unknown key: ${key}`)
  }

  const search: SearchLinks = {}
  for (const language of searchLanguageKeys) {
    const link = value[language]
    if (link === undefined) continue
    if (!isRecord(link)) invalid(id, `search.${language} must be an object`)

    for (const key of Object.keys(link)) {
      if (!searchLinkKeys.has(key)) invalid(id, `search.${language} has an unknown key: ${key}`)
    }

    const url = requireString(link.url, id, `search.${language}.url`)
    if (!/^https?:\/\//.test(url)) invalid(id, `search.${language}.url must start with http:// or https://`)
    if (!url.includes('{query}')) invalid(id, `search.${language}.url must contain {query}`)

    const name = optionalString(link.name, id, `search.${language}.name`)
    search[language] = name === undefined ? { url } : { name, url }
  }

  return search
}

export function parseGameData(value: unknown, id: string): GameData {
  if (!GAME_ID_PATTERN.test(id)) invalid(id, 'game id must use lowercase letters, numbers, and hyphens')
  if (!isRecord(value)) invalid(id, 'game data must be an object')

  for (const key of Object.keys(value)) {
    if (!topLevelKeys.has(key)) invalid(id, `unknown top-level key: ${key}`)
  }

  if (value.schemaVersion !== SCHEMA_VERSION) invalid(id, `schemaVersion must be ${SCHEMA_VERSION}`)

  const title = requireString(value.title, id, 'title')
  const subtitle = optionalString(value.subtitle, id, 'subtitle')
  const search = parseSearch(value.search, id)
  const updateNote = optionalString(value.updateNote, id, 'updateNote')

  if (!Array.isArray(value.entries) || value.entries.length === 0) {
    invalid(id, 'entries must be a non-empty array')
  }

  const entries: GameEntry[] = value.entries.map((entry, index) => {
    if (!Array.isArray(entry) || entry.length !== 2) {
      invalid(id, `entries[${index}] must be a two-element array`)
    }
    if (typeof entry[0] !== 'string' || typeof entry[1] !== 'string') {
      invalid(id, `entries[${index}] must contain two strings`)
    }
    return [entry[0], entry[1]]
  })

  return {
    schemaVersion: SCHEMA_VERSION,
    title,
    ...(subtitle === undefined ? {} : { subtitle }),
    ...(search === undefined ? {} : { search }),
    ...(updateNote === undefined ? {} : { updateNote }),
    entries,
  }
}
