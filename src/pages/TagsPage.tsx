import { useState } from 'react'
import { TagEditDialog } from '../components/TagEditDialog'
import { useTagCounts, useTags } from '../db/hooks'
import { colorHex } from '../domain/colors'
import type { Tag } from '../domain/types'
import './TagsPage.css'

type Editing = { mode: 'new' } | { mode: 'edit'; tag: Tag } | null

/** タグ画面（設計書 8.2(3)） */
export function TagsPage() {
  const tags = useTags()
  const counts = useTagCounts()
  const [editing, setEditing] = useState<Editing>(null)

  return (
    <main className="page">
      <header className="page-header">
        <h1 className="page-title">タグ</h1>
        <button className="icon-btn" aria-label="タグを追加" onClick={() => setEditing({ mode: 'new' })}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      {tags && tags.length === 0 && (
        <p className="muted empty">まだタグがありません。右上の「＋」から追加しましょう。</p>
      )}

      {tags && tags.length > 0 && (
        <ul className="tag-list">
          {tags.map((tag) => (
            <li key={tag.id}>
              <button className="tag-row" onClick={() => setEditing({ mode: 'edit', tag })}>
                <span className="tag-dot" style={{ background: colorHex(tag.color) }} aria-hidden="true" />
                <span className="tag-row-text">
                  <span className="tag-row-name">{tag.name}</span>
                  <span className="tag-row-reading">{tag.reading}</span>
                </span>
                <span className="tag-row-count">{counts?.get(tag.id) ?? 0}件</span>
                <span className="tag-row-chevron" aria-hidden="true">
                  ›
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {tags && tags.length > 0 && <p className="muted tag-total">{tags.length}個のタグ</p>}

      {editing && tags && (
        <TagEditDialog
          tag={editing.mode === 'edit' ? editing.tag : undefined}
          allTags={tags}
          itemCount={editing.mode === 'edit' ? (counts?.get(editing.tag.id) ?? 0) : 0}
          onClose={() => setEditing(null)}
        />
      )}
    </main>
  )
}
