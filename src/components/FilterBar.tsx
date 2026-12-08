import { TagChip } from './TagChip'
import { clearFilter, toggleFilterTag } from '../state/filter'
import type { Tag } from '../domain/types'
import './FilterBar.css'

interface Props {
  tags: Tag[]
  selected: string[]
  /** 絞り込んだ結果の件数 */
  count: number
}

/** 画面上部に固定する絞り込みバー。タグをタップで選択／解除 */
export function FilterBar({ tags, selected, count }: Props) {
  return (
    <div className="filter-bar">
      <div className="filter-chips" role="group" aria-label="タグで絞り込み">
        {tags.map((tag) => (
          <TagChip
            key={tag.id}
            tag={tag}
            filled={selected.includes(tag.id)}
            onClick={() => toggleFilterTag(tag.id)}
          />
        ))}
      </div>
      {selected.length > 0 && (
        <div className="filter-status">
          <span>{count}件</span>
          <button type="button" className="filter-clear" onClick={clearFilter}>
            ✕ 解除
          </button>
        </div>
      )}
    </div>
  )
}
