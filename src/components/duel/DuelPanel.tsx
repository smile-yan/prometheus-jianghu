import { getQuestionEntry } from '@/domain/catalog'
import type { Run } from '@/domain/session'
import { BossEndCard } from './BossEndCard'
import { ChapterEndCard } from './ChapterEndCard'
import { DuelTop } from './DuelTop'
import { FeedbackPanel } from './FeedbackPanel'
import { PracticeEndCard } from './PracticeEndCard'
import { QuestionCard } from './QuestionCard'

/**
 * 拆招面板：根据当前局状态渲染题目、反馈或结算卡。
 * 章节 / 论剑 / 闭关共用这一套作答交互。
 */
export function DuelPanel({ run }: { run: Run }) {
  if (run.finished) {
    if (run.mode === 'chapter') return <ChapterEndCard run={run} />
    if (run.mode === 'boss') return <BossEndCard run={run} />
    return <PracticeEndCard run={run} />
  }

  const entry = getQuestionEntry(run.qids[run.idx])
  if (!entry) {
    return (
      <div className="empty">
        <h3>残页散佚</h3>
        <p>这一式的题目已不在题库中，请回到山门重新开始。</p>
      </div>
    )
  }

  return (
    <>
      <DuelTop run={run} />
      <QuestionCard key={`${run.id}:${run.idx}`} run={run} question={entry.question} />
      <div id="fbSlot" aria-live="polite">
        {run.feedback ? <FeedbackPanel run={run} question={entry.question} /> : null}
      </div>
    </>
  )
}
