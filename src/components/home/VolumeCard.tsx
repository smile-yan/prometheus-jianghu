import { Link } from 'react-router-dom'
import { getChapter } from '@/domain/catalog'
import { isVolumeUnlocked, type Progress } from '@/domain/progress'
import type { Volume } from '@/domain/types'
import { paths } from '@/routes/paths'

interface Props {
  volume: Volume
  progress: Progress
}

/** 山门里的卷卡：已解锁可点击进入；未解锁 / 封存中展示封条。 */
export function VolumeCard({ volume, progress }: Props) {
  const unlocked = isVolumeUnlocked(volume, progress)
  const cleared = unlocked && progress.bosses[String(volume.id)] === true
  const className = `vol${unlocked ? '' : ' locked'}${cleared ? ' cleared' : ''}`

  const content = (
    <>
      <div className="vol-seal">{volume.numeral}</div>
      <div className="vol-body">
        <h3>
          {volume.title}
          {cleared ? <span className="vol-done">已通</span> : null}
        </h3>
        <p className="vol-epi">{volume.epigraph}</p>
        <p className="vol-desc">{volume.desc}</p>
        {unlocked ? (
          <div className="vol-chips">
            {volume.chapters.map((chapterId) => {
              const chapter = getChapter(chapterId)
              if (!chapter) return null
              const done = progress.cleared[chapterId] === true
              return (
                <span className={`chip ${done ? 'cleared' : 'open'}`} key={chapterId}>
                  {chapter.idx}. {chapter.name}
                  {done ? ' ✓' : ''}
                </span>
              )
            })}
            <span
              className={`chip boss ${progress.bosses[String(volume.id)] ? 'cleared' : 'open'}`}
            >
              论剑台{progress.bosses[String(volume.id)] ? ' · 胜 ✓' : ''}
            </span>
          </div>
        ) : null}
      </div>
    </>
  )

  if (unlocked) {
    return (
      <Link
        className={className}
        to={paths.volume(volume.id)}
        aria-label={`进入卷${volume.numeral} ${volume.title}`}
      >
        {content}
        <span className="vol-go">入卷 →</span>
      </Link>
    )
  }

  return (
    <div className={className} aria-disabled="true">
      {content}
      <div className="vol-lock">
        {volume.coming ? '残页封存' : '未启封'}
        <small>{volume.coming ? '后续篇章 · 待续' : '先胜上一卷论剑台'}</small>
      </div>
    </div>
  )
}
