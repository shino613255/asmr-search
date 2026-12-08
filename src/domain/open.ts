// 外部アプリやページを開く処理（設計書 8.4）
// M1 では実機検証ページ（V-01 / V-02）から使う低レベルの関数だけを置く。
// サイトごとの開き方は M5 でこのファイルに追加する。

/** アプリに切り替わったと判断するまでの待ち時間 */
export const APP_SWITCH_TIMEOUT_MS = 1500

export type SchemeResult = 'switched' | 'stayed'

/**
 * URL スキーム（またはユニバーサルリンク）でアプリを開こうとし、
 * 指定時間内にページが隠れた（= アプリに切り替わった）かどうかを返す。
 *
 * - 切り替わった場合：visibilitychange（hidden）または pagehide が起きる
 * - 切り替わらなかった場合：ページが表示されたままタイムアウトする
 */
export function tryOpenUrl(url: string, timeoutMs = APP_SWITCH_TIMEOUT_MS): Promise<SchemeResult> {
  return new Promise((resolve) => {
    let done = false
    const finish = (result: SchemeResult) => {
      if (done) return
      done = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('blur', onBlur)
      resolve(result)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') finish('switched')
    }
    const onHide = () => finish('switched')
    // iOS の「“YouTube”で開きますか？」ダイアログ表示中は blur だけが起きることがある。
    // blur だけでは切り替え成功と断定しない（記録用にフラグだけ立てる）。
    const onBlur = () => {
      lastBlurAt = Date.now()
    }
    const timer = setTimeout(() => finish('stayed'), timeoutMs)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onHide)
    window.addEventListener('blur', onBlur)
    window.location.href = url
  })
}

let lastBlurAt = 0

/** 直近 ms ミリ秒以内に blur が起きたか（検証ページの記録用） */
export function blurredWithin(ms: number): boolean {
  return Date.now() - lastBlurAt < ms
}

/** Safari（または既定のブラウザ）でページを開く */
export function openInBrowser(url: string): void {
  window.open(url, '_blank', 'noopener')
}

/** ホーム画面から全画面で起動しているか */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}
