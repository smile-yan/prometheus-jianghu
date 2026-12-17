import { RichText } from '@/components/ui/RichText'
import type { Chapter } from '@/domain/types'

/** 宣纸卷轴讲义：按块渲染段落、代码、比方与心法口诀。 */
export function LessonView({ chapter }: { chapter: Chapter }) {
  const { lesson } = chapter
  return (
    <article className="scroll-paper">
      <span className="paper-stamp" aria-hidden="true">
        <i>秘</i>
        <i>籍</i>
      </span>
      <div className="lesson-kicker">秘籍残页 · {chapter.tag}</div>
      <h3 className="lesson-title">{lesson.title}</h3>
      {lesson.blocks.map((block, index) => {
        if ('code' in block) {
          return (
            <pre className="code" key={index}>
              <code>{block.code}</code>
            </pre>
          )
        }
        if ('analogy' in block) {
          return (
            <div className="analogy" key={index}>
              <span className="tag">比方</span>
              <p>
                <RichText text={block.analogy} />
              </p>
            </div>
          )
        }
        if ('mantra' in block) {
          return (
            <div className="mantra" key={index}>
              <span className="mantra-seal">诀</span>
              <p>
                <RichText text={block.mantra} />
              </p>
            </div>
          )
        }
        return (
          <p className="lp" key={index}>
            <RichText text={block.p} />
          </p>
        )
      })}
    </article>
  )
}
