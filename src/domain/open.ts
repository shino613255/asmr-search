// 外部アプリやページを開く処理（設計書 8.4）
// 実機検証の結果、YouTube は https の URL を開くだけでアプリが開くと分かった（V-02）。
// DLsite Sound は作品を直接開く手段がない（V-01）ため、DLsite Play を開く（docs/decisions.md C-02）。

/** Safari（または既定のブラウザ）でページを開く */
export function openInBrowser(url: string): void {
  window.open(url, '_blank', 'noopener')
}

/** 作品を開く先の URL（設計書 8.4、変更 C-01・C-02） */
export function openTarget(item: { site: string; url: string; workId: string | null }): string {
  if (item.site === 'youtube' && item.workId) return `https://www.youtube.com/watch?v=${item.workId}`
  if (item.site === 'dlsite' && item.workId) return `https://play.dlsite.com/work/${item.workId}`
  return item.url
}

/** 作品を開く。YouTube はアプリ、DLsite は DLsite Play、それ以外は Safari で開く */
export function openItem(item: { site: string; url: string; workId: string | null }): void {
  openInBrowser(openTarget(item))
}
