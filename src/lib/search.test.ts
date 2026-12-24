import { describe, expect, it } from 'vitest'
import { buildSearchUrl, createSearchIndex, filterEntries, getPageCount, getPageSlice } from './search'

const entries = createSearchIndex([
  ['Fire Amber', 'ファイアー・アンバー'],
  ['Sabre-Toothed Tiger', 'サーベルタイガー'],
  ['Potion of Healing', '治療の水薬'],
])

describe('filterEntries', () => {
  it('returns all entries for an empty query', () => {
    expect(filterEntries(entries, '   ')).toHaveLength(3)
  })

  it('matches both columns', () => {
    expect(filterEntries(entries, 'fire').map((entry) => entry.en)).toEqual(['Fire Amber'])
    expect(filterEntries(entries, '水薬').map((entry) => entry.en)).toEqual(['Potion of Healing'])
  })

  it('matches case-insensitively and normalizes width', () => {
    expect(filterEntries(entries, 'ＦＩＲＥ').map((entry) => entry.en)).toEqual(['Fire Amber'])
  })

  it('does not match across the column boundary', () => {
    expect(filterEntries(entries, 'Amberファイアー')).toHaveLength(0)
  })
})

describe('pagination helpers', () => {
  it('calculates page counts', () => {
    expect(getPageCount(20)).toBe(1)
    expect(getPageCount(21)).toBe(2)
  })

  it('returns the requested slice', () => {
    const items = Array.from({ length: 25 }, (_, index) => index)
    expect(getPageSlice(items, 1)).toEqual(items.slice(0, 20))
    expect(getPageSlice(items, 2)).toEqual(items.slice(20))
  })
})

describe('buildSearchUrl', () => {
  it('encodes the game name and query separately', () => {
    expect(buildSearchUrl('https://example.com/?q={game}%20{query}', 'Fire & Amber', 'Test Game')).toBe(
      'https://example.com/?q=Test%20Game%20Fire%20%26%20Amber',
    )
  })

  it('does not encode the rest of the URL template', () => {
    expect(buildSearchUrl('https://example.com/?q={query}&lang=ja', 'a+b', 'Game')).toBe(
      'https://example.com/?q=a%2Bb&lang=ja',
    )
  })
})
