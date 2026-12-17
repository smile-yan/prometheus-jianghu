import { Link, useParams } from 'react-router-dom'
import { LockedView } from '@/components/ui/LockedView'
import { NotFoundView } from '@/components/ui/NotFoundView'
import { getBoss, getChapter, getVolume } from '@/domain/catalog'
import {
  chapterPoints,
  isVolumeCleared,
  isVolumeUnlocked,
} from '@/domain/progress'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { cn, parsePositiveInt } from '@/lib/format'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

/** 卷页：列出本卷各章残页与论剑台入口。 */
export function VolumePage() {
  const { volumeId: rawId } = useParams()
  const volumeId = parsePositiveInt(rawId)
  const progress = useGameStore((state) => state.progress)
  const volume = getVolume(volumeId)
  const unlocked = volume ? isVolumeUnlocked(volume, progress) : false

  useDocumentTitle(
    !volume ? '此路不通' : unlocked ? `卷${volume.numeral} · ${volume.title}` : '此页未启封',
  )

  if (!volume) return <NotFoundView />
  if (!unlocked) return <LockedView />

  const allClear = isVolumeCleared(volume, progress)
  const boss = getBoss(volume.boss)

  return (
    <>
      <div className="crumbs">
        <Link to={paths.home}>山门</Link>
        <span>/</span>
        <em>
          卷{volume.numeral} · {volume.title}
        </em>
      </div>

      <div className="vol-head">
        <div className="vol-seal big">{volume.numeral}</div>
        <div>
          <h2>{volume.title}</h2>
          <p className="vol-quote">{volume.epigraph}</p>
          <p>{volume.desc}</p>
        </div>
      </div>

      <div className="rows">
        {volume.chapters.map((chapterId, index) => {
          const chapter = getChapter(chapterId)
          if (!chapter) return null
          const done = progress.cleared[chapterId] === true
          const points = chapterPoints(chapter, progress)
          const total = chapter.questions.length
          const stateText = done ? '已悟 ✓' : points > 0 ? '重温' : '未悟'

          return (
            <Link className="row" to={paths.chapter(chapterId)} key={chapterId}>
              <span className="row-idx">{cn(index + 1)}</span>
              <span className="row-main">
                <span className="row-title">{chapter.name}</span>
                <span className="row-tag">
                  {chapter.tag} · 共 {total} 式
                </span>
              </span>
              <span className="row-side">
                <span className="row-prog">
                  已破 {points} / {total} 式
                </span>
                <span className={`row-state ${done ? 'cleared' : 'open'}`}>{stateText}</span>
                <span className="row-arrow">→</span>
              </span>
            </Link>
          )
        })}

        {allClear && boss ? (
          <Link className="row boss-row" to={paths.boss(volume.id)}>
            <span className="row-idx">剑</span>
            <span className="row-main">
              <span className="row-title">{boss.name}</span>
              <span className="row-tag">
                {volume.title} · 守关人 · 气血 {boss.hp} 格 · 共 {boss.questions.length} 招
              </span>
            </span>
            <span className="row-side">
              <span
                className={`row-state ${progress.bosses[String(volume.id)] ? 'cleared' : 'boss'}`}
              >
                {progress.bosses[String(volume.id)] ? '已胜 ✓' : '可挑战'}
              </span>
              <span className="row-arrow">→</span>
            </span>
          </Link>
        ) : (
          <div className="row boss-row locked" aria-disabled="true">
            <span className="row-idx">剑</span>
            <span className="row-main">
              <span className="row-title">论剑台 · 守关人未现身</span>
              <span className="row-tag">先把本卷残页全部悟透，再来叫阵</span>
            </span>
            <span className="row-side">
              <span className="row-state">未启封</span>
            </span>
          </div>
        )}
      </div>
    </>
  )
}
