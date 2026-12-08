// タグの読み書き（設計書 8.2(3) / 9.2）
import type { AsmrDb } from './db'
import { db as defaultDb } from './db'
import { isColorKey } from '../domain/colors'
import { nameKey, normalizeName, normalizeReading, validateReading } from '../domain/kana'
import type { ColorKey, Tag } from '../domain/types'

export interface TagInput {
  name: string
  reading: string
  color: ColorKey
}

/** 入力チェックでのエラー（画面に表示する） */
export class TagValidationError extends Error {
  readonly field: 'name' | 'reading' | 'color'
  constructor(field: 'name' | 'reading' | 'color', message: string) {
    super(message)
    this.field = field
  }
}

/** 入力をチェックして正規化する。問題があれば TagValidationError を投げる */
function validate(input: TagInput, existing: readonly Tag[], selfId?: string): TagInput {
  const name = normalizeName(input.name)
  if (!name) throw new TagValidationError('name', 'タグ名を入力してください')
  const key = nameKey(name)
  if (existing.some((t) => t.id !== selfId && nameKey(t.name) === key)) {
    throw new TagValidationError('name', '同じ名前のタグがすでにあります')
  }
  const readingError = validateReading(input.reading)
  if (readingError) throw new TagValidationError('reading', readingError)
  if (!isColorKey(input.color)) throw new TagValidationError('color', '色を選んでください')
  return { name, reading: normalizeReading(input.reading), color: input.color }
}

export async function addTag(input: TagInput, database: AsmrDb = defaultDb): Promise<Tag> {
  return database.transaction('rw', database.tags, async () => {
    const existing = await database.tags.toArray()
    const v = validate(input, existing)
    const tag: Tag = { id: crypto.randomUUID(), ...v, createdAt: Date.now() }
    await database.tags.add(tag)
    return tag
  })
}

export async function updateTag(id: string, input: TagInput, database: AsmrDb = defaultDb): Promise<Tag> {
  return database.transaction('rw', database.tags, async () => {
    const current = await database.tags.get(id)
    if (!current) throw new Error('タグが見つかりません')
    const existing = await database.tags.toArray()
    const v = validate(input, existing, id)
    const tag: Tag = { ...current, ...v }
    await database.tags.put(tag)
    return tag
  })
}

/** タグを削除し、同じトランザクションの中で全作品の tagIds からも取り除く */
export async function deleteTag(id: string, database: AsmrDb = defaultDb): Promise<void> {
  await database.transaction('rw', database.tags, database.items, async () => {
    await database.items
      .where('tagIds')
      .equals(id)
      .modify((item) => {
        item.tagIds = item.tagIds.filter((t) => t !== id)
      })
    await database.tags.delete(id)
  })
}

/** タグごとの作品件数 */
export async function countItemsByTag(database: AsmrDb = defaultDb): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  await database.items.each((item) => {
    for (const t of item.tagIds) counts.set(t, (counts.get(t) ?? 0) + 1)
  })
  return counts
}
