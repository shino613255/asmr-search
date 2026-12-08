import { useObjectUrl } from '../hooks/useObjectUrl'
import { SITE_NAMES } from '../domain/url'
import type { Site } from '../domain/types'
import './ItemThumb.css'

interface Props {
  site: Site
  thumbnail: Blob | null
  /** 左上のサイトのマークを出すか */
  showMark?: boolean
}

const SITE_MARKS: Record<Site, string> = {
  youtube: '▶',
  dlsite: 'DL',
  cien: 'Ci',
  other: '🔗',
}

/**
 * サムネイル（4:3 固定、全体を表示）。画像がなければサイト名を出す。
 * YouTube のサムネイルも Blob で保存できると確認できた（V-03）ため、外部の画像は表示しない。
 */
export function ItemThumb({ site, thumbnail, showMark = true }: Props) {
  const blobUrl = useObjectUrl(thumbnail)
  const src = blobUrl
  return (
    <div className="item-thumb">
      {src ? (
        <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />
      ) : (
        <span className="item-thumb-placeholder">{SITE_NAMES[site]}</span>
      )}
      {showMark && (
        <span className={`site-mark site-mark--${site}`} aria-label={SITE_NAMES[site]}>
          {SITE_MARKS[site]}
        </span>
      )}
    </div>
  )
}
