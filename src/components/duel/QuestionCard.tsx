import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { RichText } from '@/components/ui/RichText'
import type { Run } from '@/domain/session'
import type { Question } from '@/domain/types'
import { sfx } from '@/effects/sfx'
import { QUESTION_KIND_LABEL, optionLetter } from '@/lib/format'
import { centerOf, pointFromEvent } from '@/lib/pointer'
import { useGameStore } from '@/store/gameStore'

interface Props {
  run: Run
  question: Question
}

/**
 * 单题作答卡：单选点击即判，多选选齐后出招，填空落笔/回车提交。
 * 由父级用 `${run.id}:${run.idx}` 作 key，换题或重开一局时本地选择状态自动归零。
 */
export function QuestionCard({ run, question }: Props) {
  const submitAnswer = useGameStore((state) => state.submitAnswer)
  const feedback = run.feedback
  const locked = run.locked

  const [selected, setSelected] = useState<number[]>([])
  const [fillValue, setFillValue] = useState('')
  const [fillInvalid, setFillInvalid] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (question.type !== 'fill' || locked) return undefined
    const timer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true })
    }, 70)
    return () => window.clearTimeout(timer)
  }, [question.type, question.id, locked])

  const kind = `${run.mode === 'boss' ? '论剑 · ' : ''}${QUESTION_KIND_LABEL[question.type]}`

  if (question.type === 'fill') {
    const submitFill = (): void => {
      if (locked) return
      const value = fillValue.trim()
      if (!value) {
        // 先归零再置位，让抖动动画在连续空提交时也能重播
        setFillInvalid(false)
        window.requestAnimationFrame(() => setFillInvalid(true))
        sfx.miss()
        inputRef.current?.focus()
        return
      }
      setFillInvalid(false)
      submitAnswer(value, centerOf(inputRef.current ?? cardRef.current))
    }

    let inputClass = 'fill-input'
    if (locked) inputClass += feedback?.ok ? ' ok' : ' bad'
    else if (fillInvalid) inputClass += ' bad'

    return (
      <div className="q-card" ref={cardRef}>
        <div className="q-kind">{kind}</div>
        <h3 className="q-title">
          <RichText text={question.prompt} />
        </h3>
        <div className="fill-row">
          <input
            id="fillInput"
            ref={inputRef}
            className={inputClass}
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={question.placeholder || '在此落笔'}
            aria-label="填空作答"
            value={fillValue}
            disabled={locked}
            onChange={(event) => {
              setFillValue(event.target.value)
              if (fillInvalid) setFillInvalid(false)
            }}
            onKeyDown={(event) => {
              // 输入法组词中的回车用于上屏，不提交答案
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                submitFill()
              }
            }}
          />
          <button
            className="btn btn-primary btn-sm"
            id="submitFill"
            type="button"
            disabled={locked}
            onClick={submitFill}
          >
            落笔
          </button>
        </div>
        {question.hint ? (
          <p className="q-hint">
            提示：<RichText text={question.hint} />
          </p>
        ) : null}
      </div>
    )
  }

  const isMulti = question.type === 'multi'
  const chosen = feedback
    ? Array.isArray(feedback.response)
      ? feedback.response.filter((value): value is number => typeof value === 'number')
      : typeof feedback.response === 'number'
        ? [feedback.response]
        : []
    : selected

  const handleOptionClick = (index: number, event: MouseEvent<HTMLButtonElement>): void => {
    if (locked) return
    if (question.type === 'single') {
      submitAnswer(index, pointFromEvent(event, event.currentTarget))
      return
    }
    setSelected((previous) =>
      previous.includes(index) ? previous.filter((value) => value !== index) : [...previous, index],
    )
    sfx.select()
  }

  const handleMultiSubmit = (event: MouseEvent<HTMLButtonElement>): void => {
    if (locked || selected.length === 0) return
    submitAnswer([...selected], pointFromEvent(event, event.currentTarget))
  }

  return (
    <div className="q-card" ref={cardRef}>
      <div className="q-kind">{kind}</div>
      <h3 className="q-title">
        <RichText text={question.prompt} />
      </h3>
      <div className="opts">
        {question.options.map((option, index) => {
          const isAnswer = isMulti
            ? Array.isArray(question.answer) && question.answer.includes(index)
            : question.answer === index
          const isChosen = chosen.includes(index)
          const isSelected = isMulti && selected.includes(index)

          let className = 'opt'
          if (locked) {
            if (isAnswer) className += ' is-correct'
            else if (isChosen) className += ' is-wrong'
          } else if (isMulti && isSelected) {
            className += ' sel'
          }

          let stamp = ''
          if (locked) stamp = isAnswer ? '中' : isChosen ? '误' : ''

          return (
            <button
              key={index}
              className={className}
              type="button"
              data-opt={index}
              disabled={locked}
              aria-pressed={isMulti && !locked ? isSelected : undefined}
              onClick={(event) => handleOptionClick(index, event)}
            >
              <span className="opt-key">{optionLetter(index)}</span>
              <span className="opt-text">
                <RichText text={option} />
              </span>
              <span className="opt-stamp" aria-hidden="true">
                {stamp}
              </span>
            </button>
          )
        })}
      </div>
      {isMulti ? (
        <div className="opts-foot">
          <span className="multi-tip">此招可多选 · 选齐再出招</span>
          <button
            className="btn btn-primary btn-sm"
            id="submitMulti"
            type="button"
            disabled={locked || selected.length === 0}
            onClick={handleMultiSubmit}
          >
            出招
          </button>
        </div>
      ) : null}
      {question.hint ? (
        <p className="q-hint">
          提示：<RichText text={question.hint} />
        </p>
      ) : null}
    </div>
  )
}
