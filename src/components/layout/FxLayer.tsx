import { useEffect, useRef } from 'react'
import { initFx } from '@/effects/fx'

/** 全屏特效画布：生命周期绑定到 React 根布局，卸载时自动清理动画与监听。 */
export function FxLayer() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    return initFx(canvas)
  }, [])

  return <canvas id="fx" ref={canvasRef} aria-hidden="true" />
}
