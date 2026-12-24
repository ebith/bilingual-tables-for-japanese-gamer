import { useEffect, useState } from 'react'
import { loadGame, loadIndex } from './data'
import type { GameData, GameIndexEntry } from './schema'

type IndexState = { status: 'loading' } | { status: 'success'; games: GameIndexEntry[] } | { status: 'error' }

type GameState =
  | { status: 'loading'; entry?: GameIndexEntry }
  | { status: 'not-found' }
  | { status: 'success'; entry: GameIndexEntry; game: GameData }
  | { status: 'error' }

export function useIndex(): IndexState {
  const [state, setState] = useState<IndexState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false

    loadIndex()
      .then((games) => {
        if (!cancelled) setState({ status: 'success', games })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' })
      })

    return () => {
      cancelled = true
    }
  }, [])

  return state
}

export function useGame(id: string | undefined): GameState {
  const [state, setState] = useState<GameState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false

    async function load() {
      const games = await loadIndex()
      const entry = games.find((game) => game.id === id)
      if (entry === undefined) {
        if (!cancelled) setState({ status: 'not-found' })
        return
      }

      if (!cancelled) setState({ status: 'loading', entry })
      const game = await loadGame(entry)
      if (!cancelled) setState({ status: 'success', entry, game })
    }

    load().catch(() => {
      if (!cancelled) setState({ status: 'error' })
    })

    return () => {
      cancelled = true
    }
  }, [id])

  return state
}
