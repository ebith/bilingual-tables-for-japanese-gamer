import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react'
import { PAGE_SIZE, buildSearchUrl, createSearchIndex, filterEntries, getPageCount, getPageSlice } from '../lib/search'
import type { GameData, SearchLink } from '../lib/schema'
import { Pagination } from './Pagination'

type GameTableProps = {
  game: GameData
}

type CellProps = {
  text: string
  search?: SearchLink
  gameTitle: string
}

function Cell({ text, search, gameTitle }: CellProps) {
  if (text === '') return null
  if (search === undefined) return text

  const href = buildSearchUrl(search.url, text, gameTitle)
  const label = search.name === undefined ? `「${text}」を検索` : `${search.name}で「${text}」を検索`

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
      {text}
    </a>
  )
}

export function GameTable({ game }: GameTableProps) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const deferredQuery = useDeferredValue(query)
  const searchIndex = useMemo(() => createSearchIndex(game.entries), [game.entries])
  const filteredEntries = useMemo(() => filterEntries(searchIndex, deferredQuery), [searchIndex, deferredQuery])
  const pageCount = getPageCount(filteredEntries.length)
  const pageEntries = getPageSlice(filteredEntries, page)
  const resultId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const lastPage = useRef(page)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (lastPage.current === page) return
    lastPage.current = page
    window.scrollTo({ top: 0, left: 0 })
  }, [page])

  const resultText =
    filteredEntries.length === searchIndex.length
      ? `全${searchIndex.length.toLocaleString('ja-JP')}件`
      : `全${searchIndex.length.toLocaleString('ja-JP')}件中${filteredEntries.length.toLocaleString('ja-JP')}件`

  return (
    <>
      <search className="search-area">
        <div className="search-field">
          <input
            ref={inputRef}
            type="search"
            aria-label="検索"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
            placeholder="英語・日本語で検索"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={resultId}
          />
        </div>
        <p className="result-count" id={resultId} aria-live="polite">
          {resultText}
        </p>
      </search>

      {filteredEntries.length === 0 ? (
        <output className="empty-state">該当する対訳がありません。</output>
      ) : (
        <>
          <div className="table-scroll">
            <table className="game-table">
              <caption className="visually-hidden">{game.title}の対訳表</caption>
              <thead>
                <tr>
                  <th scope="col">英語</th>
                  <th scope="col">日本語</th>
                </tr>
              </thead>
              <tbody>
                {pageEntries.map((entry, index) => (
                  <tr key={`${(page - 1) * PAGE_SIZE + index}-${entry.en}`}>
                    <td lang="en">
                      <Cell text={entry.en} search={game.search?.en} gameTitle={game.title} />
                    </td>
                    <td lang="ja">
                      <Cell text={entry.ja} search={game.search?.ja} gameTitle={game.title} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pageCount > 1 && <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />}
        </>
      )}
    </>
  )
}
