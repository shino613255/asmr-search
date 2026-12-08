import { describe, expect, it } from 'vitest'
import { sortTags } from '../src/domain/sort'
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
