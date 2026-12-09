// URL の解析（設計書 8.4 / 8.5、変更 C-03・C-04）
import type { Site } from './types'

export type ParseResult =
  | { ok: true; site: Site; url: string; workId: string | null }
  | { ok: false; error: string }

const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'])
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/

/** 入力から最初の http(s) URL を取り出す（前後に文字が付いていても OK） */
export function extractUrl(input: string): string {
  const trimmed = input.trim()
  const m = trimmed.match(/https?:\/\/[^\s<>"'「」]+/i)
  return m ? m[0] : trimmed
}

function youtubeVideoId(u: URL): string | null {
  const host = u.hostname.toLowerCase()
  let candidate: string | null = null
  if (host === 'youtu.be') {
    candidate = u.pathname.split('/')[1] ?? null
  } else if (u.pathname === '/watch') {
    candidate = u.searchParams.get('v')
  } else {
    const m = u.pathname.match(/^\/(shorts|live|embed)\/([^/?#]+)/)
    candidate = m ? m[2] : null
  }
  return candidate && YOUTUBE_ID.test(candidate) ? candidate : null
}

function isDlsiteHost(host: string): boolean {
  return (host === 'dlsite.com' || host.endsWith('.dlsite.com')) && host !== 'ci-en.dlsite.com'
}

function isCienHost(host: string): boolean {
  return host === 'ci-en.dlsite.com' || host === 'ci-en.net' || host.endsWith('.ci-en.net')
}

function dlsiteWorkId(u: URL): string | null {
  // 例：/maniax/work/=/product_id/RJ01234567.html
  const m = u.pathname.match(/product_id\/([A-Za-z]{2}\d{6,8})/)
  if (m) return m[1].toUpperCase()
  // 例：play.dlsite.com/work/RJ01234567 、play.dlsite.com/#/work/RJ01234567（C-03）
  if (u.hostname.toLowerCase() === 'play.dlsite.com') {
    const p = `${u.pathname}${u.hash}`.match(/\/work\/([A-Za-z]{2}\d{6,8})/)
    if (p) return p[1].toUpperCase()
  }
  return null
}

/** URL を解析して、サイトの種類・正規化した URL・作品ID を返す */
export function parseUrl(input: string): ParseResult {
  const text = extractUrl(input)
  if (!text) return { ok: false, error: 'URLを入力してください' }
  let u: URL
  try {
    u = new URL(text)
  } catch {
    return { ok: false, error: 'URLを確認してください' }
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    return { ok: false, error: 'URLを確認してください' }
  }
  const host = u.hostname.toLowerCase()

  if (YOUTUBE_HOSTS.has(host)) {
    const id = youtubeVideoId(u)
    if (!id) return { ok: false, error: '動画のURLを入力してください' }
    return { ok: true, site: 'youtube', url: `https://www.youtube.com/watch?v=${id}`, workId: id }
  }

  if (isDlsiteHost(host)) {
    const workId = dlsiteWorkId(u)
    // DLsite Play はハッシュに作品番号が入るので、ハッシュは残す
    const keepHash = host === 'play.dlsite.com'
    const clean = new URL(u.href)
    clean.search = ''
    if (!keepHash) clean.hash = ''
    return { ok: true, site: 'dlsite', url: clean.href, workId }
  }

  if (isCienHost(host)) {
    return { ok: true, site: 'cien', url: u.href, workId: null }
  }

  return { ok: true, site: 'other', url: u.href, workId: null }
}

/** 二重登録の判定キー（設計書 8.5） */
export function duplicateKey(item: { site: Site; url: string; workId: string | null }): string {
  if (item.site === 'youtube' && item.workId) return `youtube:${item.workId}`
  if (item.site === 'dlsite' && item.workId) return `dlsite:${item.workId}`
  return `url:${item.url}`
}

export const SITE_NAMES: Record<Site, string> = {
  youtube: 'YouTube',
  dlsite: 'DLsite',
  cien: 'Ci-en',
  other: 'その他',
}

/** 登録画面に出す「◯◯として登録します」の文 */
export function describeParsed(r: Extract<ParseResult, { ok: true }>): string {
  switch (r.site) {
    case 'youtube':
      return 'YouTube の動画として登録します'
    case 'dlsite':
      return r.workId
        ? `DLsite の作品（${r.workId}）として登録します`
        : 'DLsite のページとして登録します（作品番号は見つかりませんでした）'
    case 'cien':
      return 'Ci-en のページとして登録します'
    case 'other':
      return 'その他のページとして登録します'
  }
}


/** 登録時の R18 の初期値。DLsite の成人向けフロア（/maniax/ など）なら true（変更 C-06） */
export function defaultR18(site: Site, url: string): boolean {
  if (site !== 'dlsite') return false
  try {
    const path = new URL(url).pathname
    return /^\/(maniax|pro|books|girls|bl)(-touch)?\//.test(path)
  } catch {
    return false
  }
}
