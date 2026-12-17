import { Link } from 'react-router-dom'
import { volumes } from '@/data'
import { getBoss } from '@/domain/catalog'
import type { BossRun } from '@/domain/session'
import { sfx } from '@/effects/sfx'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

/** 论剑结算：得胜首次通关发论剑赏并解锁下一卷；惜败可原地重整再战。 */
export function BossEndCard({ run }: { run: BossRun }) {
  const retryBoss = useGameStore((state) => state.retryBoss)
  const boss = getBoss(run.volumeId)
  if (!boss) return null

  const win = run.win
  const nextVolume = win
    ? volumes.find((volume) => volume.id === boss.vol + 1 && !volume.coming)
    : undefined

  return (
    <div className={`endcard boss-end ${win ? 'perfect' : 'partial'}`}>
      <div className="end-seal">{win ? '胜' : '退'}</div>
      <h3>{win ? '论剑得胜' : '惜败退下'}</h3>
      <p className="end-sub">
        {win
          ? `守关人「${boss.name}」化作一滩墨迹。${boss.lines.defeat}`
          : '气血耗尽，或招式用尽。调息片刻，再来拆招。'}
      </p>
      <div className="end-stats">
        <div>
          <span>破招</span>
          <strong>
            {run.correct} / {run.qids.length}
          </strong>
        </div>
        <div>
          <span>余下气血</span>
          <strong>
            {Math.max(0, run.playerHp)} / {boss.playerHp}
          </strong>
        </div>
        <div>
          <span>本轮修为</span>
          <strong>+{run.xp}</strong>
        </div>
      </div>
      {run.clearBonus ? (
        <div className="loot">
          <span className="loot-tag">论剑赏 · 已计入</span>
          <span className="loot-item">+{run.clearBonus} 修为</span>
        </div>
      ) : null}
      <div className="end-actions">
        {win ? (
          <>
            <Link className="btn btn-primary" to={paths.home}>
              回到山门
            </Link>
            {nextVolume ? (
              <Link className="btn" to={paths.volume(nextVolume.id)}>
                下一卷 · {nextVolume.title} →
              </Link>
            ) : (
              <Link className="btn" to={paths.codex}>
                翻兵器谱
              </Link>
            )}
          </>
        ) : (
          <>
            <button
              className="btn btn-primary"
              type="button"
              data-action="retry-boss"
              onClick={() => {
                sfx.click()
                retryBoss()
              }}
            >
              再上论剑台
            </button>
            <Link className="btn" to={paths.volume(boss.vol)}>
              回去读残页
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
