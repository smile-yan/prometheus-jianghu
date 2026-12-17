import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** 切换页面时回到顶部（原版由每次 render 里的 window.scrollTo 完成）。 */
export function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}
