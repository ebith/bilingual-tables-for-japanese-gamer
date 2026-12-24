import { Link } from 'react-router'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { useIndex } from '../lib/useData'

export function HomePage() {
  const state = useIndex()
  useDocumentTitle('対訳表 | Bilingual Tables for Japanese Gamer')

  return (
    <>
      <Header />
      <div className="page">
        <div className="page-content">
          <h1>ゲーム一覧</h1>

          {state.status === 'loading' && <output className="status-message">読み込み中…</output>}

          {state.status === 'error' && (
            <p role="alert" className="status-message">
              ゲーム一覧を読み込めませんでした。
            </p>
          )}

          {state.status === 'success' &&
            (state.games.length === 0 ? (
              <p className="status-message">収録されているゲームがありません。</p>
            ) : (
              <ul className="game-list">
                {state.games.map((game) => (
                  <li key={game.id}>
                    <Link
                      to={`/${game.id}`}
                      aria-label={game.subtitle === undefined ? game.title : `${game.title} (${game.subtitle})`}
                    >
                      <span className="game-title">{game.title}</span>
                      {game.subtitle !== undefined && <span className="game-subtitle"> ({game.subtitle})</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
        </div>
        <Footer />
      </div>
    </>
  )
}
