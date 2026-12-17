import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { getChapter, getVolume } from '@/domain/catalog'
import { isVolumeCleared, nextChapterId } from '@/domain/progress'
import type { ChapterRun } from '@/domain/session'
import { sfx } from '@/effects/sfx'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

/** 章节结算：全对且首次通过时发全通赏、解锁兵器谱并开启下一章/论剑台。 */
export function ChapterEndCard({ run }: { run: ChapterRun }) {
  const progress = useGameStore((state) => state.progress)
  const retryChapter = useGameStore((state) => state.retryChapter)

  const chapter = getChapter(run.chapterId)
  if (!chapter) return null

  const bad = run.wrong
  const total = run.qids.length
  const perfect = bad === 0

  let seal: string
  let title: string
  let sub: string
  if (perfect && run.wasCleared) {
    seal = '熟'
    title = '重温完毕'
    sub = '这一页残页又过了一遍，招式更熟了。'
  } else if (perfect) {
    seal = '悟'
    title = '残页已悟'
    sub = `本轮 ${total} 式全数破尽，这一页残页归你了。`
  } else {
    seal = '未'
    title = '尚有招式未破'
    sub = `本轮破了 ${run.correct} 式，未破的 ${bad} 式已记入错题簿，可闭关重修后再战。`
  }

  const nextChapter = nextChapterId(chapter)
  const volume = getVolume(chapter.vol)
  const canBoss = volume ? isVolumeCleared(volume, progress) : false

  const actions: ReactNode[] = []
  if (!perfect) {
    actions.push(
      <button
        key="retry"
        className="btn btn-primary"
        type="button"
        data-action="retry-chapter"
        onClick={() => {
          sfx.click()
          retryChapter()
        }}
      >
        再战未破之招
      </button>,
    )
  }
  actions.push(
    <Link key="back" className="btn" to={paths.volume(chapter.vol)}>
      回到本卷
    </Link>,
  )
  if (perfect) {
    if (nextChapter) {
      actions.push(
        <Link key="next" className="btn btn-primary" to={paths.chapter(nextChapter)}>
          下一页残页 →
        </Link>,
      )
    } else if (canBoss) {
      actions.push(
        <Link key="boss" className="btn btn-primary" to={paths.boss(chapter.vol)}>
          上论剑台 →
        </Link>,
      )
    }
  }

  return (
    <div className={`endcard ${perfect ? 'perfect' : 'partial'}`}>
      <div className="end-seal">{seal}</div>
      <h3>{title}</h3>
      <p className="end-sub">{sub}</p>
      <div className="end-stats">
        <div>
          <span>破招</span>
          <strong>
            {run.correct} / {total}
          </strong>
        </div>
        <div>
          <span>本轮修为</span>
          <strong>+{run.xp}</strong>
        </div>
        {run.clearBonus ? (
          <div>
            <span>其中 · 全通赏</span>
            <strong>+{run.clearBonus}</strong>
          </div>
        ) : null}
      </div>
      {run.newCodex.length > 0 ? (
        <div className="loot">
          <span className="loot-tag">入兵器谱</span>
          {run.newCodex.map((entry) => (
            <span className="loot-item" key={entry.name}>
              {entry.name}
              <small>{entry.alias}</small>
            </span>
          ))}
        </div>
      ) : null}
      <div className="end-actions">{actions}</div>
    </div>
  )
}
