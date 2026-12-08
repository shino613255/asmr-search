import { useState } from 'react'
import { Modal } from './Modal'
import { ColorPicker } from './ColorPicker'
import { TagChip } from './TagChip'
import { addTag, deleteTag, TagValidationError, updateTag } from '../db/tags'
import { pickUnusedColor } from '../domain/colors'
import type { ColorKey, Tag } from '../domain/types'

interface Props {
  /** 編集するタグ。省略すると新規作成 */
  tag?: Tag
  /** 既存のタグ（新規作成時に、まだ使っていない色を選ぶため） */
  allTags: readonly Tag[]
  /** このタグが付いている作品の件数（削除の確認に使う） */
  itemCount?: number
  /** 新しい名前の初期値（登録画面から作るとき用） */
  initialName?: string
  onClose: () => void
  onSaved?: (tag: Tag) => void
}

type Errors = Partial<Record<'name' | 'reading' | 'color' | 'form', string>>

/** タグ編集ダイアログ（設計書 8.2(3)）。タグ画面と作品登録画面の両方から使う */
export function TagEditDialog({ tag, allTags, itemCount = 0, initialName = '', onClose, onSaved }: Props) {
  const isNew = !tag
  const [name, setName] = useState(tag?.name ?? initialName)
  const [reading, setReading] = useState(tag?.reading ?? '')
  const [color, setColor] = useState<ColorKey>(tag?.color ?? pickUnusedColor(allTags.map((t) => t.color)))
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    setErrors({})
    try {
      const input = { name, reading, color }
      const saved = tag ? await updateTag(tag.id, input) : await addTag(input)
      onSaved?.(saved)
      onClose()
    } catch (e) {
      if (e instanceof TagValidationError) setErrors({ [e.field]: e.message })
      else setErrors({ form: e instanceof Error ? e.message : '保存できませんでした' })
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!tag) return
    const message =
      itemCount > 0
        ? `このタグは${itemCount}件の作品に付いています。削除すると作品から外れます。\n「${tag.name}」を削除しますか？`
        : `「${tag.name}」を削除しますか？`
    if (!window.confirm(message)) return
    await deleteTag(tag.id)
    onClose()
  }

  return (
    <Modal title={isNew ? '新しいタグ' : 'タグを編集'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="modal-header">
          <button type="button" className="text-btn" onClick={onClose}>
            キャンセル
          </button>
          <h2>{isNew ? '新しいタグ' : 'タグを編集'}</h2>
          <button type="submit" className="text-btn text-btn--strong" disabled={saving}>
            保存
          </button>
        </div>

        <label className="field">
          <span className="field-label">タグ名</span>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：耳かき"
            enterKeyHint="next"
            autoFocus={isNew}
          />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </label>

        <label className="field">
          <span className="field-label">よみがな（並び順に使います）</span>
          <input
            className="input"
            value={reading}
            onChange={(e) => setReading(e.target.value)}
            placeholder="例：みみかき"
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="done"
          />
          {errors.reading ? (
            <p className="field-error">{errors.reading}</p>
          ) : (
            <p className="field-hint">ひらがな・カタカナ・英数字で入力できます</p>
          )}
        </label>

        <div className="field">
          <span className="field-label">色</span>
          <ColorPicker value={color} onChange={setColor} />
          {errors.color && <p className="field-error">{errors.color}</p>}
        </div>

        <div className="field">
          <span className="field-label">プレビュー</span>
          <TagChip tag={{ name: name.trim() || 'タグ名', color }} />
        </div>

        {errors.form && <p className="field-error">{errors.form}</p>}

        {!isNew && (
          <button type="button" className="btn btn--danger btn--block" onClick={remove}>
            このタグを削除
          </button>
        )}
      </form>
    </Modal>
  )
}
