import { describe, expect, it } from 'vitest'
import { COLOR_KEYS, TAG_COLORS, colorHex, isColorKey, pickUnusedColor } from '../src/domain/colors'

describe('colors', () => {
  it('18色が定義されている', () => {
    expect(COLOR_KEYS).toHaveLength(18)
    expect(TAG_COLORS.map((c) => c.key)).toEqual([...COLOR_KEYS])
  })

  it('キーから色コードを引ける', () => {
    expect(colorHex('pink')).toBe('#F472B6')
    expect(colorHex('unknown')).toBe('#A1A1AA')
    expect(isColorKey('mint')).toBe(true)
    expect(isColorKey('#fff')).toBe(false)
  })

  it('まだ使っていない色を先頭から選ぶ', () => {
    expect(pickUnusedColor([])).toBe('red')
    expect(pickUnusedColor(['red', 'orange'])).toBe('yellow')
  })

  it('全色使用済みなら使用数が最も少ない色を選ぶ', () => {
    const used = [...COLOR_KEYS, ...COLOR_KEYS.filter((k) => k !== 'teal')]
    expect(pickUnusedColor(used)).toBe('teal')
  })
})
