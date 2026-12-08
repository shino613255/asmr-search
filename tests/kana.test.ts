import { describe, expect, it } from 'vitest'
import { katakanaToHiragana, nameKey, normalizeReading, validateReading } from '../src/domain/kana'

describe('normalizeReading', () => {
  it('カタカナをひらがなにする', () => {
    expect(normalizeReading('ササヤキ')).toBe('ささやき')
    expect(normalizeReading('ヴォイス')).toBe('ゔぉいす')
    expect(katakanaToHiragana('ソイネ')).toBe('そいね')
  })

  it('半角カナも全角ひらがなにする', () => {
    expect(normalizeReading('ﾐﾐｶｷ')).toBe('みみかき')
  })

  it('前後の空白を取り除く（全角スペースも）', () => {
    expect(normalizeReading('　 みみかき  ')).toBe('みみかき')
  })

  it('全角英数字を半角小文字にする', () => {
    expect(normalizeReading('ＡＳＭＲ１')).toBe('asmr1')
    expect(normalizeReading('Binaural')).toBe('binaural')
  })

  it('長音記号は残す', () => {
    expect(normalizeReading('ボイスドラマー')).toBe('ぼいすどらまー')
  })
})

describe('validateReading', () => {
  it('ひらがな・カタカナ・英数字は通る', () => {
    expect(validateReading('みみかき')).toBeNull()
    expect(validateReading('ミミカキ')).toBeNull()
    expect(validateReading('asmr 3d')).toBeNull()
  })

  it('空はエラー', () => {
    expect(validateReading('  ')).not.toBeNull()
  })

  it('漢字や記号はエラー', () => {
    expect(validateReading('耳かき')).not.toBeNull()
    expect(validateReading('みみ!')).not.toBeNull()
  })
})

describe('nameKey', () => {
  it('大文字小文字・全角半角を同じとみなす', () => {
    expect(nameKey('ＡＳＭＲ')).toBe(nameKey('asmr'))
    expect(nameKey(' 耳かき ')).toBe(nameKey('耳かき'))
    expect(nameKey('ﾐﾐｶｷ')).toBe(nameKey('ミミカキ'))
  })
})
