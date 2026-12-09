// バックアップの書き出し・読み込み・検証（設計書 9.3）
import type { AsmrDb } from '../db/db'
import { isColorKey } from './colors'
import type { Item, Site, Tag } from './types'

export const BACKUP_APP = 'asmr-search'
export const BACKUP_SCHEMA_VERSION = 1

interface BackupTag {
  id: string
  name: string
  reading: string
  color: string
  createdAt: number
}

interface BackupItem {
  id: string
  site: Site
  url: string
  workId: string | null
  thumbnail: string | null // data:image/...;base64,...
  tagIds: string[]
  r18?: boolean
  createdAt: number
  updatedAt: number
}

export interface BackupFile {
  app: typeof BACKUP_APP
  schemaVersion: typeof BACKUP_SCHEMA_VERSION
  exportedAt: string
  tags: BackupTag[]
  items: BackupItem[]
}

/** 読み込んだバックアップ（画像は Blob に戻したもの） */
export interface BackupData {
  exportedAt: Date
  tags: Tag[]
  items: Item[]
}

export class BackupError extends Error {}

// ---- Blob ⇔ data URL（ブラウザとテストの両方で動くように FileReader は使わない） ----

export async function blobToDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const m = dataUrl.match(/^data:([^;,]+);base64,(.*)$/s)
  if (!m || !m[1].startsWith('image/')) throw new BackupError('画像のデータが壊れています')
  let binary: string
  try {
    binary = atob(m[2])
  } catch {
    throw new BackupError('画像のデータが壊れています')
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: m[1] })
}

// ---- 書き出し ----

/** ファイル名：asmr-search-backup-YYYYMMDD.json（端末の日付） */
export function backupFileName(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `asmr-search-backup-${y}${m}${d}.json`
}

/** 全データを JSON 文字列にする */
export async function exportBackup(db: AsmrDb, now = new Date()): Promise<string> {
  const [tags, items] = await Promise.all([db.tags.toArray(), db.items.toArray()])
  const file: BackupFile = {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    tags: tags.map(({ id, name, reading, color, createdAt }) => ({ id, name, reading, color, createdAt })),
    items: await Promise.all(
      items.map(async (i) => ({
        id: i.id,
        site: i.site,
        url: i.url,
        workId: i.workId,
        thumbnail: i.thumbnail ? await blobToDataUrl(i.thumbnail) : null,
        tagIds: i.tagIds,
        r18: i.r18 === true,
        createdAt: i.createdAt,
        updatedAt: i.updatedAt,
      })),
    ),
  }
  return JSON.stringify(file)
}

// ---- 読み込み・検証 ----

const SITES = new Set<Site>(['youtube', 'dlsite', 'cien', 'other'])
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function fail(message: string): never {
  throw new BackupError(message)
}

/**
 * バックアップファイルの中身を検証して、保存できる形に直す。
 * 不正な内容があれば BackupError を投げる（このときデータは一切変更しない）。
 */
export function parseBackup(text: string): BackupData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    fail('バックアップファイルではありません（JSON として読めません）')
  }
  if (!isObj(raw) || raw.app !== BACKUP_APP) fail('ASMRサーチのバックアップファイルではありません')
  if (raw.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    fail(`このバージョンのバックアップには対応していません（schemaVersion: ${String(raw.schemaVersion)}）`)
  }
  const exportedAt = new Date(isStr(raw.exportedAt) ? raw.exportedAt : NaN)
  if (Number.isNaN(exportedAt.getTime())) fail('書き出した日時が読めません')
  if (!Array.isArray(raw.tags) || !Array.isArray(raw.items)) fail('作品やタグのデータがありません')

  const tagIds = new Set<string>()
  const tags: Tag[] = raw.tags.map((t, n) => {
    const where = `タグ ${n + 1} 件目`
    if (!isObj(t)) fail(`${where}が壊れています`)
    if (!isStr(t.id) || !t.id) fail(`${where}の ID が不正です`)
    if (tagIds.has(t.id)) fail(`${where}の ID が重複しています`)
    if (!isStr(t.name) || !t.name.trim()) fail(`${where}の名前が不正です`)
    if (!isStr(t.reading) || !t.reading) fail(`${where}のよみがなが不正です`)
    if (!isColorKey(t.color)) fail(`${where}の色が不正です`)
    if (!isNum(t.createdAt)) fail(`${where}の作成日時が不正です`)
    tagIds.add(t.id)
    return { id: t.id, name: t.name, reading: t.reading, color: t.color, createdAt: t.createdAt }
  })

  const itemIds = new Set<string>()
  const items: Item[] = raw.items.map((i, n) => {
    const where = `作品 ${n + 1} 件目`
    if (!isObj(i)) fail(`${where}が壊れています`)
    if (!isStr(i.id) || !i.id) fail(`${where}の ID が不正です`)
    if (itemIds.has(i.id)) fail(`${where}の ID が重複しています`)
    if (!SITES.has(i.site as Site)) fail(`${where}のサイトが不正です`)
    if (!isStr(i.url) || !/^https?:\/\//i.test(i.url)) fail(`${where}の URL が不正です`)
    if (i.workId !== null && !isStr(i.workId)) fail(`${where}の作品IDが不正です`)
    if (i.thumbnail !== null && !isStr(i.thumbnail)) fail(`${where}のサムネイルが不正です`)
    if (!Array.isArray(i.tagIds) || !i.tagIds.every(isStr)) fail(`${where}のタグが不正です`)
    if (!isNum(i.createdAt) || !isNum(i.updatedAt)) fail(`${where}の日時が不正です`)
    // r18 は v1.1 で追加。古いバックアップにはないので、なければ false
    if (i.r18 !== undefined && typeof i.r18 !== 'boolean') fail(`${where}の R18 が不正です`)
    let thumbnail: Blob | null = null
    if (i.thumbnail) {
      try {
        thumbnail = dataUrlToBlob(i.thumbnail)
      } catch {
        fail(`${where}のサムネイルが壊れています`)
      }
    }
    itemIds.add(i.id)
    return {
      id: i.id,
      site: i.site as Site,
      url: i.url,
      workId: i.workId as string | null,
      thumbnail,
      // ファイル内に存在しないタグは外す
      tagIds: [...new Set(i.tagIds as string[])].filter((id) => tagIds.has(id)),
      r18: i.r18 === true,
      createdAt: i.createdAt,
      updatedAt: i.updatedAt,
    }
  })

  return { exportedAt, tags, items }
}

/**
 * データを全部置き換える（1つのトランザクション。途中で失敗したら元のまま）。
 * 最終バックアップ日は、読み込んだファイルを書き出した日時にする（今のデータはそのファイルと同じため）。
 */
export async function importBackup(db: AsmrDb, data: BackupData): Promise<void> {
  await db.transaction('rw', db.items, db.tags, db.meta, async () => {
    await db.items.clear()
    await db.tags.clear()
    await db.tags.bulkAdd(data.tags)
    await db.items.bulkAdd(data.items)
    await db.meta.put({ key: 'lastBackupAt', value: data.exportedAt.getTime() })
  })
}

export async function getLastBackupAt(db: AsmrDb): Promise<number | null> {
  const m = await db.meta.get('lastBackupAt')
  return m?.key === 'lastBackupAt' ? m.value : null
}

export async function markBackedUp(db: AsmrDb, at = Date.now()): Promise<void> {
  await db.meta.put({ key: 'lastBackupAt', value: at })
}
