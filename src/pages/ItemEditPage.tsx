import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ItemThumb } from '../components/ItemThumb'
import { TagChip } from '../components/TagChip'
import { TagEditDialog } from '../components/TagEditDialog'
import { db } from '../db/db'
import { addItem, deleteItem, findDuplicate, updateItem } from '../db/items'
import { useTags } from '../db/hooks'
import { fetchYoutubeThumbnail, resizeImage } from '../domain/image'
import { describeParsed, parseUrl } from '../domain/url'
import './ItemEditPage.css'

/**
 * サムネイルの状態
 * - auto: YouTube のサムネイルを自動で取得したもの（動画を変えたら取り直す）
 * - manual: 写真フォルダから選んだもの
 * - none: 画像なし
 */
type ThumbMode = 'auto' | 'manual' | 'none'

/** 作品の登録・編集画面（設計書 8.2(2)） */
export function ItemEditPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id
  const navigate = useNavigate()
  const location = useLocation()
  const tags = useTags()

  const [loaded, setLoaded] = useState(isNew)
  const [notFound, setNotFound] = useState(false)
  const [urlText, setUrlText] = useState('')
  const [thumb, setThumb] = useState<Blob | null>(null)
  const [thumbMode, setThumbMode] = useState<ThumbMode>('none')
  /** 自動取得を試した動画ID（同じ動画で何度も取りに行かないため） */
  const autoForRef = useRef<string | null>(null)
  /** 「YouTube のサムネイルを使う」で取り直すためのカウンター */
  const [refetch, setRefetch] = useState(0)
  const [thumbBusy, setThumbBusy] = useState(false)
  const [thumbMessage, setThumbMessage] = useState('')
  const [tagIds, setTagIds] = useState<string[]>([])
  const [newTagOpen, setNewTagOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const parsed = useMemo(() => (urlText.trim() ? parseUrl(urlText) : null), [urlText])
  const videoId = parsed?.ok && parsed.site === 'youtube' ? parsed.workId : null

  // 編集時：作品を読み込む
  useEffect(() => {
    if (!id) return
    let cancelled = false
    db.items.get(id).then((item) => {
      if (cancelled) return
      if (!item) {
        setNotFound(true)
      } else {
        setUrlText(item.url)
        setThumb(item.thumbnail)
        setTagIds(item.tagIds)
        autoForRef.current = item.workId
        if (item.site === 'youtube' && item.thumbnail) setThumbMode('auto')
        else setThumbMode(item.thumbnail ? 'manual' : 'none')
      }
      setLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [id])

  // YouTube：動画IDが変わったらサムネイルを自動で取得する（自分で選んだ画像は置き換えない）
  useEffect(() => {
    if (!loaded || !videoId || videoId === autoForRef.current || thumbMode === 'manual') return
    let cancelled = false
    let done = false
    autoForRef.current = videoId
    setThumbBusy(true)
    setThumbMessage('')
    fetchYoutubeThumbnail(videoId)
      .then((blob) => {
        done = true
        if (cancelled) return
        setThumb(blob)
        setThumbMode('auto')
      })
      .catch(() => {
        done = true
        if (cancelled) return
        setThumb(null)
        setThumbMode('none')
        setThumbMessage('サムネイルを取得できませんでした。電波のある場所で「YouTube のサムネイルを使う」を押してください。')
      })
      .finally(() => {
        if (!cancelled) setThumbBusy(false)
      })
    return () => {
      // 取得中に写真を選んだ・URL を変えた場合は、結果を捨てて次の取得に任せる
      if (!done && !cancelled) {
        cancelled = true
        autoForRef.current = null
        setThumbBusy(false)
      }
    }
  }, [loaded, videoId, thumbMode, refetch])

  const goBack = () => {
    // アプリ内から来たときは前の画面へ、直接開いたときは一覧へ
    if (location.key !== 'default') navigate(-1)
    else navigate('/', { replace: true })
  }

  const paste = async () => {
    setMessage('')
    try {
      const text = await navigator.clipboard.readText()
      if (text) setUrlText(text)
    } catch {
      setMessage('貼り付けできませんでした。入力欄を長押しして「ペースト」を選んでください。')
    }
  }

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    setThumbBusy(true)
    setThumbMessage('')
    try {
      setThumb(await resizeImage(file))
      setThumbMode('manual')
    } catch {
      setThumbMessage('この画像は読み込めませんでした。別の画像を選んでください。')
    } finally {
      setThumbBusy(false)
    }
  }

  const removePhoto = () => {
    setThumb(null)
    setThumbMode('none')
    setThumbMessage('')
  }

  const useYoutubeThumb = () => {
    autoForRef.current = null
    setRefetch((n) => n + 1)
  }

  const toggleTag = (tagId: string) => {
    setTagIds((prev) => (prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]))
  }

  const save = async () => {
    if (!parsed?.ok || saving) return
    setSaving(true)
    setMessage('')
    try {
      const dup = await findDuplicate(parsed, id)
      if (dup && !window.confirm('すでに登録されています。それでも保存しますか？')) return
      const existingTagIds = new Set((tags ?? []).map((t) => t.id))
      const input = {
        site: parsed.site,
        url: parsed.url,
        workId: parsed.workId,
        thumbnail: thumb,
        tagIds: tagIds.filter((t) => existingTagIds.has(t)),
      }
      if (id) await updateItem(id, input)
      else await addItem(input)
      goBack()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '保存できませんでした')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!id) return
    if (!window.confirm('この作品を削除しますか？')) return
    await deleteItem(id)
    navigate('/', { replace: true })
  }

  const canSave = !!parsed?.ok && !saving && !thumbBusy

  if (notFound) {
    return (
      <main className="page page--no-tabbar">
        <EditHeader title="作品を編集" onBack={goBack} />
        <p className="muted">作品が見つかりませんでした。削除された可能性があります。</p>
      </main>
    )
  }

  return (
    <main className="page page--no-tabbar item-edit">
      <EditHeader
        title={isNew ? '作品を登録' : '作品を編集'}
        onBack={goBack}
        onSave={save}
        canSave={canSave}
        saving={saving}
      />

      {loaded && (
        <>
          <section className="field">
            <span className="field-label">URL</span>
            <div className="url-row">
              <input
                className="input"
                type="url"
                inputMode="url"
                value={urlText}
                onChange={(e) => setUrlText(e.target.value)}
                placeholder="https://…"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
              <button type="button" className="btn" onClick={paste}>
                貼り付け
              </button>
            </div>
            {!parsed && <p className="field-hint">YouTube・DLsite・Ci-en などのページの URL を貼り付けてください</p>}
            {parsed && !parsed.ok && <p className="field-error">{parsed.error}</p>}
            {parsed?.ok && <p className="site-detected">{describeParsed(parsed)}</p>}
          </section>

          <section className="field">
            <span className="field-label">サムネイル</span>
            <div className="thumb-preview">
              <ItemThumb site={parsed?.ok ? parsed.site : 'other'} thumbnail={thumb} showMark={false} />
              {thumbBusy && <div className="thumb-busy">読み込み中…</div>}
            </div>
            <div className="thumb-actions">
              <label className="btn">
                {thumb ? '画像を変更' : '写真を選ぶ'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    pickPhoto(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>
              {thumb && (
                <button type="button" className="btn" onClick={removePhoto}>
                  画像を削除
                </button>
              )}
              {videoId && thumbMode !== 'auto' && !thumbBusy && (
                <button type="button" className="btn" onClick={useYoutubeThumb}>
                  YouTube のサムネイルを使う
                </button>
              )}
            </div>
            {thumbMessage && <p className="field-error">{thumbMessage}</p>}
            {parsed?.ok && parsed.site !== 'youtube' && !thumb && (
              <p className="field-hint">作品ページのスクリーンショットを選ぶと、一覧で見分けやすくなります</p>
            )}
          </section>

          <section className="field">
            <span className="field-label">タグ</span>
            <div className="tag-select">
              {tags?.map((tag) => (
                <TagChip key={tag.id} tag={tag} filled={tagIds.includes(tag.id)} onClick={() => toggleTag(tag.id)} />
              ))}
              <button type="button" className="new-tag-btn" onClick={() => setNewTagOpen(true)}>
                ＋ 新しいタグ
              </button>
            </div>
          </section>

          {message && <p className="field-error">{message}</p>}

          {!isNew && (
            <button type="button" className="btn btn--danger btn--block delete-btn" onClick={remove}>
              この作品を削除
            </button>
          )}
        </>
      )}

      {newTagOpen && tags && (
        <TagEditDialog
          allTags={tags}
          onClose={() => setNewTagOpen(false)}
          onSaved={(tag) => setTagIds((prev) => [...prev, tag.id])}
        />
      )}
    </main>
  )
}

function EditHeader(props: {
  title: string
  onBack: () => void
  onSave?: () => void
  canSave?: boolean
  saving?: boolean
}) {
  return (
    <header className="edit-header">
      <button type="button" className="text-btn" onClick={props.onBack}>
        ‹ 戻る
      </button>
      <h1>{props.title}</h1>
      {props.onSave ? (
        <button
          type="button"
          className="text-btn text-btn--strong"
          onClick={props.onSave}
          disabled={!props.canSave}
        >
          {props.saving ? '保存中' : '保存'}
        </button>
      ) : (
        <span className="text-btn" aria-hidden="true" />
      )}
    </header>
  )
}
