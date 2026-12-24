import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { GameData } from '../lib/schema'
import { GameTable } from './GameTable'

const game: GameData = {
  schemaVersion: 1,
  title: 'Test Game',
  search: {
    en: {
      name: 'Test Wiki',
      url: 'https://example.com/?q={game}%20{query}',
    },
  },
  entries: Array.from({ length: 25 }, (_, index) => [`Entry ${index}`, `項目 ${index}`]),
}

describe('GameTable', () => {
  it('focuses the search field when opened', () => {
    render(<GameTable game={game} />)

    expect(screen.getByRole('searchbox', { name: '検索' })).toHaveFocus()
  })

  it('shows 20 entries per page and moves between pages', async () => {
    const user = userEvent.setup()
    render(<GameTable game={game} />)

    expect(screen.getAllByRole('row')).toHaveLength(21)
    expect(screen.getByText('Entry 19')).toBeInTheDocument()
    expect(screen.queryByText('Entry 20')).not.toBeInTheDocument()
    expect(screen.getByText('1 / 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '次へ' }))

    expect(screen.getByText('Entry 20')).toBeInTheDocument()
    expect(screen.getByText('2 / 2')).toBeInTheDocument()
  })

  it('scrolls to the top when the page changes', async () => {
    const user = userEvent.setup()
    const scrollTo = vi.spyOn(window, 'scrollTo')
    render(<GameTable game={game} />)

    await user.click(screen.getByRole('button', { name: '次へ' }))

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0 })
  })

  it('filters both columns and resets to the first page', async () => {
    const user = userEvent.setup()
    render(<GameTable game={game} />)

    await user.click(screen.getByRole('button', { name: '次へ' }))
    await user.type(screen.getByRole('searchbox', { name: '検索' }), 'Entry 24')

    await waitFor(() => {
      expect(screen.getByText('Entry 24')).toBeInTheDocument()
    })

    expect(screen.getByText('全25件中1件')).toBeInTheDocument()
    expect(screen.queryByText('1 / 2')).not.toBeInTheDocument()
  })

  it('links the configured column to a search URL', () => {
    render(<GameTable game={game} />)

    const link = screen.getByRole('link', { name: 'Test Wikiで「Entry 0」を検索' })
    expect(link).toHaveAttribute('href', 'https://example.com/?q=Test%20Game%20Entry%200')
    expect(link).toHaveAttribute('target', '_blank')
    expect(screen.queryByRole('link', { name: '項目 0' })).not.toBeInTheDocument()
  })

  it('does not link empty cells', () => {
    const gameWithEmptyCells: GameData = {
      schemaVersion: 1,
      title: 'Test Game',
      search: {
        en: { name: 'Test Wiki', url: 'https://example.com/?q={query}' },
        ja: { name: 'Test Wiki', url: 'https://example.com/?q={query}' },
      },
      entries: [['', '日本語']],
    }

    render(<GameTable game={gameWithEmptyCells} />)

    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Test Wikiで「日本語」を検索' })).toBeInTheDocument()
  })

  it('shows an empty state when nothing matches', async () => {
    const user = userEvent.setup()
    render(<GameTable game={game} />)

    await user.type(screen.getByRole('searchbox', { name: '検索' }), 'not found')

    await waitFor(() => {
      expect(screen.getByText('該当する対訳がありません。')).toBeInTheDocument()
    })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
