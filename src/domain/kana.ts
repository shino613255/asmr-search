// よみがな・タグ名の正規化（設計書 8.3 / 8.2(3)）

/** カタカナをひらがなにする（ヴ→ゔ、ヵ→ゕ なども含む。ヷ〜ヺ・ー はそのまま） */
export function katakanaToHiragana(s: string): string {
  return s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
}

/**
 * よみがなを正規化する
 * 1. 前後の空白を取り除く
 * 2. カタカナはひらがなにする（半角カナも全角にしてから変換）
 * 3. 全角英数字は半角に、英字は小文字にする
 */
export function normalizeReading(input: string): string {
  // NFKC: 全角英数字→半角、半角カナ→全角カナ、全角スペース→半角スペース
  const nfkc = input.normalize('NFKC').trim()
  return katakanaToHiragana(nfkc).toLowerCase()
}

/** 正規化済みのよみがなに使える文字：ひらがな・長音・英数字・空白 */
const READING_PATTERN = /^[ぁ-ゖゝゞー0-9a-z ]+$/

/** よみがなとして使えない文字が含まれていればエラーメッセージを返す */
export function validateReading(input: string): string | null {
  const r = normalizeReading(input)
  if (!r) return 'よみがなを入力してください'
  if (!READING_PATTERN.test(r)) return 'よみがなは、ひらがな・カタカナ・英数字で入力してください'
  return null
}

/** タグ名の重複チェック用キー（大文字小文字・全角半角の違いを同じとみなす） */
export function nameKey(name: string): string {
  return name.normalize('NFKC').trim().toLowerCase()
}

/** タグ名を整える（前後の空白を取り除く） */
export function normalizeName(name: string): string {
  return name.trim()
}
