import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AsmrDb } from '../src/db/db'
import { addItem, deleteItem, findDuplicate, updateItem } from '../src/db/items'
import { parseUrl } from '../src/domain/url'

let db: AsmrDb

beforeEach(async () => {
  db = new AsmrDb(`test-${crypto.randomUUID()}`)
  await db.open()
})

afterEach(async () => {
  await db.delete()
})

function input(url: string, tagIds: string[] = []) {
  const p = parseUrl(url)
  if (!p.ok) throw new Error(p.error)
  return { site: p.site, url: p.url, workId: p.workId, thumbnail: null, tagIds, r18: false }
}

describe('items db', () => {
  it('追加・更新・削除できる', async () => {
    const a = await addItem(input('https://youtu.be/jNQXAC9IVRw', ['t1', 't1']), db)
    expect(a.tagIds).toEqual(['t1'])
    expect(a.createdAt).toBe(a.updatedAt)

    const b = await updateItem(a.id, input('https://youtu.be/jNQXAC9IVRw', ['t2']), db)
    expect(b.tagIds).toEqual(['t2'])
    expect(b.createdAt).toBe(a.createdAt)

    await deleteItem(a.id, db)
    expect(await db.items.count()).toBe(0)
  })

  it('同じ動画は形式が違っても重複として見つかる', async () => {
    const a = await addItem(input('https://youtu.be/jNQXAC9IVRw'), db)
    const dup = await findDuplicate(input('https://www.youtube.com/shorts/jNQXAC9IVRw'), undefined, db)
    expect(dup?.id).toBe(a.id)
  })

  it('編集時は自分自身を重複扱いしない', async () => {
    const a = await addItem(input('https://www.dlsite.com/maniax/work/=/product_id/RJ01775498.html'), db)
    expect(await findDuplicate(input('https://play.dlsite.com/work/RJ01775498'), a.id, db)).toBeUndefined()
    expect(await findDuplicate(input('https://play.dlsite.com/work/RJ01775498'), undefined, db)).toBeDefined()
  })

  it('違う作品は重複にならない', async () => {
    await addItem(input('https://ci-en.net/creator/1'), db)
    expect(await findDuplicate(input('https://ci-en.net/creator/2'), undefined, db)).toBeUndefined()
  })
})
