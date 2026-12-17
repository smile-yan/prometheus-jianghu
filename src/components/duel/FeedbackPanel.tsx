import { RichText } from '@/components/ui/RichText'
import { willFinish, type Run } from '@/domain/session'
import type { Question } from '@/domain/types'
import { useGameStore } from '@/store/gameStore'

interface Props {
  run: Run
  question: Question
}

/** 作答后的即时反馈：破/误落印、修为变化、连击提示、心法点拨与下一步按钮。 */
export function FeedbackPanel({ run, question }: Props) {
  const nextStep = useGameStore((state) => state.nextStep)
  const feedback = run.feedback
  if (!feedback) return null

  const { ok, gained, bonus, combo, first } = feedback

  let title: string
  if (ok) {
    title = bonus ? '一气呵成！' : first ? '招式已破' : '重温此招 · 依然从容'
  } else {
    title = '走火入魔，记入错题簿'
  }

  let xpText = ''
  if (ok) {
    xpText = gained > 0 ? `+${gained} 修为` : first ? '' : '重温 · 无新增修为'
  }

  let comboLine = ''
  if (ok && combo >= 2) {
    const tail = bonus ? '一气呵成 额外 +5' : combo % 3 === 2 ? '再破一招即「一气呵成」' : ''
    comboLine = `连击 ×${combo}${tail ? ` · ${tail}` : ''}`
  }

  const finish = willFinish(run)
  let nextLabel: string
  let hint: string
  if (run.mode === 'boss' && finish) {
    nextLabel = run.bossHp <= 0 ? '收剑' : run.playerHp <= 0 ? '退下' : '收功'
    hint =
      run.bossHp <= 0
        ? '守关人已无招架之力'
        : run.playerHp <= 0
          ? '气血耗尽……'
          : '招式已尽'
  } else {
    nextLabel = finish ? '收功' : run.mode === 'boss' ? '再拆一招 →' : '再拆一式 →'
    hint = ok ? '读一遍心法，再往下走' : '记住这一处，下次不再踩'
  }

  return (
    <div className={`feedback ${ok ? 'good' : 'bad'}`}>
      <div className="fb-head">
        <span className="fb-stamp">{ok ? '破' : '误'}</span>
        <span className="fb-title">{title}</span>
        {xpText ? <span className="fb-xp">{xpText}</span> : null}
      </div>
      {comboLine ? <div className="fb-combo">{comboLine}</div> : null}
      <div className="insight">
        <span className="insight-tag">心法点拨</span>
        <p>
          <RichText text={question.explain} />
        </p>
      </div>
      <div className="fb-foot">
        <span className="fb-hint">{hint}</span>
        <button className="btn btn-primary btn-sm" id="nextBtn" type="button" onClick={nextStep}>
          {nextLabel}
        </button>
      </div>
    </div>
  )
}
