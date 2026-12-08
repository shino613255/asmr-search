import { describe, expect, it } from 'vitest'
import { dlsiteMainImageUrl, fitSize } from '../src/domain/image'

describe('fitSize', () => {
  it('長い辺を 800px に縮小する', () => {
    expect(fitSize(1170, 2532)).toEqual({ width: 370, height: 800 })
    expect(fitSize(1600, 1200)).toEqual({ width: 800, height: 600 })
  })

  it('小さい画像は拡大しない', () => {
    expect(fitSize(480, 360)).toEqual({ width: 480, height: 360 })
  })
})

describe('dlsiteMainImageUrl', () => {
  it('フォルダは作品番号を1000単位で切り上げる', () => {
    expect(dlsiteMainImageUrl('RJ01775498')).toBe(
      'https://img.dlsite.jp/modpub/images2/work/doujin/RJ01776000/RJ01775498_img_main.jpg',
    )
    expect(dlsiteMainImageUrl('RJ123456')).toBe(
      'https://img.dlsite.jp/modpub/images2/work/doujin/RJ124000/RJ123456_img_main.jpg',
    )
  })

  it('ちょうど1000の倍数はそのまま', () => {
    expect(dlsiteMainImageUrl('RJ01000000')).toContain('/RJ01000000/RJ01000000_img_main.jpg')
  })

  it('同人以外のフロアと不明な番号', () => {
    expect(dlsiteMainImageUrl('BJ123456')).toContain('/work/books/BJ124000/')
    expect(dlsiteMainImageUrl('VJ01000001')).toContain('/work/professional/VJ01001000/')
    expect(dlsiteMainImageUrl('XX123456')).toBeNull()
  })
})
