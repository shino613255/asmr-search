import { Link } from 'react-router-dom'

export function SettingsPage() {
  return (
    <main className="page">
      <h1 className="page-title">設定</h1>
      <section className="section">
        <h2>開発用</h2>
        <p className="muted">DLsite と YouTube の開き方を比べるページです。</p>
        <Link to="/lab" className="btn btn--block">
          開き方の比較ページを開く
        </Link>
      </section>
      <p className="muted">バージョン {__APP_VERSION__}</p>
    </main>
  )
}
