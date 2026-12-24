type FooterProps = {
  updateNote?: string
}

export function Footer({ updateNote }: FooterProps) {
  return (
    <footer className="app-footer">
      <span>{updateNote}</span>
      <span>
        連絡先:{' '}
        <a
          href="https://github.com/ebith/bilingual-tables-for-japanese-gamer"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        {', '}
        <a href="https://x.com/ebith" target="_blank" rel="noopener noreferrer">
          X
        </a>
      </span>
    </footer>
  )
}
