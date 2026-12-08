import { describe, expect, it } from 'vitest'
import { duplicateKey, extractUrl, parseUrl } from '../src/domain/url'
import { openTarget } from '../src/domain/open'

const ID = 'jNQXAC9IVRw'

describe('parseUrl: YouTube', () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=30s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}&list=abc`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=xyz`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}?feature=share`,
    `https://www.youtube.com/embed/${ID}`,
    `http://www.youtube.com/watch?v=${ID}`,
  ])('%s', (input) => {
    expect(parseUrl(input)).toEqual({
      ok: true,
      site: 'youtube',
      url: `https://www.youtube.com/watch?v=${ID}`,
      workId: ID,
    })
  })

  it('動画IDが取れない URL はエラー', () => {
    expect(parseUrl('https://www.youtube.com/@channel')).toEqual({ ok: false, error: '動画のURLを入力してください' })
    expect(parseUrl('https://www.youtube.com/watch?v=short')).toMatchObject({ ok: false })
    expect(parseUrl('https://www.youtube.com/playlist?list=PL123')).toMatchObject({ ok: false })
  })
})

describe('parseUrl: DLsite', () => {
  it('作品ページから作品番号を取り出し、クエリとハッシュを取り除く', () => {
    expect(parseUrl('https://www.dlsite.com/maniax/work/=/product_id/RJ01775498.html?locale=ja_JP#top')).toEqual({
      ok: true,
      site: 'dlsite',
      url: 'https://www.dlsite.com/maniax/work/=/product_id/RJ01775498.html',
      workId: 'RJ01775498',
    })
  })

  it('6桁の作品番号や他のフロアも対応', () => {
    expect(parseUrl('https://www.dlsite.com/home/work/=/product_id/RJ123456.html')).toMatchObject({
      site: 'dlsite',
      workId: 'RJ123456',
    })
  })

  it('DLsite Play の URL からも作品番号を取り出す（C-03）', () => {
    expect(parseUrl('https://play.dlsite.com/work/RJ01775498')).toMatchObject({ site: 'dlsite', workId: 'RJ01775498' })
    expect(parseUrl('https://play.dlsite.com/#/work/RJ01775498')).toMatchObject({
      site: 'dlsite',
      workId: 'RJ01775498',
      url: 'https://play.dlsite.com/#/work/RJ01775498',
    })
  })

  it('作品番号が取れなくてもエラーにしない', () => {
    expect(parseUrl('https://www.dlsite.com/maniax/')).toEqual({
      ok: true,
      site: 'dlsite',
      url: 'https://www.dlsite.com/maniax/',
      workId: null,
    })
  })
})

describe('parseUrl: Ci-en / その他', () => {
  it('Ci-en', () => {
    expect(parseUrl('https://ci-en.dlsite.com/creator/1234/article/5678')).toMatchObject({ site: 'cien', workId: null })
    expect(parseUrl('https://ci-en.net/creator/1234')).toMatchObject({ site: 'cien' })
  })

  it('その他', () => {
    expect(parseUrl('https://example.com/a?b=1')).toEqual({
      ok: true,
      site: 'other',
      url: 'https://example.com/a?b=1',
      workId: null,
    })
  })

  it('http/https 以外や URL でない文字はエラー', () => {
    expect(parseUrl('')).toMatchObject({ ok: false })
    expect(parseUrl('こんにちは')).toEqual({ ok: false, error: 'URLを確認してください' })
    expect(parseUrl('ftp://example.com')).toEqual({ ok: false, error: 'URLを確認してください' })
    expect(parseUrl('javascript:alert(1)')).toEqual({ ok: false, error: 'URLを確認してください' })
  })
})

describe('extractUrl（C-04）', () => {
  it('前後の文字を取り除いて最初の URL を取り出す', () => {
    expect(extractUrl(`【作品名】 https://youtu.be/${ID} を見て`)).toBe(`https://youtu.be/${ID}`)
    expect(extractUrl(`  https://example.com  `)).toBe('https://example.com')
  })

  it('共有テキストからも登録できる', () => {
    expect(parseUrl(`作品名\nhttps://www.dlsite.com/maniax/work/=/product_id/RJ01775498.html`)).toMatchObject({
      site: 'dlsite',
      workId: 'RJ01775498',
    })
  })
})

describe('duplicateKey', () => {
  it('YouTube は動画ID、DLsite は作品番号で判定する', () => {
    const a = parseUrl(`https://youtu.be/${ID}`)
    const b = parseUrl(`https://www.youtube.com/shorts/${ID}`)
    if (!a.ok || !b.ok) throw new Error()
    expect(duplicateKey(a)).toBe(duplicateKey(b))

    const c = parseUrl('https://www.dlsite.com/maniax/work/=/product_id/RJ01775498.html')
    const d = parseUrl('https://play.dlsite.com/work/RJ01775498')
    if (!c.ok || !d.ok) throw new Error()
    expect(duplicateKey(c)).toBe(duplicateKey(d))
  })

  it('作品番号がなければ正規化した URL で判定する', () => {
    expect(duplicateKey({ site: 'dlsite', url: 'https://www.dlsite.com/x', workId: null })).toBe(
      'url:https://www.dlsite.com/x',
    )
    expect(duplicateKey({ site: 'cien', url: 'https://ci-en.net/a', workId: null })).toBe('url:https://ci-en.net/a')
  })
})

describe('openTarget（C-01・C-02）', () => {
  it('YouTube は https の動画ページ', () => {
    expect(openTarget({ site: 'youtube', url: 'x', workId: ID })).toBe(`https://www.youtube.com/watch?v=${ID}`)
  })
  it('DLsite は作品番号があれば DLsite Play、なければ登録した URL', () => {
    expect(openTarget({ site: 'dlsite', url: 'x', workId: 'RJ01775498' })).toBe('https://play.dlsite.com/work/RJ01775498')
    expect(openTarget({ site: 'dlsite', url: 'https://www.dlsite.com/maniax/', workId: null })).toBe(
      'https://www.dlsite.com/maniax/',
    )
  })
  it('Ci-en・その他は登録した URL', () => {
    expect(openTarget({ site: 'cien', url: 'https://ci-en.net/a', workId: null })).toBe('https://ci-en.net/a')
  })
})
