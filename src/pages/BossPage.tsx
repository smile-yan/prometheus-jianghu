import { useLayoutEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DuelPanel } from '@/components/duel/DuelPanel'
import { LockedView } from '@/components/ui/LockedView'
import { NotFoundView } from '@/components/ui/NotFoundView'
import { getBoss, getVolume } from '@/domain/catalog'
import { isVolumeCleared, isVolumeUnlocked } from '@/domain/progress'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { parsePositiveInt } from '@/lib/format'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

/**
 * 论剑台：守关人气血、我方气血、嘲讽台词与拆招面板。
 * 命题、扣血、结算全部在 store 的 submitAnswer / nextStep 中完成，本页只负责呈现。
 */
export function BossPage() {
  const { volumeId: rawId } = useParams()
  const volumeId = parsePositiveInt(rawId)
  const progress = useGameStore((state) => state.progress)
  const run = useGameStore((state) => state.run)
  const startBossRun = useGameStore((state) => state.startBossRun)

  const volume = getVolume(volumeId)
  const boss = volume ? getBoss(volume.boss) : undefined
  const playable = Boolean(
    volume &&
      !volume.coming &&
      boss &&
      isVolumeUnlocked(volume, progress) &&
      isVolumeCleared(volume, progress),
  )
  const activeRun = run && run.mode === 'boss' && run.volumeId === volumeId ? run : null

  useDocumentTitle(
    !volume || (!volume.coming && !boss)
      ? '此路不通'
      : !playable
        ? '此页未启封'
        : `论剑台 · ${boss?.name ?? ''}`,
  )

  useLayoutEffect(() => {
    if (playable && volume && !activeRun) startBossRun(volume.id)
  }, [playable, volume, activeRun, startBossRun])

  if (!volume) return <NotFoundView />
  if (volume.coming) return <LockedView />
  if (!boss) return <NotFoundView />
  if (!playable) return <LockedView />

  const bossHp = activeRun ? Math.max(0, activeRun.bossHp) : boss.hp
  const playerHp = activeRun ? Math.max(0, activeRun.playerHp) : boss.playerHp
  const taunt = activeRun ? activeRun.taunt : boss.lines.intro
  const hitSeq = activeRun?.hitSeq ?? 0
  const tauntSeq = activeRun?.tauntSeq ?? 0

  return (
    <>
      <div className="crumbs">
        <Link to={paths.home}>山门</Link>
        <span>/</span>
        <Link to={paths.volume(volume.id)}>
          卷{volume.numeral} · {volume.title}
        </Link>
        <span>/</span>
        <em>论剑台</em>
      </div>

      <section className="boss-arena">
        <div className={`boss-head${hitSeq > 0 ? ' hit' : ''}`} id="bossHead" key={hitSeq}>
          <div className="boss-main">
            <span className="boss-kicker">{volume.title} · 论剑台 · 守关人</span>
            <h2 className="boss-name">{boss.name}</h2>
            <p
              className={`boss-taunt${tauntSeq > 0 ? ' bump' : ''}`}
              id="bossTaunt"
              key={tauntSeq}
            >
              「{taunt}」
            </p>
          </div>
          <div className="hp-wrap">
            <div className="hp-label">
              <span>守关人气血</span>
              <span id="bossHpText">
                {bossHp} / {boss.hp}
              </span>
            </div>
            <div className="hp-bar" id="bossHpBar">
              {Array.from({ length: boss.hp }, (_, index) => (
                <i key={index} className={`hp-seg${index < bossHp ? ' on' : ''}`} />
              ))}
            </div>
            <div className="lives" id="playerLives">
              <span>我方气血</span>
              {Array.from({ length: boss.playerHp }, (_, index) => (
                <i key={index} className={index < playerHp ? 'on' : ''} />
              ))}
            </div>
          </div>
        </div>

        <section className="duel-panel" id="duel" aria-label="论剑拆招">
          {activeRun ? <DuelPanel run={activeRun} /> : null}
        </section>
      </section>
    </>
  )
}
