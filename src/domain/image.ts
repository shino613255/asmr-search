// 画像の縮小（設計書 8.7）
// 写真フォルダから選んだ画像を、長い辺が最大 800px の JPEG（画質 0.8）にする。

export const MAX_EDGE = 800
export const JPEG_QUALITY = 0.8

/** 縮小後のサイズを計算する（拡大はしない） */
export function fitSize(width: number, height: number, maxEdge = MAX_EDGE): { width: number; height: number } {
  const longEdge = Math.max(width, height)
  if (longEdge <= maxEdge) return { width, height }
  const scale = maxEdge / longEdge
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** Blob を <img> として読み込む（HEIC は Safari がデコードできる） */
function loadImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('画像を読み込めませんでした'))
    }
    img.src = url
  })
}

/** 画像を縮小して JPEG の Blob にする */
export async function resizeImage(file: Blob, maxEdge = MAX_EDGE, quality = JPEG_QUALITY): Promise<Blob> {
  const img = await loadImage(file)
  const { width, height } = fitSize(img.naturalWidth, img.naturalHeight, maxEdge)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas が使えません')
  // JPEG は透過できないため、透過部分は背景色で塗る
  ctx.fillStyle = '#0F0F14'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  if (!blob) throw new Error('画像を変換できませんでした')
  return blob
}

/** YouTube のサムネイル URL（480×360） */
export function youtubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
}

/** YouTube のサムネイルを Blob として取得する（CORS で失敗した場合は例外） */
export async function fetchYoutubeThumbnail(videoId: string): Promise<Blob> {
  const res = await fetch(youtubeThumbnailUrl(videoId), { mode: 'cors' })
  if (!res.ok) throw new Error(`サムネイルを取得できませんでした（${res.status}）`)
  return res.blob()
}

/**
 * DLsite の作品のメイン画像の URL（変更 C-05）
 * 例：RJ01775498 → https://img.dlsite.jp/modpub/images2/work/doujin/RJ01776000/RJ01775498_img_main.jpg
 * フォルダ名は作品番号を 1000 単位で切り上げた番号（桁数はそのまま）。
 */
export function dlsiteMainImageUrl(workId: string): string | null {
  const m = workId.toUpperCase().match(/^([A-Z]{2})(\d{6,8})$/)
  if (!m) return null
  const [, prefix, digits] = m
  const category: Record<string, string> = { RJ: 'doujin', RE: 'doujin', BJ: 'books', VJ: 'professional' }
  const dir = category[prefix]
  if (!dir) return null
  const folderNum = Math.ceil(Number(digits) / 1000) * 1000
  const folder = `${prefix}${String(folderNum).padStart(digits.length, '0')}`
  return `https://img.dlsite.jp/modpub/images2/work/${dir}/${folder}/${prefix}${digits}_img_main.jpg`
}

/** DLsite の作品画像を Blob として取得する（DLsite 側が許可していなければ例外） */
export async function fetchDlsiteThumbnail(workId: string): Promise<Blob> {
  const url = dlsiteMainImageUrl(workId)
  if (!url) throw new Error('この作品番号の画像の場所が分かりません')
  const res = await fetch(url, { mode: 'cors' })
  if (!res.ok) throw new Error(`画像を取得できませんでした（${res.status}）`)
  const blob = await res.blob()
  if (!blob.type.startsWith('image/')) throw new Error('画像ではありませんでした')
  // 大きい画像もあるので、写真と同じ大きさに揃える
  return resizeImage(blob)
}
