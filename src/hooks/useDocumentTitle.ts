import { useEffect } from 'react'

const BASE_TITLE = 'Prometheus 江湖录'

/** 每个页面设置自己的浏览器标题；不传标题时使用站点默认标题。 */
export function useDocumentTitle(title?: string | null): void {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE_TITLE}` : BASE_TITLE
  }, [title])
}
