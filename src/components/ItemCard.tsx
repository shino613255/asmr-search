import { useNavigate } from 'react-router-dom'
import { ItemThumb } from './ItemThumb'
import { TagChip } from './TagChip'
import { openItem } from '../domain/open'
import { SITE_NAMES } from '../domain/url'
import type { Item, Tag } from '../domain/types'
import './ItemCard.css'

interface Props {
  item: Item
  /** この作品に付いているタグ（並び順は呼び出し側で揃える） */
  tags: Tag[]
}

/** 作品のカード。どこをタップしても開く。右下の「⋯」だけは編集画面へ */
export function ItemCard({ item, tags }: Props) {
  const navigate = useNavigate()
  return (
    <article className="item-card">
      <button
        type="button"
        className="item-card-open"
        aria-label={`${SITE_NAMES[item.site]}で開く`}
        onClick={() => openItem(item)}
      />
      <ItemThumb site={item.site} thumbnail={item.thumbnail} />
      <div className="item-card-footer">
        <div className="item-card-tags">
          {tags.map((t) => (
            <TagChip key={t.id} tag={t} size="sm" />
          ))}
        </div>
        <button
          type="button"
          className="item-card-more"
          aria-label="編集"
          onClick={() => navigate(`/items/${item.id}`)}
        >
          ⋯
        </button>
      </div>
    </article>
  )
}
