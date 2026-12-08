// 絞り込みの状態（設計書 8.2(1)）
// アプリを開いている間だけ保持する（画面を移動しても残り、起動し直すと全件表示に戻る）
import { useSyncExternalStore } from 'react'

let selected: string[] = []
const listeners = new Set<() => void>()

function emit() {
  for (const l of listeners) l()
}

export function toggleFilterTag(id: string) {
  selected = selected.includes(id) ? selected.filter((t) => t !== id) : [...selected, id]
  emit()
}

export function clearFilter() {
  if (selected.length === 0) return
  selected = []
  emit()
}

export function useFilter(): string[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => selected,
  )
}
