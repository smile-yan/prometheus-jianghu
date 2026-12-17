import { Link, useNavigate } from 'react-router-dom'
import { RichText } from '@/components/ui/RichText'
import { getChapter, getQuestionEntry, getVolume } from '@/domain/catalog'
import type { QuestionEntry } from '@/domain/types'
import { sfx } from '@/effects/sfx'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

function tagForEntry(entry: QuestionEntry): string {
  if (entry.chapterId) {
    const chapter = getChapter(entry.chapterId)
    const volume = chapter ? getVolume(chapter.vol) : undefined
    if (chapter && volume) return `${volume.title} · ${chapter.tag}`
  } else if (entry.bossId) {
    return '论剑台 · 守关人'
  }
  return ''
}

/** 错题簿：答错的招式会记在这里，展开可看心法点拨，也可直接进入闭关重修。 */
export function WrongBookPage() {
  useDocumentTitle('错题簿')
  const progress = useGameStore((state) => state.progress)
  const beginPractice = useGameStore((state) => state.beginPractice)
  const navigate = useNavigate()

  const items = progress.wrong
    .map((id) => getQuestionEntry(id))
    .filter((entry): entry is QuestionEntry => entry !== undefined)

  const startPractice = (): void => {
    sfx.click()
    beginPractice()
    navigate(paths.practice)
  }

  if (items.length === 0) {
    return (
      <div className="empty">
        <div className="end-seal jade">通</div>
        <h3>经脉通畅</h3>
        <p>眼下没有走火入魔的招式。去藏经阁翻几页残页吧。</p>
        <div className="empty-actions">
          <Link className="btn btn-primary" to={paths.home}>
            回山门
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="crumbs">
        <Link to={paths.home}>山门</Link>
        <span>/</span>
        <em>错题簿</em>
      </div>

      <div className="chapter-head">
        <div className="chapter-seal">误</div>
        <div>
          <h2>走火入魔 · 错题簿</h2>
          <p>共 {items.length} 式待重修 · 重修答对即自动划去</p>
        </div>
      </div>

      <div className="wrong-list">
        {items.map((entry) => (
          <details className="wrong-item" key={entry.question.id}>
            <summary>
              <span className="wrong-tag">{tagForEntry(entry)}</span>
              <span className="wrong-prompt">
                <RichText text={entry.question.prompt} />
              </span>
            </summary>
            <div className="insight">
              <span className="insight-tag">心法点拨</span>
              <p>
                <RichText text={entry.question.explain} />
              </p>
            </div>
          </details>
        ))}
      </div>

      <div className="end-actions end-actions-start">
        <button
          className="btn btn-primary"
          type="button"
          data-action="start-practice"
          onClick={startPractice}
        >
          闭关重修（{items.length} 式）
        </button>
      </div>
    </>
  )
}
