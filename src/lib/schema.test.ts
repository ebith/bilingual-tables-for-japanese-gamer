import { describe, expect, it } from 'vitest'
import { parseGameData } from './schema'

const validGame = {
  schemaVersion: 1,
  title: 'テストゲーム',
  subtitle: '有志翻訳A',
  search: {
    en: { name: 'Test Wiki', url: 'https://example.com/search?q={game}%20{query}' },
    ja: { url: 'https://example.com/ja?q={query}' },
  },
  updateNote: '2026-01-01',
  entries: [
    ['Sword', '剣'],
    ['', '未翻訳'],
  ],
}

describe('parseGameData', () => {
  it('accepts valid game data, including empty cells', () => {
    const game = parseGameData(validGame, 'test-game')
    expect(game.title).toBe('テストゲーム')
    expect(game.subtitle).toBe('有志翻訳A')
    expect(game.entries).toEqual(validGame.entries)
  })

  it('accepts data without optional fields', () => {
    const game = parseGameData(
      {
        schemaVersion: 1,
        title: 'テスト',
        entries: [['A', 'あ']],
      },
      'test',
    )
    expect(game.search).toBeUndefined()
    expect(game.updateNote).toBeUndefined()
    expect(game.subtitle).toBeUndefined()
  })

  it('rejects a missing title', () => {
    expect(() => parseGameData({ ...validGame, title: '' }, 'test-game')).toThrow('title')
  })

  it('rejects an unknown top-level key', () => {
    expect(() => parseGameData({ ...validGame, extra: true }, 'test-game')).toThrow('unknown top-level key')
  })

  it('rejects an unsupported schema version', () => {
    expect(() => parseGameData({ ...validGame, schemaVersion: 2 }, 'test-game')).toThrow('schemaVersion')
  })

  it('rejects a search URL without {query}', () => {
    expect(() =>
      parseGameData(
        {
          ...validGame,
          search: { en: { url: 'https://example.com/search' } },
        },
        'test-game',
      ),
    ).toThrow('{query}')
  })

  it('rejects malformed entries', () => {
    expect(() => parseGameData({ ...validGame, entries: [['only one']] }, 'test-game')).toThrow('entries[0]')
    expect(() => parseGameData({ ...validGame, entries: [] }, 'test-game')).toThrow('non-empty')
  })

  it('rejects an invalid game id', () => {
    expect(() => parseGameData(validGame, 'Test Game')).toThrow('game id')
  })
})
