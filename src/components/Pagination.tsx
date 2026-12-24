type PaginationProps = {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, pageCount, onPageChange }: PaginationProps) {
  return (
    <nav className="pagination" aria-label="ページ送り">
      <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
        前へ
      </button>
      <span className="pagination-status">
        {page} / {pageCount}
      </span>
      <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount}>
        次へ
      </button>
    </nav>
  )
}
