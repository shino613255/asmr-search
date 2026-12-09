import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AsmrDb } from '../src/db/db'
import { addTag } from '../src/db/tags'
import { addItem } from '../src/db/items'
import {
  BackupError,
  backupFileName,
  blobToDataUrl,
  dataUrlToBlob,
  exportBackup,
  getLastBackupAt,
  importBackup,
  markBackedUp,
  parseBackup,
} from '../src/domain/backup'

let db: AsmrDb
beforeEach(async () => {
  db = new AsmrDb(`test-${crypto.randomUUID()}`)
  await db.open()
})
afterEach(async () => {
  await db.delete()
})

const jpeg = () => new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01, 0x02, 0xfe, 0xff])], { type: 'image/jpeg' })

async function seed(target: AsmrDb) {
  const t1 = await addTag({ name: '耳かき', reading: 'みみかき', color: 'pink' }, target)
  const t2 = await addTag({ name: '囁き', reading: 'ささやき', color: 'red' }, target)
  await addItem({ site: 'youtube', url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw', workId: 'jNQXAC9IVRw', thumbnail: jpeg(), tagIds: [t1.id, t2.id], r18: false }, target)
  await addItem({ site: 'cien', url: 'https://ci-en.net/a', workId: null, thumbnail: null, tagIds: [], r18: true }, target)
}

async function bytes(b: Blob | null) {
  return b ? [...new Uint8Array(await b.arrayBuffer())] : null
}

describe('backup', () => {
  it('ファイル名', () => {
    expect(backupFileName(new Date(2026, 11, 8, 23, 59))).toBe('asmr-search-backup-20261208.json')
  })

  it('画像を data URL にして元に戻せる', async () => {
    const url = await blobToDataUrl(jpeg())
    expect(url.startsWith('data:image/jpeg;base64,')).toBe(true)
    const back = dataUrlToBlob(url)
    expect(back.type).toBe('image/jpeg')
    expect(await bytes(back)).toEqual(await bytes(jpeg()))
  })

  it('書き出して、別の端末（DB）に読み込むと同じデータになる', async () => {
    await seed(db)
    const json = await exportBackup(db, new Date('2026-12-08T12:00:00Z'))
    const file = JSON.parse(json)
    expect(file.app).toBe('asmr-search')
    expect(file.schemaVersion).toBe(1)
    expect(file.items[0].thumbnail ?? file.items[1].thumbnail).toMatch(/^data:image\/jpeg;base64,/)

    const other = new AsmrDb(`test-${crypto.randomUUID()}`)
    await other.open()
    await addTag({ name: '消える', reading: 'きえる', color: 'gray' }, other)
    await importBackup(other, parseBackup(json))

    const [a, b] = [await db.items.orderBy('id').toArray(), await other.items.orderBy('id').toArray()]
    expect(b.map(({ thumbnail: _thumb, ...rest }) => rest)).toEqual(a.map(({ thumbnail: _thumb, ...rest }) => rest))
    for (let i = 0; i < a.length; i++) expect(await bytes(b[i].thumbnail)).toEqual(await bytes(a[i].thumbnail))
    expect(await other.tags.orderBy('id').toArray()).toEqual(await db.tags.orderBy('id').toArray())
    expect(await getLastBackupAt(other)).toBe(Date.parse('2026-12-08T12:00:00Z'))
    await other.delete()
  })

  it.each([
    ['JSON でない', 'hello'],
    ['別のアプリ', JSON.stringify({ app: 'other', schemaVersion: 1 })],
    ['未対応のバージョン', JSON.stringify({ app: 'asmr-search', schemaVersion: 2, exportedAt: '2026-01-01', tags: [], items: [] })],
    ['色が不正', JSON.stringify({ app: 'asmr-search', schemaVersion: 1, exportedAt: '2026-01-01', tags: [{ id: 'a', name: 'x', reading: 'x', color: '#fff', createdAt: 0 }], items: [] })],
    ['URL が不正', JSON.stringify({ app: 'asmr-search', schemaVersion: 1, exportedAt: '2026-01-01', tags: [], items: [{ id: 'i', site: 'other', url: 'javascript:1', workId: null, thumbnail: null, tagIds: [], createdAt: 0, updatedAt: 0 }] })],
    ['画像が壊れている', JSON.stringify({ app: 'asmr-search', schemaVersion: 1, exportedAt: '2026-01-01', tags: [], items: [{ id: 'i', site: 'other', url: 'https://a', workId: null, thumbnail: 'data:text/html;base64,AAAA', tagIds: [], createdAt: 0, updatedAt: 0 }] })],
    ['ID の重複', JSON.stringify({ app: 'asmr-search', schemaVersion: 1, exportedAt: '2026-01-01', tags: [{ id: 'a', name: 'x', reading: 'x', color: 'red', createdAt: 0 }, { id: 'a', name: 'y', reading: 'y', color: 'red', createdAt: 0 }], items: [] })],
  ])('不正なファイルはエラー：%s', (_, text) => {
    expect(() => parseBackup(text)).toThrow(BackupError)
  })

  it('不正なファイルなら何も変更しない', async () => {
    await seed(db)
    const before = await db.items.count()
    expect(() => parseBackup('{"app":"asmr-search","schemaVersion":1}')).toThrow(BackupError)
    expect(await db.items.count()).toBe(before)
  })

  it('ファイルにないタグIDは作品から外す', () => {
    const data = parseBackup(
      JSON.stringify({
        app: 'asmr-search', schemaVersion: 1, exportedAt: '2026-01-01T00:00:00Z',
        tags: [{ id: 't', name: 'x', reading: 'x', color: 'red', createdAt: 0 }],
        items: [{ id: 'i', site: 'other', url: 'https://a', workId: null, thumbnail: null, tagIds: ['t', 'gone', 't'], createdAt: 0, updatedAt: 0 }],
      }),
    )
    expect(data.items[0].tagIds).toEqual(['t'])
  })

  it('途中で失敗したら元のデータのまま', async () => {
    await seed(db)
    const beforeItems = await db.items.count()
    const data = parseBackup(await exportBackup(db))
    // 同じ ID の作品を2つ入れて bulkAdd を失敗させる
    data.items.push({ ...data.items[0] })
    await expect(importBackup(db, data)).rejects.toThrow()
    expect(await db.items.count()).toBe(beforeItems)
    expect(await db.tags.count()).toBe(2)
  })

  it('最終バックアップ日', async () => {
    expect(await getLastBackupAt(db)).toBeNull()
    await markBackedUp(db, 123)
    expect(await getLastBackupAt(db)).toBe(123)
  })
})
