import { Link } from 'react-router-dom'

export function SettingsPage() {
  return (
    <main className="page">
      <h1 className="page-title">設定</h1>
      <section className="section">
        <h2>開発用</h2>
        <p className="muted">iPhone 実機での動作確認（V-01〜V-05）に使うページです。</p>
        <Link to="/lab" className="btn btn--block">
          実機検証ページを開く
        </Link>
      </section>
      <p className="muted">バージョン {__APP_VERSION__}</p>
    </main>
  )
}
