// IndexedDB（Dexie）の定義（設計書 9.2）
import Dexie, { type EntityTable } from 'dexie'
import type { Item, Meta, Tag } from '../domain/types'

export class AsmrDb extends Dexie {
  items!: EntityTable<Item, 'id'>
  tags!: EntityTable<Tag, 'id'>
  meta!: EntityTable<Meta, 'key'>

  constructor(name = 'asmr-search') {
    super(name)
    this.version(1).stores({
      items: '&id, site, workId, url, createdAt, *tagIds',
      tags: '&id, reading, name',
      meta: '&key',
    })
  }
}

export const db = new AsmrDb()
