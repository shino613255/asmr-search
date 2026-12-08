// 実機検証ページ（設計書 第11章 V-01〜V-05）
// 本番機能ではない。検証が終わったら削除するか、設定画面から隠す。

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { blurredWithin, isStandalone, openInBrowser, tryOpenUrl } from '../domain/open'
import { fetchYoutubeThumbnail, resizeImage, youtubeThumbnailUrl } from '../domain/image'
import './LabPage.css'

type Manual = 'work' | 'app' | 'dialog' | 'browser' | 'nothing' | 'error'

interface LogEntry {
  id: string
  at: string
  test: string
  label: string
  url: string
  auto: string
  manual?: Manual
}

const MANUAL_LABELS: Record<Manual, string> = {
  work: '作品の画面が開いた',
  app: 'アプリが開いた',
  dialog: '確認が出てから開いた',
  browser: 'ブラウザが開いた',
  nothing: '何も起きない',
  error: 'エラーが出た',
}

const LOG_KEY = 'asmr-search-lab-log'

function loadLog(): LogEntry[] {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY) ?? '[]') as LogEntry[]
  } catch {
    return []
  }
}

function now(): string {
  return new Date().toLocaleTimeString('ja-JP')
}

function formatBytes(n: number): string {
  return n < 1024 * 1024 ? `${(n / 1024).toFixed(1)}KB` : `${(n / 1024 / 1024).toFixed(2)}MB`
}

function imageSize(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      resolve(`${img.naturalWidth}×${img.naturalHeight}`)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      resolve('（読み込めない）')
      URL.revokeObjectURL(url)
    }
    img.src = url
  })
}

