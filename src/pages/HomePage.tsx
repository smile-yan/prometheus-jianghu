import { Link } from 'react-router-dom'
import { codex, volumes } from '@/data'
import { VolumeCard } from '@/components/home/VolumeCard'
import {
  countClearedChapters,
  isCodexOpen,
  nextGoal,
  nextRealm,
  realmOf,
  totalChapterCount,
} from '@/domain/progress'
import { sfx } from '@/effects/sfx'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

/** 山门（首页）：当前境界、四卷入口与下一步指引。 */
export function HomePage() {
  useDocumentTitle()
  const progress = useGameStore((state) => state.progress)
  const resetProgress = useGameStore((state) => state.resetProgress)

  const realm = realmOf(progress.xp)
  const upcoming = nextRealm(progress.xp)
  const goal = nextGoal(progress)
  const clearedCount = countClearedChapters(progress)
  const codexGot = codex.filter((entry) => isCodexOpen(entry, progress)).length

  const handleReset = (): void => {
    if (window.confirm('确定要清空全部修为、残页与兵器谱，重新踏入江湖吗？')) {
      resetProgress()
    }
  }

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="kicker">武侠风 Prometheus 修行录</p>
          <h1 className="hero-title">
            <span className="hero-en">Prometheus</span>
            <span className="hero-cn">江湖录</span>
          </h1>
          <p className="lead">
            一卷残页，四件兵器。读秘籍、拆招式、上论剑台——从「初窥门径」的布衣，一路练到「一代宗师」。
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to={goal.to} onClick={() => sfx.click()}>
              {goal.label} <span className="btn-arrow">→</span>
            </Link>
            <Link className="btn" to={paths.codex}>
              翻兵器谱
            </Link>
          </div>
        </div>

        <div className="hero-card">
          <div className="disc">
            <div className="disc-ring" />
            <div className="disc-body">
              <span className="disc-label">当 前 境 界</span>
              <strong className="disc-realm">{realm.name}</strong>
              <span className="disc-note">{realm.note}</span>
            </div>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <span>修为</span>
              <strong>
                {progress.xp}
                {upcoming ? <em>/{upcoming.xp}</em> : <em> 圆满</em>}
              </strong>
            </div>
            <div className="stat">
              <span>已悟残页</span>
              <strong>
                {clearedCount}
                <em>/{totalChapterCount}</em>
              </strong>
            </div>
            <div className="stat">
              <span>兵器谱</span>
              <strong>
                {codexGot}
                <em>/{codex.length}</em>
              </strong>
            </div>
            <div className="stat">
              <span>最高连击</span>
              <strong>×{progress.bestCombo}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="volumes" aria-label="四卷残页">
        {volumes.map((volume) => (
          <VolumeCard key={volume.id} volume={volume} progress={progress} />
        ))}
      </section>

      <footer className="foot">
        进度只存在这台设备的浏览器里 ·{' '}
        <button className="link-btn" type="button" data-action="reset" onClick={handleReset}>
          重入江湖（清空进度）
        </button>
      </footer>
    </>
  )
}
