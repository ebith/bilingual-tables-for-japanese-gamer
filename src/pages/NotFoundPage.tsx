import { Link } from 'react-router'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('ページが見つかりません | 対訳表')

  return (
    <>
      <Header />
      <div className="page">
        <div className="page-content">
          <h1>ページが見つかりません</h1>
          <p>URLが正しくないか、ページが削除された可能性があります。</p>
          <p className="back-link">
            <Link to="/">ゲーム一覧へ</Link>
          </p>
        </div>
        <Footer />
      </div>
    </>
  )
}
