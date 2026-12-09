// 設定の読み書き（meta テーブル）
import { useLiveQuery } from 'dexie-react-hooks'
import type { AsmrDb } from './db'
import { db as defaultDb } from './db'

/** R18 の作品を表示するか（未設定なら表示する） */
export async function getShowR18(database: AsmrDb = defaultDb): Promise<boolean> {
  const m = await database.meta.get('showR18')
  return m?.key === 'showR18' ? m.value : true
}

export async function setShowR18(value: boolean, database: AsmrDb = defaultDb): Promise<void> {
  await database.meta.put({ key: 'showR18', value })
}

/** 読み込み中は undefined */
export function useShowR18(): boolean | undefined {
  return useLiveQuery(() => getShowR18(), [])
}
