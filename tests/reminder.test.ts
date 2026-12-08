import { describe, expect, it } from 'vitest'
import { backupReminderDays } from '../src/domain/reminder'

const DAY = 24 * 60 * 60 * 1000
const now = Date.UTC(2026, 11, 31)

describe('backupReminderDays', () => {
  it('作品がなければ出さない', () => {
    expect(backupReminderDays(null, null, now)).toBeNull()
    expect(backupReminderDays(now - 100 * DAY, null, now)).toBeNull()
  })
  it('最後のバックアップから30日以上なら日数を返す', () => {
    expect(backupReminderDays(now - 29 * DAY, now - 200 * DAY, now)).toBeNull()
    expect(backupReminderDays(now - 30 * DAY, now - 200 * DAY, now)).toBe(30)
    expect(backupReminderDays(now - 45.5 * DAY, now - 200 * DAY, now)).toBe(45)
  })
  it('一度もバックアップしていなければ最初の登録から数える', () => {
    expect(backupReminderDays(null, now - 3 * DAY, now)).toBeNull()
    expect(backupReminderDays(null, now - 31 * DAY, now)).toBe(31)
  })
})
