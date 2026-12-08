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

export interface ItemGroup<I> {
  /** 代表タグ。タグなしのグループは null */
  tag: Tag | null
  items: I[]
}

type Sortable = { tagIds: string[]; createdAt: number }

/**
 * 作品を代表タグごとのグループに分けて並べる（設計書 8.3）
 * 1. 作品に付いたタグのうち、タグの並び順で一番先頭のものを「代表タグ」とする
 * 2. 代表タグの並び順でグループに分ける
 * 3. 同じグループ内は登録日時の新しい順
 * 4. タグが1つもない作品は「タグなし」として最後
 * 存在しないタグID（削除済みなど）は無視する。
 */
export function groupItems<I extends Sortable>(items: readonly I[], sortedTags: readonly Tag[]): ItemGroup<I>[] {
  const rank = new Map(sortedTags.map((t, i) => [t.id, i]))
  const buckets = new Map<number, I[]>()
  const untagged: I[] = []
  for (const item of items) {
    let best = Infinity
    for (const id of item.tagIds) {
      const r = rank.get(id)
      if (r !== undefined && r < best) best = r
    }
    if (best === Infinity) {
      untagged.push(item)
    } else {
      const list = buckets.get(best)
      if (list) list.push(item)
      else buckets.set(best, [item])
    }
  }
  const byNewest = (a: I, b: I) => b.createdAt - a.createdAt
  const groups: ItemGroup<I>[] = [...buckets.keys()]
    .sort((a, b) => a - b)
    .map((r) => ({ tag: sortedTags[r], items: buckets.get(r)!.sort(byNewest) }))
  if (untagged.length > 0) groups.push({ tag: null, items: untagged.sort(byNewest) })
  return groups
}

/** 選んだタグが全部付いている作品だけにする（AND）。何も選んでいなければ全部 */
export function filterItems<I extends { tagIds: string[] }>(items: readonly I[], selectedTagIds: readonly string[]): I[] {
  if (selectedTagIds.length === 0) return [...items]
  return items.filter((item) => selectedTagIds.every((id) => item.tagIds.includes(id)))
}

/** 作品のタグを、タグの並び順に並べて返す（存在しないタグは除く） */
export function itemTags(tagIds: readonly string[], sortedTags: readonly Tag[]): Tag[] {
  const set = new Set(tagIds)
  return sortedTags.filter((t) => set.has(t.id))
}
