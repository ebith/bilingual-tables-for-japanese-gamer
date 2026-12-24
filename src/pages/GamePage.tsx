import { useParams } from 'react-router'
import { Footer } from '../components/Footer'
import { GameTable } from '../components/GameTable'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { useGame } from '../lib/useData'

export function GamePage() {
  const { id } = useParams()
  const state = useGame(id)

  const current =
    state.status === 'success'
      ? { title: state.game.title, subtitle: state.game.subtitle }
      : state.status === 'loading' && state.entry !== undefined
        ? { title: state.entry.title, subtitle: state.entry.subtitle }
        : undefined

  const pageTitle =
    current !== undefined
      ? `${current.title}${current.subtitle === undefined ? '' : ` (${current.subtitle})`} 対訳表`
      : state.status === 'not-found'
        ? 'ゲームが見つかりません | 対訳表'
        : state.status === 'error'
          ? '読み込みエラー | 対訳表'
          : '対訳表'

  const updateNote =
    state.status === 'success'
      ? state.game.updateNote
      : state.status === 'loading'
        ? state.entry?.updateNote
        : undefined

  useDocumentTitle(pageTitle)

  return (
    <div className="page">
      <div className="page-content">
        {state.status === 'loading' && <output className="status-message">読み込み中…</output>}

        {state.status === 'not-found' && (
          <>
            <h1>ゲームが見つかりません</h1>
            <p>指定されたゲームの対訳表はありません。</p>
          </>
        )}

        {state.status === 'error' && (
          <>
            <h1>読み込みエラー</h1>
            <p>対訳データを読み込めませんでした。時間をおいて再度お試しください。</p>
          </>
        )}

        {state.status === 'success' && <GameTable game={state.game} />}
      </div>
      <Footer updateNote={updateNote} />
    </div>
  )
}
