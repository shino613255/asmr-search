import { Link } from 'react-router-dom'
import { ItemCard } from '../components/ItemCard'
import { useItems, useTags } from '../db/hooks'
import './ListPage.css'

/**
 * 一覧画面。
 * M3 時点では新しく登録した順に並べるだけ。見出し・並び順・絞り込みは M4 で作る。
 */
export function ListPage() {
  const items = useItems()
  const tags = useTags()
  const tagOrder = new Map((tags ?? []).map((t, i) => [t.id, i]))

  return (
    <main className="page">
      <h1 className="page-title">ASMRサーチ</h1>

      {items && items.length === 0 && <p className="muted empty">＋から作品を追加しましょう</p>}

      {items && tags && items.length > 0 && (
        <div className="card-grid">
          {items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              tags={item.tagIds
                .filter((id) => tagOrder.has(id))
                .sort((a, b) => tagOrder.get(a)! - tagOrder.get(b)!)
                .map((id) => tags[tagOrder.get(id)!])}
            />
          ))}
        </div>
      )}

      <Link to="/items/new" className="fab" aria-label="作品を追加">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </Link>
    </main>
  )
}
