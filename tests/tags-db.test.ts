import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AsmrDb } from '../src/db/db'
import { addTag, countItemsByTag, deleteTag, TagValidationError, updateTag } from '../src/db/tags'
import type { Item } from '../src/domain/types'

let db: AsmrDb

beforeEach(async () => {
  db = new AsmrDb(`test-${crypto.randomUUID()}`)
  await db.open()
})

afterEach(async () => {
  await db.delete()
})

const item = (id: string, tagIds: string[]): Item => ({
  id,
  site: 'other',
  url: `https://example.com/${id}`,
  workId: null,
  thumbnail: null,
  tagIds,
  createdAt: 0,
  updatedAt: 0,
})

describe('tags db', () => {
  it('追加時に名前とよみがなを正規化する', async () => {
    const t = await addTag({ name: '  耳かき ', reading: 'ミミカキ', color: 'pink' }, db)
    expect(t.name).toBe('耳かき')
    expect(t.reading).toBe('みみかき')
    expect(await db.tags.count()).toBe(1)
  })

  it('同じ名前（全角半角・大小文字違い含む）は追加できない', async () => {
    await addTag({ name: 'ASMR', reading: 'asmr', color: 'red' }, db)
    await expect(addTag({ name: 'ａｓｍｒ', reading: 'asmr', color: 'blue' }, db)).rejects.toBeInstanceOf(
      TagValidationError,
    )
  })

  it('よみがなが不正なら追加できない', async () => {
    await expect(addTag({ name: '耳かき', reading: '耳かき', color: 'red' }, db)).rejects.toMatchObject({
      field: 'reading',
    })
  })

  it('名前を変えずに色だけ変更できる（自分自身とは重複扱いしない）', async () => {
    const t = await addTag({ name: '囁き', reading: 'ささやき', color: 'red' }, db)
    const u = await updateTag(t.id, { name: '囁き', reading: 'ささやき', color: 'violet' }, db)
    expect(u.color).toBe('violet')
    expect(u.createdAt).toBe(t.createdAt)
  })

  it('削除すると作品からも外れる', async () => {
    const a = await addTag({ name: 'A', reading: 'a', color: 'red' }, db)
    const b = await addTag({ name: 'B', reading: 'b', color: 'blue' }, db)
    await db.items.bulkAdd([item('1', [a.id, b.id]), item('2', [a.id]), item('3', [b.id])])
    expect((await countItemsByTag(db)).get(a.id)).toBe(2)

    await deleteTag(a.id, db)

    expect(await db.tags.get(a.id)).toBeUndefined()
    expect((await db.items.get('1'))?.tagIds).toEqual([b.id])
    expect((await db.items.get('2'))?.tagIds).toEqual([])
    expect((await db.items.get('3'))?.tagIds).toEqual([b.id])
    expect((await countItemsByTag(db)).get(a.id)).toBeUndefined()
  })
})
