import { describe, expect, it } from 'vitest'
import { getQuestionEntry } from './catalog'
import { checkAnswer, normalizeAnswer } from './quiz'
import type { Question } from './types'

function question(id: string): Question {
  const entry = getQuestionEntry(id)
  if (!entry) throw new Error(`测试题目不存在：${id}`)
  return entry.question
}

describe('normalizeAnswer', () => {
  it('忽略大小写、空白、引号与括号的全半角差异', () => {
    expect(normalizeAnswer('  Rate（） ')).toBe('rate()')
    expect(normalizeAnswer('“__name__”')).toBe('__name__')
    expect(normalizeAnswer('０.０.４')).toBe('0.0.4')
    expect(normalizeAnswer(null)).toBe('')
  })
})

describe('checkAnswer · 单选', () => {
  const single = question('1-1-q1')

  it('只有正确下标命中', () => {
    if (single.type !== 'single') throw new Error('题型不符')
    expect(checkAnswer(single, single.answer)).toBe(true)
    expect(checkAnswer(single, (single.answer + 1) % single.options.length)).toBe(false)
  })

  it('非法作答安全判错', () => {
    expect(checkAnswer(single, '1')).toBe(false)
    expect(checkAnswer(single, [1])).toBe(false)
    expect(checkAnswer(single, 1.5)).toBe(false)
    expect(checkAnswer(single, null)).toBe(false)
    expect(checkAnswer(undefined, 1)).toBe(false)
  })
})

describe('checkAnswer · 多选', () => {
  const multi = question('1-1-q3')

  it('与选项顺序无关，必须集合完全一致', () => {
    if (multi.type !== 'multi') throw new Error('题型不符')
    const reversed = [...multi.answer].reverse()
    expect(checkAnswer(multi, multi.answer)).toBe(true)
    expect(checkAnswer(multi, reversed)).toBe(true)
    expect(checkAnswer(multi, multi.answer.slice(1))).toBe(false)
    expect(checkAnswer(multi, [...multi.answer, 3])).toBe(false)
    expect(checkAnswer(multi, [])).toBe(false)
  })

  it('重复选项与非数组作答判错', () => {
    if (multi.type !== 'multi') throw new Error('题型不符')
    const duplicated = [...multi.answer, multi.answer[0] ?? 0]
    expect(checkAnswer(multi, duplicated)).toBe(false)
    expect(checkAnswer(multi, '0,1,2')).toBe(false)
    expect(checkAnswer(multi, null)).toBe(false)
  })
})

describe('checkAnswer · 填空', () => {
  const fill = question('1-2-q4')

  it('接受多种合法写法与宽松形变', () => {
    for (const response of ['rate', 'RATE', ' rate() ', 'rate（）', 'irate', 'IRATE()']) {
      expect(checkAnswer(fill, response), response).toBe(true)
    }
  })

  it('拒绝错误、空与非法类型作答', () => {
    for (const response of ['rate(5m)', 'increase', '', '   ', 'ratex']) {
      expect(checkAnswer(fill, response), response).toBe(false)
    }
    expect(checkAnswer(fill, 123)).toBe(false)
    expect(checkAnswer(fill, ['rate'])).toBe(false)
    expect(checkAnswer(fill, undefined)).toBe(false)
  })

  it('保留引号、全角数字与特殊标签的宽松匹配', () => {
    const nameTag = question('1-3-q3')
    expect(checkAnswer(nameTag, '  "__name__"  ')).toBe(true)
    expect(checkAnswer(nameTag, '__NAME__')).toBe(true)
    expect(checkAnswer(nameTag, 'name')).toBe(false)

    const version = question('2-2-q3')
    expect(checkAnswer(version, '0.0.4')).toBe(true)
    expect(checkAnswer(version, '０.０.４')).toBe(true)
    expect(checkAnswer(version, '0.0.5')).toBe(false)

    const instance = question('2-1-q2')
    expect(checkAnswer(instance, ' 127.0.0.1:9100 ')).toBe(true)
    expect(checkAnswer(instance, '127.0.0.1')).toBe(false)
  })

  it('没有 accepts 的异常题目回落到 answer 本身', () => {
    const legacyFill: Question = {
      id: 'legacy',
      type: 'fill',
      prompt: 'legacy',
      options: [],
      accepts: [],
      answer: 'scrape_timeout',
      explain: 'legacy',
      hint: '',
      placeholder: '',
    }
    expect(checkAnswer(legacyFill, 'scrape_timeout')).toBe(true)
    expect(checkAnswer(legacyFill, 'other')).toBe(false)
  })
})
