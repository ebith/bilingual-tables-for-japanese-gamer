import { Link } from 'react-router'

export function Header() {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link to="/" className="app-brand">
          対訳表
        </Link>
        <span className="app-subtitle">Bilingual Tables for Japanese Gamer</span>
      </div>
    </header>
  )
}
