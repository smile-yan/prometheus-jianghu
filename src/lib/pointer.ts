export interface Point {
  x: number
  y: number
}

export function viewportCenter(): Point {
  if (typeof window === 'undefined') return { x: 0, y: 0 }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
}

export function centerOf(element: Element | null | undefined): Point {
  const rect = element?.getBoundingClientRect()
  if (rect) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  return viewportCenter()
}

/**
 * 取事件坐标做特效落点；键盘触发 click 时坐标为 0，退回元素中心，避免特效飞到左上角。
 */
export function pointFromEvent(
  event: { clientX: number; clientY: number },
  element?: Element | null,
): Point {
  if (event.clientX !== 0 || event.clientY !== 0) {
    return { x: event.clientX, y: event.clientY }
  }
  return centerOf(element)
}
