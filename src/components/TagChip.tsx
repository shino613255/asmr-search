import type { CSSProperties, ReactNode } from 'react'
import { CHIP_TEXT_COLOR, colorHex } from '../domain/colors'
import type { Tag } from '../domain/types'
import './TagChip.css'

interface Props {
  tag: Pick<Tag, 'name' | 'color'>
  /** true: 塗りつぶし（選択中）／ false: 枠線のみ（未選択） */
  filled?: boolean
  size?: 'sm' | 'md'
  onClick?: () => void
  children?: ReactNode
}

/** 色付きのタグチップ。onClick があればボタンになる */
export function TagChip({ tag, filled = true, size = 'md', onClick, children }: Props) {
  const hex = colorHex(tag.color)
  const style: CSSProperties = filled
    ? { background: hex, borderColor: hex, color: CHIP_TEXT_COLOR }
    : { background: 'transparent', borderColor: hex, color: hex }
  const className = `tag-chip tag-chip--${size}`
  if (onClick) {
    return (
      <button type="button" className={className} style={style} onClick={onClick} aria-pressed={filled}>
        {tag.name}
        {children}
      </button>
    )
  }
  return (
    <span className={className} style={style}>
      {tag.name}
      {children}
    </span>
  )
}
