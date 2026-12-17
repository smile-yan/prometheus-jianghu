import { Link } from 'react-router-dom'
import { codex } from '@/data'
import { getChapter, getVolume } from '@/domain/catalog'
import { isCodexOpen } from '@/domain/progress'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { cn } from '@/lib/format'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

/** 兵器谱：悟透对应残页后自动显影的词条图鉴。 */
export function CodexPage() {
  useDocumentTitle('兵器谱')
  const progress = useGameStore((state) => state.progress)
  const got = codex.filter((entry) => isCodexOpen(entry, progress)).length

  return (
    <>
      <div className="crumbs">
        <Link to={paths.home}>山门</Link>
        <span>/</span>
        <em>兵器谱</em>
      </div>

      <div className="chapter-head">
        <div className="chapter-seal gold">谱</div>
        <div>
          <h2>兵器谱</h2>
          <p>
            已显影 {got} / {codex.length} 件 · 悟透残页即可解封对应词条
          </p>
        </div>
      </div>

      <div className="codex-grid">
        {codex.map((entry, index) => {
          const open = isCodexOpen(entry, progress)
          const chapter = open ? getChapter(entry.from) : undefined
          const volume = chapter ? getVolume(chapter.vol) : undefined
          const fromText =
            chapter && volume ? `${volume.title} · 第${cn(chapter.idx)}式` : ''

          return (
            <div className={`codex-card ${open ? 'open' : 'sealed'}`} key={entry.name}>
              <div className="codex-top">
                <span className="codex-idx">{cn(index + 1)}</span>
                <span>{open ? `得自 ${fromText}` : '未 解 封'}</span>
              </div>
              <h3>{open ? entry.name : '？ ？ ？'}</h3>
              <p className="codex-alias">{open ? entry.alias : '继续修行，自会现身'}</p>
              <p className="codex-desc">
                {open ? entry.desc : '悟透对应残页后，此页兵器谱自动显影。'}
              </p>
            </div>
          )
        })}
      </div>
    </>
  )
}
