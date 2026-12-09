// 作品の読み書き（設計書 8.2(2) / 8.5）
import type { AsmrDb } from './db'
import { db as defaultDb } from './db'
import { duplicateKey } from '../domain/url'
import type { Item, Site } from '../domain/types'

export interface ItemInput {
  site: Site
  url: string
  workId: string | null
  thumbnail: Blob | null
  tagIds: string[]
  r18: boolean
}

export async function addItem(input: ItemInput, database: AsmrDb = defaultDb): Promise<Item> {
  const now = Date.now()
  const item: Item = {
    id: crypto.randomUUID(),
    ...input,
    tagIds: [...new Set(input.tagIds)],
    createdAt: now,
    updatedAt: now,
  }
  await database.items.add(item)
  return item
}

export async function updateItem(id: string, input: ItemInput, database: AsmrDb = defaultDb): Promise<Item> {
  return database.transaction('rw', database.items, async () => {
    const current = await database.items.get(id)
    if (!current) throw new Error('作品が見つかりません')
    const item: Item = { ...current, ...input, tagIds: [...new Set(input.tagIds)], updatedAt: Date.now() }
    await database.items.put(item)
    return item
  })
}

export async function deleteItem(id: string, database: AsmrDb = defaultDb): Promise<void> {
  await database.items.delete(id)
}

/** 同じ作品がすでに登録されていれば、その作品を返す（編集時は自分自身を除く） */
export async function findDuplicate(
  target: { site: Site; url: string; workId: string | null },
  excludeId?: string,
  database: AsmrDb = defaultDb,
): Promise<Item | undefined> {
  const key = duplicateKey(target)
  let found: Item | undefined
  await database.items.each((item) => {
    if (!found && item.id !== excludeId && duplicateKey(item) === key) found = item
  })
  return found
}
