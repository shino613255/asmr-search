import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { getLastBackupAt } from '../domain/backup'
import { backupReminderDays } from '../domain/reminder'
import './BackupReminder.css'

/** 「あとで」を押したら、アプリを開き直すまで出さない */
let dismissedThisSession = false

/** 一覧の上部に出す、控えめなバックアップの案内（設計書 F-16） */
export function BackupReminder() {
  const [dismissed, setDismissed] = useState(dismissedThisSession)
  const days = useLiveQuery(async () => {
    const [last, oldest] = await Promise.all([getLastBackupAt(db), db.items.orderBy('createdAt').first()])
    return backupReminderDays(last, oldest?.createdAt ?? null)
  }, [])

  if (dismissed || days == null) return null
  return (
    <div className="backup-reminder" role="status">
      <span>最後のバックアップから{days}日たちました</span>
      <Link to="/settings" className="backup-reminder-go">
        バックアップする
      </Link>
      <button
        type="button"
        className="backup-reminder-close"
        aria-label="あとで"
        onClick={() => {
          dismissedThisSession = true
          setDismissed(true)
        }}
      >
        ✕
      </button>
    </div>
  )
}