export function LabPage() {
  const [log, setLog] = useState<LogEntry[]>(loadLog)
  const [videoId, setVideoId] = useState('jNQXAC9IVRw')
  const [workId, setWorkId] = useState('')
  const [customUrl, setCustomUrl] = useState('')
  const [env, setEnv] = useState<string[]>([])
  const [v3, setV3] = useState<{ text: string; preview?: string }>({ text: '' })
  const [v4, setV4] = useState<{ text: string; preview?: string }>({ text: '' })
  const [v5, setV5] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    localStorage.setItem(LOG_KEY, JSON.stringify(log))
  }, [log])

  useEffect(() => {
    ;(async () => {
      const lines = [
        `全画面起動（ホーム画面から）: ${isStandalone() ? 'はい' : 'いいえ ← ホーム画面から開いて試してください'}`,
        `UA: ${navigator.userAgent}`,
      ]
      if (navigator.storage?.persisted) {
        lines.push(`保存領域の永続化: ${(await navigator.storage.persisted()) ? '許可済み' : '未許可'}`)
      }
      if (navigator.storage?.estimate) {
        const e = await navigator.storage.estimate()
        lines.push(`保存領域: 使用 ${formatBytes(e.usage ?? 0)} / 上限 ${formatBytes(e.quota ?? 0)}`)
      }
      setEnv(lines)
    })()
  }, [])

  const addLog = (entry: Omit<LogEntry, 'id' | 'at'>) => {
    const id = crypto.randomUUID()
    setLog((prev) => [{ ...entry, id, at: now() }, ...prev])
    return id
  }

  const updateLog = (id: string, patch: Partial<LogEntry>) => {
    setLog((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)))
  }

  /** URL を開いて、アプリに切り替わったかを自動で記録する */
  const runScheme = async (test: string, label: string, url: string) => {
    const id = addLog({ test, label, url, auto: '試行中…' })
    const result = await tryOpenUrl(url)
    const blur = blurredWithin(2000) ? '（blur あり＝ダイアログ表示の可能性）' : ''
    updateLog(id, {
      auto: result === 'switched' ? `切り替わった${blur}` : `1.5秒以内に切り替わらず${blur}`,
    })
  }

  /** 本番で想定している流れ：スキーム → 1.5秒で切り替わらなければ https を開く */
  const runYoutubeFlow = async () => {
    const scheme = `youtube://www.youtube.com/watch?v=${videoId}`
    const https = `https://www.youtube.com/watch?v=${videoId}`
    const id = addLog({ test: 'V-02', label: '本番想定の流れ', url: scheme, auto: '試行中…' })
    const result = await tryOpenUrl(scheme)
    if (result === 'switched') {
      updateLog(id, { auto: 'スキームで切り替わった' })
    } else {
      updateLog(id, { auto: '切り替わらず → https を window.open で開いた' })
      openInBrowser(https)
    }
  }

  const runWindowOpen = (test: string, label: string, url: string) => {
    addLog({ test, label, url, auto: 'window.open を実行' })
    openInBrowser(url)
  }

  const ytCandidates: [string, string][] = [
    ['スキーム①（設計書の候補）', `youtube://www.youtube.com/watch?v=${videoId}`],
    ['スキーム②', `youtube://watch?v=${videoId}`],
    ['スキーム③', `vnd.youtube://${videoId}`],
    ['スキーム④', `youtube://${videoId}`],
    ['https（同じ画面で遷移）', `https://www.youtube.com/watch?v=${videoId}`],
    ['youtu.be（同じ画面で遷移）', `https://youtu.be/${videoId}`],
  ]

  // 作品番号そのもの、または作品ページの URL から RJ01234567 のような番号を取り出す
  const rj = workId.toUpperCase().match(/[A-Z]{2}\d{6,8}/)?.[0] ?? ''
  // 実機検証（1回目）で dlsitesound:// でアプリが起動すると判明。作品を開くパスを探す
  const dlLaunch: [string, string][] = [['dlsitesound://', 'dlsitesound://']]
  const dlWork: [string, string][] = rj
    ? [
        ['①', `dlsitesound://work/${rj}`],
        ['②', `dlsitesound://works/${rj}`],
        ['③', `dlsitesound://product/${rj}`],
        ['④', `dlsitesound://play/${rj}`],
        ['⑤', `dlsitesound://workno/${rj}`],
        ['⑥', `dlsitesound://${rj}`],
        ['⑦', `dlsitesound://open?workno=${rj}`],
        ['⑧', `dlsitesound://work?workno=${rj}`],
        ['⑨', `dlsitesound://play?workno=${rj}`],
        ['⑩', `dlsitesound://library/${rj}`],
        ['DLsite Play（同じ画面で遷移）', `https://play.dlsite.com/work/${rj}`],
        ['DLsite Play 旧形式（同じ画面で遷移）', `https://play.dlsite.com/#/work/${rj}`],
        ['作品ページ（同じ画面で遷移）', `https://www.dlsite.com/maniax/work/=/product_id/${rj}.html`],
      ]
    : []

  // ---- V-03 ----
  const runV3 = async () => {
    setV3({ text: '取得中…' })
    try {
      const blob = await fetchYoutubeThumbnail(videoId)
      const size = await imageSize(blob)
      setV3({
        text: `成功: Blob で取得できた（${blob.type || '型不明'}、${formatBytes(blob.size)}、${size}）`,
        preview: URL.createObjectURL(blob),
      })
    } catch (e) {
      setV3({ text: `失敗: ${e instanceof Error ? e.message : String(e)}`, preview: youtubeThumbnailUrl(videoId) })
    }
  }

  // ---- V-04 ----
  const runV4 = async (file: File | undefined) => {
    if (!file) return
    setV4({ text: '変換中…' })
    const before = `元の画像: ${file.type || '型不明'}（${file.name}）、${formatBytes(file.size)}、${await imageSize(file)}`
    try {
      const t0 = performance.now()
      const out = await resizeImage(file)
      const ms = Math.round(performance.now() - t0)
      setV4({
        text: `${before}\n成功: ${out.type}、${formatBytes(out.size)}、${await imageSize(out)}（${ms}ms）`,
        preview: URL.createObjectURL(out),
      })
    } catch (e) {
      setV4({ text: `${before}\n失敗: ${e instanceof Error ? e.message : String(e)}` })
    }
  }

  // ---- V-05 ----
  const testFile = () => {
    const body = JSON.stringify({ app: 'asmr-search', test: true, at: new Date().toISOString() }, null, 2)
    return new File([body], 'asmr-search-share-test.json', { type: 'application/json' })
  }

  const runV5Share = async () => {
    const file = testFile()
    if (!navigator.canShare) {
      setV5('navigator.canShare がありません（共有シートは使えない）')
      return
    }
    if (!navigator.canShare({ files: [file] })) {
      setV5('canShare({ files }) が false（このファイルは共有できない）')
      return
    }
    try {
      await navigator.share({ files: [file] })
      setV5('share() が完了した → 「ファイル」アプリに保存されたか確認してください')
    } catch (e) {
      setV5(`share() が失敗/キャンセル: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`)
    }
  }

  const runV5Download = () => {
    const url = URL.createObjectURL(testFile())
    const a = document.createElement('a')
    a.href = url
    a.download = 'asmr-search-share-test.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    setV5('ダウンロードリンクを実行した → 何が起きたか確認してください')
  }

  // ---- 結果のコピー ----
  const summary = () => {
    const lines = ['【ASMRサーチ 実機検証結果】', ...env, '']
    for (const e of [...log].reverse()) {
      lines.push(
        `[${e.test}] ${e.label}\n  URL: ${e.url}\n  自動判定: ${e.auto}\n  目視: ${e.manual ? MANUAL_LABELS[e.manual] : '未記入'}`,
      )
    }
    lines.push('', `[V-03] ${v3.text || '未実施'}`, `[V-04] ${v4.text || '未実施'}`, `[V-05] ${v5 || '未実施'}`)
    return lines.join('\n')
  }

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      alert('コピーできませんでした')
    }
  }

  const schemeButtons = (test: string, list: [string, string][]) =>
    list.map(([label, url]) => (
      <button key={url} className="btn btn--block lab-btn" onClick={() => runScheme(test, label, url)}>
        <span>{label}</span>
        <code>{url}</code>
      </button>
    ))

  return (
    <main className="page lab">
      <Link to="/settings" className="lab-back">
        ‹ 設定
      </Link>
      <h1 className="page-title">実機検証ページ</h1>

      <section className="section">
        <h2>環境</h2>
        {env.map((l) => (
          <p key={l} className="muted lab-env">
            {l}
          </p>
        ))}
        <p className="muted">
          ボタンを押すたびに下の「記録」に残ります。アプリから戻ってきたら、実際に何が起きたかを記録のボタンで選んでください。
        </p>
      </section>

      <section className="section">
        <h2>V-02 YouTube アプリに切り替わるか</h2>
        <label className="lab-label">
          動画ID
          <input className="input" value={videoId} onChange={(e) => setVideoId(e.target.value.trim())} />
        </label>
        <button className="btn btn--primary btn--block lab-btn" onClick={runYoutubeFlow}>
          本番想定の流れ（スキーム → だめなら https）
        </button>
        {schemeButtons('V-02', ytCandidates)}
        <button
          className="btn btn--block lab-btn"
          onClick={() => runWindowOpen('V-02', 'https を window.open', `https://www.youtube.com/watch?v=${videoId}`)}
        >
          <span>https を window.open で開く</span>
        </button>
      </section>

      <section className="section">
        <h2>V-01 DLsite Sound で作品を直接開けるか</h2>
        <p className="muted">
          1回目の検証で <code>dlsitesound://</code> でアプリが起動すると分かりました。次は、作品番号を入れて ①〜⑩ を順に試し、<strong>その作品の画面まで開くか</strong>（アプリのホームが開くだけか）を記録してください。
        </p>
        <h3 className="lab-h3">アプリ起動のみ</h3>
        {schemeButtons('V-01', dlLaunch)}
        <h3 className="lab-h3">作品を指定して開く</h3>
        <label className="lab-label">
          購入済みの作品番号（例：RJ01234567）、または作品ページの URL をそのまま貼り付け
          <input
            className="input"
            value={workId}
            placeholder="RJ01234567 または https://www.dlsite.com/…"
            autoCapitalize="none"
            onChange={(e) => setWorkId(e.target.value)}
          />
        </label>
        {rj ? (
          <>
            <p className="muted">作品番号：{rj}</p>
            {schemeButtons('V-01', dlWork)}
          </>
        ) : (
          <p className="muted">作品番号を入れるとボタンが出ます。</p>
        )}
        <h3 className="lab-h3">自由入力</h3>
        <input
          className="input"
          value={customUrl}
          placeholder="試したい URL（スキームなど）"
          autoCapitalize="none"
          autoCorrect="off"
          onChange={(e) => setCustomUrl(e.target.value)}
        />
        <button
          className="btn btn--block lab-btn"
          disabled={!customUrl.trim()}
          onClick={() => runScheme('V-01', '自由入力', customUrl.trim())}
        >
          この URL を開く
        </button>
      </section>

      <section className="section">
        <h2>V-03 YouTube サムネイルを Blob で保存できるか</h2>
        <button className="btn btn--block lab-btn" onClick={runV3}>
          サムネイルを取得（動画ID: {videoId}）
        </button>
        {v3.text && <p className="lab-result">{v3.text}</p>}
        {v3.preview && <img className="lab-preview" src={v3.preview} alt="サムネイル" />}
      </section>

      <section className="section">
        <h2>V-04 写真（HEIC を含む）を縮小できるか</h2>
        <p className="muted">スクリーンショット（PNG）と、カメラで撮った写真（HEIC）の両方で試してください。</p>
        <label className="btn btn--block lab-btn">
          写真を選ぶ
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              runV4(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        {v4.text && <p className="lab-result">{v4.text}</p>}
        {v4.preview && <img className="lab-preview" src={v4.preview} alt="縮小後" />}
      </section>

      <section className="section">
        <h2>V-05 共有シートで「ファイルに保存」できるか</h2>
        <button className="btn btn--block lab-btn" onClick={runV5Share}>
          共有シートでテストファイルを保存
        </button>
        <button className="btn btn--block lab-btn" onClick={runV5Download}>
          （比較用）ダウンロードリンクで保存
        </button>
        {v5 && <p className="lab-result">{v5}</p>}
      </section>

      <section className="section">
        <h2>記録</h2>
        <button className="btn btn--primary btn--block lab-btn" onClick={copySummary}>
          {copied ? 'コピーしました' : '結果をまとめてコピー'}
        </button>
        <button
          className="btn btn--danger btn--block lab-btn"
          onClick={() => confirm('記録を消しますか？') && setLog([])}
        >
          記録を消す
        </button>
        {log.length === 0 && <p className="muted">まだ記録はありません。</p>}
        {log.map((e) => (
          <div key={e.id} className="lab-log">
            <div className="lab-log-head">
              <strong>
                [{e.test}] {e.label}
              </strong>
              <span className="muted">{e.at}</span>
            </div>
            <code>{e.url}</code>
            <p className="muted">自動判定: {e.auto}</p>
            <div className="lab-manual">
              {(Object.keys(MANUAL_LABELS) as Manual[]).map((m) => (
                <button
                  key={m}
                  className={`btn lab-manual-btn${e.manual === m ? ' btn--primary' : ''}`}
                  onClick={() => updateLog(e.id, { manual: m })}
                >
                  {MANUAL_LABELS[m]}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
    </main>
  )
}
