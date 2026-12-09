import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AsmrDb } from '../src/db/db'
import { addItem } from '../src/db/items'
import { getShowR18, setShowR18 } from '../src/db/settings'
import { exportBackup, importBackup, parseBackup } from '../src/domain/backup'
import { defaultR18 } from '../src/domain/url'

let db: AsmrDb
beforeEach(async () => {
  db = new AsmrDb(`test-${crypto.randomUUID()}`)
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

describe('R18（C-06）', () => {
  it('DLsite の成人向けフロアは最初から R18', () => {
    expect(defaultR18('dlsite', 'https://www.dlsite.com/maniax/work/=/product_id/RJ01775498.html')).toBe(true)
    expect(defaultR18('dlsite', 'https://www.dlsite.com/books/work/=/product_id/BJ123456.html')).toBe(true)
    expect(defaultR18('dlsite', 'https://www.dlsite.com/home/work/=/product_id/RJ123456.html')).toBe(false)
    expect(defaultR18('dlsite', 'https://play.dlsite.com/work/RJ01775498')).toBe(false)
    expect(defaultR18('youtube', 'https://www.youtube.com/watch?v=jNQXAC9IVRw')).toBe(false)
  })

  it('表示設定は未設定なら表示する、切り替えると保存される', async () => {
    expect(await getShowR18(db)).toBe(true)
    await setShowR18(false, db)
    expect(await getShowR18(db)).toBe(false)
  })

  it('バックアップに R18 が含まれ、読み込むと戻る', async () => {
    await addItem({ site: 'other', url: 'https://a', workId: null, thumbnail: null, tagIds: [], r18: true }, db)
    await addItem({ site: 'other', url: 'https://b', workId: null, thumbnail: null, tagIds: [], r18: false }, db)
    const data = parseBackup(await exportBackup(db))
    expect(data.items.map((i) => [i.url, i.r18]).sort()).toEqual([
      ['https://a', true],
      ['https://b', false],
    ])
    await importBackup(db, data)
    expect((await db.items.toArray()).filter((i) => i.r18).length).toBe(1)
  })

  it('R18 がない古いバックアップも読み込める（R18 なし扱い）', () => {
    const data = parseBackup(
      JSON.stringify({
        app: 'asmr-search', schemaVersion: 1, exportedAt: '2026-12-08T00:00:00Z', tags: [],
        items: [{ id: 'i', site: 'other', url: 'https://a', workId: null, thumbnail: null, tagIds: [], createdAt: 0, updatedAt: 0 }],
      }),
    )
    expect(data.items[0].r18).toBe(false)
  })

  it('R18 の値が不正ならエラー', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({
          app: 'asmr-search', schemaVersion: 1, exportedAt: '2026-12-08T00:00:00Z', tags: [],
          items: [{ id: 'i', site: 'other', url: 'https://a', workId: null, thumbnail: null, tagIds: [], r18: 'yes', createdAt: 0, updatedAt: 0 }],
        }),
      ),
    ).toThrow()
  })
})
