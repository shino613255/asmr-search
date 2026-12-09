import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { BackupReminder } from '../components/BackupReminder'
import { FilterBar } from '../components/FilterBar'
import { ItemCard } from '../components/ItemCard'
import { useItems, useTags } from '../db/hooks'
import { useShowR18 } from '../db/settings'
import { colorHex } from '../domain/colors'
import { filterItems, groupItems, itemTags } from '../domain/sort'
import { useFilter } from '../state/filter'
import './ListPage.css'

/** 一覧画面（設計書 8.2(1) / 8.3） */
export function ListPage() {
  const allItems = useItems()
  const tags = useTags()
  const showR18 = useShowR18()
  // 設定で R18 を表示しない場合は、最初から一覧に含めない（件数にも数えない）
  const items = useMemo(
    () => (allItems && showR18 !== undefined ? (showR18 ? allItems : allItems.filter((i) => !i.r18)) : undefined),
    [allItems, showR18],
  )
  const rawSelected = useFilter()

  // 削除されたタグが選択に残っていても無視する
  const selected = useMemo(() => {
    const ids = new Set((tags ?? []).map((t) => t.id))
    return rawSelected.filter((id) => ids.has(id))
  }, [rawSelected, tags])

  const filtered = useMemo(() => (items ? filterItems(items, selected) : []), [items, selected])
  const groups = useMemo(() => (tags ? groupItems(filtered, tags) : []), [filtered, tags])

  const loading = !items || !tags
  const hasTags = !!tags && tags.length > 0

  return (
    <main className="page list-page">
      {hasTags ? (
        <FilterBar tags={tags} selected={selected} count={filtered.length} />
      ) : (
        <h1 className="page-title">ASMRサーチ</h1>
      )}

      <BackupReminder />

      {!loading && allItems!.length === 0 && <p className="muted empty">＋から作品を追加しましょう</p>}
      {!loading && allItems!.length > 0 && items.length === 0 && (
        <p className="muted empty">表示できる作品がありません（R18 の作品は設定で非表示になっています）</p>
      )}
      {!loading && items.length > 0 && filtered.length === 0 && (
        <p className="muted empty">条件に合う作品がありません</p>
      )}

      {!loading &&
        groups.map((group) => (
          <section key={group.tag?.id ?? 'untagged'} className="item-group">
            <h2 className="group-heading">
              <span
                className="group-mark"
                style={{ background: group.tag ? colorHex(group.tag.color) : 'var(--text-sub)' }}
                aria-hidden="true"
              />
              {group.tag?.name ?? 'タグなし'}
              <span className="group-count">{group.items.length}</span>
            </h2>
            <div className="card-grid">
              {group.items.map((item) => (
                <ItemCard key={item.id} item={item} tags={itemTags(item.tagIds, tags)} />
              ))}
            </div>
          </section>
        ))}

      <Link to="/items/new" className="fab" aria-label="作品を追加">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </Link>
    </main>
  )
}
