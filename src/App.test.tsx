import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from './App'
import { resetDataCache } from './lib/data'

const game = {
  schemaVersion: 1,
  title: 'Test Game',
  subtitle: 'Fan Translation A',
  updateNote: '2026-01-01',
  entries: [['Sword', '剣']],
}

const index = [
  {
    id: 'test-game',
    title: 'Test Game',
    subtitle: 'Fan Translation A',
    updateNote: '2026-01-01',
    dataUrl: '/data/games/test-game.abc123.json',
  },
]

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockFetch() {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const url = String(input)
    if (url === '/data/index.json') return jsonResponse(index)
    if (url === '/data/games/test-game.abc123.json') return jsonResponse(game)
    return new Response('Not found', { status: 404 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(<RouterProvider router={router} />)
}

describe('App routes', () => {
  beforeEach(() => {
    resetDataCache()
    document.title = ''
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    resetDataCache()
  })

  it('lists games and navigates to a game table', async () => {
    mockFetch()
    const user = userEvent.setup()
    renderAt('/')

    const gameLink = await screen.findByRole('link', { name: 'Test Game (Fan Translation A)' })
    await user.click(gameLink)

    expect(await screen.findByRole('searchbox', { name: '検索' })).toBeInTheDocument()
    expect(screen.getByText('2026-01-01')).toBeInTheDocument()
    expect(document.title).toBe('Test Game (Fan Translation A) 対訳表')
  })

  it('shows a not-found page for an unknown game id', async () => {
    mockFetch()
    renderAt('/does-not-exist')

    expect(await screen.findByRole('heading', { name: 'ゲームが見つかりません' })).toBeInTheDocument()
    expect(document.title).toBe('ゲームが見つかりません | 対訳表')
  })

  it('shows a not-found page for an unknown path', async () => {
    renderAt('/foo/bar')

    expect(await screen.findByRole('heading', { name: 'ページが見つかりません' })).toBeInTheDocument()
    expect(document.title).toBe('ページが見つかりません | 対訳表')
  })

  it('shows an error when the index cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () => new Response('Unavailable', { status: 503 })),
    )
    renderAt('/')

    expect(await screen.findByRole('alert')).toHaveTextContent('ゲーム一覧を読み込めませんでした。')
  })

  it('shows an error when the game data cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async (input) =>
        String(input) === '/data/index.json' ? jsonResponse(index) : new Response('Unavailable', { status: 503 }),
      ),
    )
    renderAt('/test-game')

    expect(await screen.findByRole('heading', { name: '読み込みエラー' })).toBeInTheDocument()
    expect(document.title).toBe('読み込みエラー | 対訳表')
  })
})
