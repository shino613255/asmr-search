import { useRegisterSW } from 'virtual:pwa-register/react'

/** 新しいバージョンが公開されたときに表示する案内（設計書 第10章） */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // 起動中も1時間ごとに更新を確認する
      if (registration) {
        setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000)
      }
    },
  })

  if (!needRefresh) return null
  return (
    <div className="update-bar" role="status">
      <span>新しいバージョンがあります</span>
      <button className="btn" onClick={() => setNeedRefresh(false)}>
        あとで
      </button>
      <button className="btn btn--primary" onClick={() => updateServiceWorker(true)}>
        更新
      </button>
    </div>
  )
}
