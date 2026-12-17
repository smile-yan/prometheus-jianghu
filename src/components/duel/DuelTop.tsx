import type { Run } from '@/domain/session'
import { cn } from '@/lib/format'

/** 拆招面板顶部：论剑显示招式进度，章节/闭关显示连对圆点。 */
export function DuelTop({ run }: { run: Run }) {
  if (run.mode === 'boss') {
    return (
      <div className="duel-top">
        <span className="duel-mode">
          论剑 · 第 {cn(run.idx + 1)} 招 / 共 {cn(run.qids.length)} 招
        </span>
      </div>
    )
  }

  const label = run.mode === 'practice' ? '闭关 · 重修' : '接招'
  return (
    <div className="duel-top">
      <span className="duel-mode">{label}</span>
      <span className="dots" aria-hidden="true">
        {run.qids.map((questionId, index) => {
          let className = ''
          if (run.results[index] === true) className = 'ok'
          else if (run.results[index] === false) className = 'bad'
          else if (index === run.idx) className = 'cur'
          return <i key={questionId} className={className} />
        })}
      </span>
    </div>
  )
}
