// 開き方の比較ページ（設計書 第11章 V-01 / V-02 の最終確認用）
// 実機検証で候補を絞り込んだ結果、残った開き方だけを並べている。
// 本番で使う開き方（window.open / URL スキーム）と同じ方法で開く。
// 開き方が決まったら、このページは削除する。

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { openInBrowser } from '../domain/open'
import './LabPage.css'

const SAMPLE_VIDEO_ID = 'jNQXAC9IVRw'

// 以前の検証ページの記録を消す
localStorage.removeItem('asmr-search-lab-log')

interface Choice {
  key: string
  title: string
  description: string
  open: (rj: string) => void
}

const DLSITE_CHOICES: Choice[] = [
  {
    key: 'A',
    title: 'A：作品ページを開く',
    description: 'DLsite の作品ページ（説明・画像のページ）が開きます。',
    open: (rj) => openInBrowser(`https://www.dlsite.com/maniax/work/=/product_id/${rj}.html`),
  },
  {
    key: 'B',
    title: 'B：DLsite Play で作品を開く',
    description: 'ブラウザ版の DLsite Play で、その作品が開きます（ログインが必要）。',
    open: (rj) => openInBrowser(`https://play.dlsite.com/work/${rj}`),
  },
  {
    key: 'C',
    title: 'C：DLsite Sound アプリを開く',
    description: 'アプリのホームが開きます。作品は自分で選びます。',
    open: () => {
      window.location.href = 'dlsitesound://'
    },
  },
]

export function LabPage() {
  const [input, setInput] = useState('')
  // 作品番号そのもの、または作品ページの URL から RJ01234567 のような番号を取り出す
  const rj = input.toUpperCase().match(/[A-Z]{2}\d{6,8}/)?.[0] ?? ''

  return (
    <main className="page lab">
      <Link to="/settings" className="lab-back">
        ‹ 設定
      </Link>
      <h1 className="page-title">開き方の比較</h1>

      <section className="section">
        <h2>DLsite の作品の開き方</h2>
        <p className="muted">
          DLsite Sound で作品を直接開く方法は見つかりませんでした。下の3つを試して、カードをタップしたときにどれで開いてほしいか選んでください。
        </p>
        <label className="lab-label">
          作品番号（RJ…）または作品ページの URL
          <input
            className="input"
            value={input}
            placeholder="RJ01234567"
            autoCapitalize="none"
            autoCorrect="off"
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        {rj ? <p className="muted">作品番号：{rj}</p> : <p className="muted">作品番号を入れるとボタンが押せます。</p>}
        {DLSITE_CHOICES.map((c) => (
          <button key={c.key} className="btn btn--block lab-btn" disabled={!rj} onClick={() => c.open(rj)}>
            <span className="lab-btn-title">{c.title}</span>
            <span className="lab-btn-desc">{c.description}</span>
          </button>
        ))}
      </section>

      <section className="section">
        <h2>YouTube の開き方</h2>
        <p className="muted">
          本番で使う予定の方法（https の URL を開く）です。押して YouTube アプリが開けば OK です。
        </p>
        <button
          className="btn btn--block lab-btn"
          onClick={() => openInBrowser(`https://www.youtube.com/watch?v=${SAMPLE_VIDEO_ID}`)}
        >
          <span className="lab-btn-title">YouTube で開く</span>
          <span className="lab-btn-desc">テスト用の動画（Me at the zoo）</span>
        </button>
      </section>
    </main>
  )
}
