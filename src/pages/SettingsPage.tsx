import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { setShowR18, useShowR18 } from '../db/settings'
import { Switch } from '../components/Switch'
import {
  BackupError,
  backupFileName,
  exportBackup,
  getLastBackupAt,
  importBackup,
  markBackedUp,
  parseBackup,
} from '../domain/backup'
import './SettingsPage.css'

function formatDate(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`
}

/** 設定画面（設計書 8.2(4)） */
export function SettingsPage() {
  const counts = useLiveQuery(
    async () => ({
      items: await db.items.count(),
      tags: await db.tags.count(),
      r18: await db.items.filter((i) => i.r18 === true).count(),
    }),
    [],
  )
  const showR18 = useShowR18()
  const lastBackupAt = useLiveQuery(() => getLastBackupAt(db), [])
  const [busy, setBusy] = useState<'export' | 'import' | null>(null)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const doExport = async () => {
    setBusy('export')
    setMessage(null)
    try {
      const json = await exportBackup(db)
      const file = new File([json], backupFileName(), { type: 'application/json' })
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] })
        } catch (e) {
          // 共有シートを閉じただけなら何もしない
          if (e instanceof DOMException && e.name === 'AbortError') return
          throw e
        }
      } else {
        // 共有シートが使えない環境（PC など）はダウンロード
        const url = URL.createObjectURL(file)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
      }
      await markBackedUp(db)
      setMessage({ type: 'ok', text: 'バックアップを書き出しました。' })
    } catch (e) {
      setMessage({ type: 'error', text: `書き出せませんでした：${e instanceof Error ? e.message : String(e)}` })
    } finally {
      setBusy(null)
    }
  }

  const doImport = async (file: File | undefined) => {
    if (!file) return
    setBusy('import')
    setMessage(null)
    try {
      const data = parseBackup(await file.text())
      const ok = window.confirm(
        `現在のデータ（作品${counts?.items ?? 0}件・タグ${counts?.tags ?? 0}件）はすべて置き換わります。\n\n` +
          `読み込むバックアップ：作品${data.items.length}件・タグ${data.tags.length}件（${formatDate(data.exportedAt.getTime())} に書き出し）\n\n` +
          '読み込みますか？',
      )
      if (!ok) return
      await importBackup(db, data)
      setMessage({ type: 'ok', text: `読み込みました（作品${data.items.length}件・タグ${data.tags.length}件）。` })
    } catch (e) {
      const text = e instanceof BackupError ? e.message : `読み込めませんでした：${e instanceof Error ? e.message : String(e)}`
      setMessage({ type: 'error', text: `${text}（データは変更していません）` })
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="page">
      <h1 className="page-title">設定</h1>

      <section className="section">
        <h2>表示</h2>
        <Switch
          label="R18 の作品を表示する"
          description={`オフにすると、R18 の作品（${counts?.r18 ?? 0}件）を一覧に出しません`}
          checked={showR18 ?? true}
          disabled={showR18 === undefined}
          onChange={(v) => setShowR18(v)}
        />
      </section>

      <section className="section">
        <h2>バックアップ</h2>
        <p className="settings-last">
          {lastBackupAt === undefined
            ? ' '
            : lastBackupAt === null
              ? 'まだバックアップしていません'
              : `最後のバックアップ：${formatDate(lastBackupAt)}`}
        </p>
        <button className="btn btn--primary btn--block" onClick={doExport} disabled={busy !== null}>
          {busy === 'export' ? '書き出し中…' : 'バックアップを書き出す'}
        </button>
        <p className="field-hint">共有シートの「“ファイル”に保存」で、iCloud Drive などに保存できます。</p>
        <button
          className="btn btn--block settings-import"
          onClick={() => fileRef.current?.click()}
          disabled={busy !== null}
        >
          {busy === 'import' ? '読み込み中…' : 'バックアップを読み込む'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            doImport(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {message && (
          <p className={message.type === 'ok' ? 'settings-ok' : 'field-error'} role="status">
            {message.text}
          </p>
        )}
      </section>

      <section className="section">
        <h2>データ</h2>
        <dl className="settings-stats">
          <div>
            <dt>作品</dt>
            <dd>{counts?.items ?? '–'}件</dd>
          </div>
          <div>
            <dt>タグ</dt>
            <dd>{counts?.tags ?? '–'}件</dd>
          </div>
        </dl>
        <p className="muted settings-note">
          データはこの端末の中だけに保存されています。ホーム画面のアイコンを削除するとデータも消えるので、定期的にバックアップしてください。
        </p>
      </section>

      <p className="muted settings-version">ASMRサーチ バージョン {__APP_VERSION__}</p>
    </main>
  )
}
