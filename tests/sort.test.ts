import { describe, expect, it } from 'vitest'
import { filterItems, groupItems, itemTags, sortTags } from '../src/domain/sort'
import type { Tag } from '../src/domain/types'

const tag = (name: string, reading: string, createdAt = 0): Tag => ({
  id: name + createdAt,
  name,
  reading,
  color: 'red',
  createdAt,
})

describe('sortTags', () => {
  it('漢字のタグもよみがなの順に並ぶ', () => {
    const tags = [tag('耳かき', 'みみかき'), tag('添い寝', 'そいね'), tag('囁き', 'ささやき'), tag('咀嚼音', 'そしゃくおん')]
    expect(sortTags(tags).map((t) => t.name)).toEqual(['囁き', '添い寝', '咀嚼音', '耳かき'])
  })

  it('よみがなが同じなら名前、それも同じなら作成日時の順', () => {
    const tags = [tag('B', 'x', 2), tag('A', 'x', 3), tag('A', 'x', 1)]
    expect(sortTags(tags).map((t) => `${t.name}${t.createdAt}`)).toEqual(['A1', 'A3', 'B2'])
  })

  it('元の配列は変更しない', () => {
    const tags = [tag('b', 'b'), tag('a', 'a')]
    sortTags(tags)
    expect(tags[0].name).toBe('b')
  })
})

describe('groupItems（設計書 8.3 の例）', () => {
  const sasayaki = { ...tag('囁き', 'ささやき'), id: 's' }
  const soine = { ...tag('添い寝', 'そいね'), id: 'n' }
  const mimikaki = { ...tag('耳かき', 'みみかき'), id: 'm' }
  const sorted = sortTags([mimikaki, soine, sasayaki])
  const A = { name: 'A', tagIds: ['n', 'm'], createdAt: 1 }
  const B = { name: 'B', tagIds: ['s'], createdAt: 2 }
  const C = { name: 'C', tagIds: ['m'], createdAt: 3 }
  const D = { name: 'D', tagIds: [], createdAt: 4 }

  it('代表タグの順にグループ分けし、タグなしは最後', () => {
    const groups = groupItems([A, B, C, D], sorted)
    expect(groups.map((g) => [g.tag?.name ?? 'タグなし', g.items.map((i) => i.name)])).toEqual([
      ['囁き', ['B']],
      ['添い寝', ['A']],
      ['耳かき', ['C']],
      ['タグなし', ['D']],
    ])
  })

  it('同じグループ内は新しく登録した順', () => {
    const old = { name: 'old', tagIds: ['s'], createdAt: 1 }
    const mid = { name: 'mid', tagIds: ['s', 'm'], createdAt: 5 }
    const neu = { name: 'new', tagIds: ['s'], createdAt: 9 }
    const groups = groupItems([old, neu, mid], sorted)
    expect(groups[0].items.map((i) => i.name)).toEqual(['new', 'mid', 'old'])
  })

  it('削除済みのタグIDは無視する（すべて無効ならタグなし）', () => {
    const X = { name: 'X', tagIds: ['deleted', 'm'], createdAt: 1 }
    const Y = { name: 'Y', tagIds: ['deleted'], createdAt: 2 }
    const groups = groupItems([X, Y], sorted)
    expect(groups.map((g) => g.tag?.name ?? 'タグなし')).toEqual(['耳かき', 'タグなし'])
  })

  it('0件のグループは作らない', () => {
    expect(groupItems([], sorted)).toEqual([])
  })

  it('絞り込みは AND', () => {
    expect(filterItems([A, B, C, D], []).length).toBe(4)
    expect(filterItems([A, B, C, D], ['m']).map((i) => i.name)).toEqual(['A', 'C'])
    expect(filterItems([A, B, C, D], ['m', 'n']).map((i) => i.name)).toEqual(['A'])
    expect(filterItems([A, B, C, D], ['m', 's'])).toEqual([])
  })

  it('作品のタグをタグの並び順で返す', () => {
    expect(itemTags(['m', 's', 'deleted'], sorted).map((t) => t.name)).toEqual(['囁き', '耳かき'])
  })
})
