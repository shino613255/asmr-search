import { useLayoutEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ItemThumb } from './ItemThumb'
import { TagChip } from './TagChip'
import { openItem } from '../domain/open'
import { SITE_NAMES } from '../domain/url'
import type { Item, Tag } from '../domain/types'
import './ItemCard.css'

interface Props {
  item: Item
  /** この作品に付いているタグ（タグの並び順） */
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
      <ItemThumb site={item.site} thumbnail={item.thumbnail} r18={item.r18} />
      <div className="item-card-footer">
        <ClampedTags tags={tags} />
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

const MAX_LINES = 2

/**
 * タグのチップを最大2行で表示し、はみ出したら最後を「+N」にする。
 * 再描画を増やさないよう、DOM を直接測って表示・非表示を切り替える。
 */
function ClampedTags({ tags }: { tags: Tag[] }) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const layout = () => {
      const chips = Array.from(box.querySelectorAll<HTMLElement>('[data-chip]'))
      const more = box.querySelector<HTMLElement>('[data-more]')!
      chips.forEach((c) => (c.style.display = ''))
      more.style.display = 'none'
      if (chips.length === 0 || box.clientWidth === 0) return
      const lineH = chips[0].offsetHeight
      const gap = parseFloat(getComputedStyle(box).rowGap) || 0
      const limit = MAX_LINES * lineH + (MAX_LINES - 1) * gap + 1
      const fits = (el: HTMLElement) => el.offsetTop + el.offsetHeight <= limit
      if (fits(chips[chips.length - 1])) return
      // はみ出す：後ろから隠していき、「+N」が2行目に収まるところで止める
      more.style.display = ''
      let shown = chips.length
      while (shown > 0) {
        more.textContent = `+${chips.length - shown}`
        if (shown < chips.length && fits(more) && fits(chips[shown - 1])) break
        shown -= 1
        chips[shown].style.display = 'none'
      }
      more.textContent = `+${chips.length - shown}`
    }
    layout()
    const ro = new ResizeObserver(() => layout())
    ro.observe(box)
    return () => ro.disconnect()
  }, [tags])

  return (
    <div className="item-card-tags" ref={ref}>
      {tags.map((t) => (
        <span key={t.id} data-chip="">
          <TagChip tag={t} size="sm" />
        </span>
      ))}
      <span data-more="" className="item-card-more-tags" style={{ display: 'none' }} />
    </div>
  )
}
