// 外部アプリやページを開く処理（設計書 8.4）
// 実機検証の結果、YouTube は https の URL を開くだけでアプリが開くと分かった（V-02）。
// DLsite Sound は作品を直接開く手段がない（V-01）。サイトごとの開き方は M5 で追加する。

/** Safari（または既定のブラウザ）でページを開く */
export function openInBrowser(url: string): void {
  window.open(url, '_blank', 'noopener')
}

/** ホーム画面から全画面で起動しているか */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}
