import { useEffect, useState } from 'react'
import { useGameStore } from '@/store/gameStore'

/** 底部提示条：每条新提示自动显示，2.4 秒后淡出；新提示到来立即重新显示并计时。 */
export function Toast() {
  const toast = useGameStore((state) => state.toast)
  const [hiddenId, setHiddenId] = useState<number | null>(null)

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setHiddenId(toast.id), 2400)
    return () => window.clearTimeout(timer)
  }, [toast])

  const visible = toast !== null && hiddenId !== toast.id

  return (
    <div id="toast" className={`toast${visible ? ' show' : ''}`} role="status" aria-live="polite">
      {toast?.text ?? ''}
    </div>
  )
}
