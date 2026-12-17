import { Link } from 'react-router-dom'
import { paths } from '@/routes/paths'

/** 未解锁的卷 / 章节 / 论剑台统一文案。 */
export function LockedView() {
  return (
    <div className="empty">
      <div className="end-seal">封</div>
      <h3>此页未启封</h3>
      <p>先过前一卷的论剑台，这页残页才会现身。</p>
      <div className="empty-actions">
        <Link className="btn btn-primary" to={paths.home}>
          回山门
        </Link>
      </div>
    </div>
  )
}
