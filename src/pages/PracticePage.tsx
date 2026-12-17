import { useLayoutEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { DuelPanel } from '@/components/duel/DuelPanel'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

/**
 * 闭关重修：以进入时的错题为快照开一局，答对一题即从错题簿划去。
 * 只有“没有进行中的闭关且错题簿为空”时才重定向回错题簿，保证答对最后一题仍能看到结算。
 */
export function PracticePage() {
  useDocumentTitle('闭关重修')
  const progress = useGameStore((state) => state.progress)
  const run = useGameStore((state) => state.run)
  const startPracticeRun = useGameStore((state) => state.startPracticeRun)

  const activeRun = run && run.mode === 'practice' ? run : null
  const hasWrong = progress.wrong.length > 0

  useLayoutEffect(() => {
    if (hasWrong && !activeRun) startPracticeRun()
  }, [hasWrong, activeRun, startPracticeRun])

  if (!activeRun && !hasWrong) {
    return <Navigate to={paths.wrong} replace />
  }

  return (
    <>
      <div className="crumbs">
        <Link to={paths.home}>山门</Link>
        <span>/</span>
        <Link to={paths.wrong}>错题簿</Link>
        <span>/</span>
        <em>闭关重修</em>
      </div>

      <div className="chapter-head">
        <div className="chapter-seal">修</div>
        <div>
          <h2>闭关重修</h2>
          <p>把走火入魔的招式逐一拆破 · 答对即从错题簿划去</p>
        </div>
      </div>

      <section className="duel-panel wide" id="duel" aria-label="闭关重修">
        {activeRun ? <DuelPanel run={activeRun} /> : null}
      </section>
    </>
  )
}
