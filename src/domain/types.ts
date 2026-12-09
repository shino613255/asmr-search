// データ型（設計書 9.1）
import type { ColorKey } from './colors'

export type { ColorKey }

export type Site = 'youtube' | 'dlsite' | 'cien' | 'other'

export interface Item {
  id: string // crypto.randomUUID()
  site: Site
  url: string // 正規化したURL
  workId: string | null // YouTube の動画ID / DLsite の作品番号
  thumbnail: Blob | null // サムネイル画像
  tagIds: string[] // 付いているタグのID
  r18?: boolean // R18 の作品か（変更 C-06。古いデータは未設定＝false）
  createdAt: number // 登録日時（ミリ秒）。並び順に使う
  updatedAt: number
}

export interface Tag {
  id: string
  name: string // 表示名（例：耳かき）
  reading: string // よみがな（正規化済み。例：みみかき）
  color: ColorKey
  createdAt: number
}

export type Meta =
  | { key: 'lastBackupAt'; value: number }
  | { key: 'showR18'; value: boolean } // R18 の作品を表示するか（未設定＝表示する）
