// 並び順のルール（設計書 8.3）
import type { Tag } from './types'

const collator = new Intl.Collator('ja')

/** タグの並び順：よみがな → 名前 → 作成日時 */
export function compareTags(a: Tag, b: Tag): number {
  return (
    collator.compare(a.reading, b.reading) ||
    collator.compare(a.name, b.name) ||
    a.createdAt - b.createdAt
  )
}

/** タグを並び替えた新しい配列を返す */
export function sortTags(tags: readonly Tag[]): Tag[] {
  return [...tags].sort(compareTags)
}
