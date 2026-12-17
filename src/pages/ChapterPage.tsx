import { useLayoutEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LessonView } from '@/components/chapter/LessonView'
import { DuelPanel } from '@/components/duel/DuelPanel'
import { LockedView } from '@/components/ui/LockedView'
import { NotFoundView } from '@/components/ui/NotFoundView'
import { getChapter, getVolume } from '@/domain/catalog'
import { isVolumeUnlocked } from '@/domain/progress'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { cn } from '@/lib/format'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

/** 修炼室：左侧宣纸讲义，右侧拆招。进入时若没有对应的一局则新开一局。 */
export function ChapterPage() {
  const { chapterId } = useParams()
  const progress = useGameStore((state) => state.progress)
  const run = useGameStore((state) => state.run)
  const startChapterRun = useGameStore((state) => state.startChapterRun)

  const chapter = getChapter(chapterId)
  const volume = chapter ? getVolume(chapter.vol) : undefined
  const unlocked = Boolean(chapter && volume && isVolumeUnlocked(volume, progress))
  const activeRun = run && run.mode === 'chapter' && run.chapterId === chapterId ? run : null

  useDocumentTitle(
    !chapter || !volume ? '此路不通' : !unlocked ? '此页未启封' : chapter.name,
  )

  useLayoutEffect(() => {
    if (chapter && unlocked && !activeRun) startChapterRun(chapter.id)
  }, [chapter, unlocked, activeRun, startChapterRun])

  if (!chapter || !volume) return <NotFoundView />
  if (!unlocked) return <LockedView />

  return (
    <>
      <div className="crumbs">
        <Link to={paths.home}>山门</Link>
        <span>/</span>
        <Link to={paths.volume(volume.id)}>
          卷{volume.numeral} · {volume.title}
        </Link>
        <span>/</span>
        <em>{chapter.name}</em>
      </div>

      <div className="chapter-head">
        <div className="chapter-seal">{cn(chapter.idx)}</div>
        <div>
          <h2>{chapter.name}</h2>
          <p>
            {chapter.tag} · 共 {chapter.questions.length} 式 · 先读左边残页，再到右边拆招
          </p>
        </div>
      </div>

      <div className="chapter-layout">
        <LessonView chapter={chapter} />
        <section className="duel-panel" id="duel" aria-label="拆招">
          {activeRun ? <DuelPanel run={activeRun} /> : null}
        </section>
      </div>
    </>
  )
}
