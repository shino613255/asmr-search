// 画面から使うデータ取得（IndexedDB の変更に合わせて自動で再描画される）
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { countItemsByTag } from './tags'
import { sortTags } from '../domain/sort'
import type { Item, Tag } from '../domain/types'

/** よみがな順のタグ一覧。読み込み中は undefined */
export function useTags(): Tag[] | undefined {
  return useLiveQuery(async () => sortTags(await db.tags.toArray()), [])
}

/** タグごとの作品件数 */
export function useTagCounts(): Map<string, number> | undefined {
  return useLiveQuery(() => countItemsByTag(), [])
}

/** 作品の一覧（新しく登録した順）。読み込み中は undefined */
export function useItems(): Item[] | undefined {
  return useLiveQuery(() => db.items.orderBy('createdAt').reverse().toArray(), [])
}
