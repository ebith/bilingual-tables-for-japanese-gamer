import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { PAGE_SIZE, buildSearchUrl, createSearchIndex, filterEntries, getPageCount, getPageSlice } from '../lib/search'
import type { GameData } from '../lib/schema'
import { Pagination } from './Pagination'

type GameTableProps = {
  game: GameData
}

type CellProps = {
  text: string
  searchUrl?: string
  title: string
}

function Cell({ text, searchUrl, title }: CellProps) {
  if (text === '') return null
  if (searchUrl === undefined) return text

  const href = buildSearchUrl(searchUrl, text, title)

  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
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
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
            placeholder="英語・日本語で検索"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <p className="result-count">{resultText}</p>
      </search>

      {filteredEntries.length === 0 ? (
        <p className="empty-state">該当する対訳がありません。</p>
      ) : (
        <>
          <div className="table-scroll">
            <table className="game-table">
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
                      <Cell text={entry.en} searchUrl={game.searchUrl} title={game.title} />
                    </td>
                    <td lang="ja">
                      <Cell text={entry.ja} title={game.title} />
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
