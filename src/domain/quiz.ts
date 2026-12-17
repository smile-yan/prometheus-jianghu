import type { AnswerResponse, Question } from './types'

/**
 * 填空判题的宽松归一化：忽略大小写、空白、各类括号/引号的形变，全角转半角。
 */
export function normalizeAnswer(value: unknown): string {
  let raw = String(value ?? '')
  if (typeof raw.normalize === 'function') raw = raw.normalize('NFKC')
  return raw
    .toLowerCase()
    .replace(/[\u2018\u2019\u201c\u201d"'`]/g, '')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[［【]/g, '[')
    .replace(/[］】]/g, ']')
    .replace(/\s+/g, '')
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'number')
}

function sameSet(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false
  const sa = [...a].sort((x, y) => x - y)
  const sb = [...b].sort((x, y) => x - y)
  return sa.every((value, index) => value === sb[index])
}

/**
 * 判断一次作答是否命中。
 * 单选 / 多选 / 填空分别校验；遇到未知题型或非法作答一律判错，不抛异常。
 */
export function checkAnswer(question: Question | undefined, response: AnswerResponse | unknown): boolean {
  if (!question) return false

  if (question.type === 'single') {
    return typeof response === 'number' && Number.isInteger(response) && response === question.answer
  }

  if (question.type === 'multi') {
    return isNumberArray(response) && sameSet(response, question.answer)
  }

  if (question.type === 'fill') {
    if (typeof response !== 'string') return false
    const value = normalizeAnswer(response)
    if (!value) return false

    const accepted = [...(question.accepts ?? [question.answer]), question.answer]
    if (accepted.some((candidate) => value === normalizeAnswer(candidate))) return true

    // 容忍「函数名带了括号但没写参数」，如 rate() → rate
    const bare = value.replace(/\(\)$/, '')
    return accepted.some(
      (candidate) => bare === normalizeAnswer(candidate).replace(/\(\)$/, ''),
    )
  }

  return false
}
