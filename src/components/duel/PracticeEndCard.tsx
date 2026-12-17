import { Link } from 'react-router-dom'
import type { PracticeRun } from '@/domain/session'
import { paths } from '@/routes/paths'

/** 闭关重修结算：全部化解或带着剩余错题出关。 */
export function PracticeEndCard({ run }: { run: PracticeRun }) {
  const bad = run.wrong
  return (
    <div className={`endcard ${bad ? 'partial' : 'perfect'}`}>
      <div className="end-seal">{bad ? '毕' : '通'}</div>
      <h3>{bad ? '闭关结束' : '经脉通畅'}</h3>
      <p className="end-sub">
        {bad
          ? `点破 ${run.correct} 处，仍有 ${bad} 式未解，留在错题簿里等你再来。`
          : '错题尽数化解，可以出关再战了。'}
      </p>
      <div className="end-stats">
        <div>
          <span>化解</span>
          <strong>
            {run.correct} / {run.qids.length}
          </strong>
        </div>
        <div>
          <span>本轮修为</span>
          <strong>+{run.xp}</strong>
        </div>
      </div>
      <div className="end-actions">
        <Link className="btn btn-primary" to={paths.wrong}>
          回到错题簿
        </Link>
        <Link className="btn" to={paths.home}>
          回山门
        </Link>
      </div>
    </div>
  )
}
