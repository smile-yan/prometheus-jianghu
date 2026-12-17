import { Link } from 'react-router-dom'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { paths } from '@/routes/paths'

/** 非法 id 或不存在的路径统一落到这里。 */
export function NotFoundView() {
  useDocumentTitle('此路不通')
  return (
    <div className="empty">
      <div className="end-seal jade">迷</div>
      <h3>此路不通</h3>
      <p>江湖上没有这一页，许是残页散佚了。</p>
      <div className="empty-actions">
        <Link className="btn btn-primary" to={paths.home}>
          回山门
        </Link>
      </div>
    </div>
  )
}
