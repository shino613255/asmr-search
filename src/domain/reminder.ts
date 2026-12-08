// バックアップの催促（設計書 F-16）

export const REMIND_AFTER_DAYS = 30
const DAY = 24 * 60 * 60 * 1000

/**
 * 案内を出すべきなら、最後のバックアップ（一度もなければ最初の作品の登録）からの日数を返す。
 * 出さなくてよければ null。
 * - 作品が1件もなければ出さない
 * - 一度もバックアップしていない場合は、最初の作品を登録してから30日たったら出す
 */
export function backupReminderDays(
  lastBackupAt: number | null,
  oldestItemCreatedAt: number | null,
  now = Date.now(),
): number | null {
  if (oldestItemCreatedAt === null) return null
  const base = lastBackupAt ?? oldestItemCreatedAt
  const days = Math.floor((now - base) / DAY)
  return days >= REMIND_AFTER_DAYS ? days : null
}
