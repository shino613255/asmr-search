// タグの18色（設計書 8.6）。データには色コードではなくキーを保存する。

export const COLOR_KEYS = [
  'red', 'orange', 'yellow', 'lime', 'green', 'teal',
  'cyan', 'blue', 'indigo', 'violet', 'fuchsia', 'pink',
  'brown', 'beige', 'mint', 'lavender', 'gray', 'white',
] as const

export type ColorKey = (typeof COLOR_KEYS)[number]

export interface TagColor {
  key: ColorKey
  name: string
  hex: string
}

export const TAG_COLORS: readonly TagColor[] = [
  { key: 'red', name: '赤', hex: '#F87171' },
  { key: 'orange', name: 'オレンジ', hex: '#FB923C' },
  { key: 'yellow', name: '黄', hex: '#FACC15' },
  { key: 'lime', name: '黄緑', hex: '#A3E635' },
  { key: 'green', name: '緑', hex: '#4ADE80' },
  { key: 'teal', name: 'ティール', hex: '#2DD4BF' },
  { key: 'cyan', name: '水色', hex: '#22D3EE' },
  { key: 'blue', name: '青', hex: '#60A5FA' },
  { key: 'indigo', name: '藍', hex: '#818CF8' },
  { key: 'violet', name: '紫', hex: '#A78BFA' },
  { key: 'fuchsia', name: '赤紫', hex: '#E879F9' },
  { key: 'pink', name: 'ピンク', hex: '#F472B6' },
  { key: 'brown', name: '茶', hex: '#C08457' },
  { key: 'beige', name: 'ベージュ', hex: '#E7C9A0' },
  { key: 'mint', name: 'ミント', hex: '#A7F3D0' },
  { key: 'lavender', name: 'ラベンダー', hex: '#DDD6FE' },
  { key: 'gray', name: 'グレー', hex: '#A1A1AA' },
  { key: 'white', name: '白', hex: '#F4F4F5' },
]

/** チップの文字色（どの色でも読める濃い色） */
export const CHIP_TEXT_COLOR = '#111827'

const byKey = new Map(TAG_COLORS.map((c) => [c.key, c]))

export function isColorKey(value: unknown): value is ColorKey {
  return typeof value === 'string' && byKey.has(value as ColorKey)
}

/** キーから色コードを返す。不明なキーはグレー扱い */
export function colorHex(key: ColorKey | string): string {
  return byKey.get(key as ColorKey)?.hex ?? '#A1A1AA'
}

/** まだ使っていない色を先頭から探す。全部使っていたら最も使用数の少ない色 */
export function pickUnusedColor(used: readonly ColorKey[]): ColorKey {
  const counts = new Map<ColorKey, number>(COLOR_KEYS.map((k) => [k, 0]))
  for (const k of used) counts.set(k, (counts.get(k) ?? 0) + 1)
  let best: ColorKey = COLOR_KEYS[0]
  for (const k of COLOR_KEYS) {
    if ((counts.get(k) ?? 0) < (counts.get(best) ?? 0)) best = k
  }
  return best
}
