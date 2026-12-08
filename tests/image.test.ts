import { describe, expect, it } from 'vitest'
import { fitSize } from '../src/domain/image'

describe('fitSize', () => {
  it('長い辺を 800px に縮小する', () => {
    expect(fitSize(1170, 2532)).toEqual({ width: 370, height: 800 })
    expect(fitSize(1600, 1200)).toEqual({ width: 800, height: 600 })
  })

  it('小さい画像は拡大しない', () => {
    expect(fitSize(480, 360)).toEqual({ width: 480, height: 360 })
  })
})
