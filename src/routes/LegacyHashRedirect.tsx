import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { legacyHashToPath } from './paths'

/** 把旧版 hash 链接（如 /#/chapter/1-1）无损重定向到新版真实路径。 */
export function LegacyHashRedirect() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const target = legacyHashToPath(location.hash)
    if (target) {
      navigate(target, { replace: true })
    }
  }, [location.hash, location.pathname, location.search, navigate])

  return null
}
