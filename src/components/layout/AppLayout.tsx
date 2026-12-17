import { useEffect, useLayoutEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ripple } from '@/effects/fx'
import { sfx } from '@/effects/sfx'
import { isDuelPath } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'
import { FxLayer } from './FxLayer'
import { LevelUpOverlay } from './LevelUpOverlay'
import { SceneBackdrop } from './SceneBackdrop'
import { Toast } from './Toast'
import { TopBar } from './TopBar'

/**
 * 应用外壳：背景、顶栏、路由版心与全局浮层。
 * 进入非拆招页面时清空临时局状态（与旧版“离开章节/论剑/闭关即弃局”一致）。
 */
export function AppLayout() {
  const location = useLocation()
  const leaveRunContext = useGameStore((state) => state.leaveRunContext)
  const sound = useGameStore((state) => state.progress.sound)

  useLayoutEffect(() => {
    // 启动 / 读档 / 重置后把持久化的音效开关同步给音频引擎
    sfx.setOn(sound)
  }, [sound])

  useLayoutEffect(() => {
    if (!isDuelPath(location.pathname)) leaveRunContext()
  }, [location.pathname, leaveRunContext])

  // 任意点击落下一圈淡金气劲（全站统一的水墨反馈）
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent): void => {
      ripple(event.clientX, event.clientY)
    }
    document.addEventListener('pointerdown', handlePointerDown, { passive: true })
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])

  return (
    <>
      <SceneBackdrop />
      <div className="grain" aria-hidden="true" />
      <TopBar />
      <main id="app" className="app enter" tabIndex={-1} key={location.pathname}>
        <Outlet />
      </main>
      <FxLayer />
      <LevelUpOverlay />
      <Toast />
    </>
  )
}
