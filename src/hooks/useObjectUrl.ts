import { useEffect, useState } from 'react'

/** Blob から表示用の URL を作り、使い終わったら解放する */
export function useObjectUrl(blob: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!blob) {
      // Blob から URL を作る（外部リソース）ため effect で行う。解放も effect の後始末で行う
      // oxlint-disable-next-line react/set-state-in-effect
      setUrl(null)
      return
    }
    const u = URL.createObjectURL(blob)
    // oxlint-disable-next-line react/set-state-in-effect
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}
