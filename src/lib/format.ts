import type { QuestionType } from '@/domain/types'

const CN_NUMERALS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']

/** 0–10 的中文数字；超出范围回退为阿拉伯数字。 */
export function cn(value: number): string {
  return CN_NUMERALS[value] ?? String(value)
}

const LETTERS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛']

/** 选项序号：甲、乙、丙…… */
export function optionLetter(index: number): string {
  return LETTERS[index] ?? String(index + 1)
}

export const QUESTION_KIND_LABEL: Record<QuestionType, string> = {
  single: '拆招 · 单选',
  multi: '拆招 · 多选',
  fill: '补全秘籍 · 填空',
}

/** 去掉轻量标记并压平空白，用于 toast 等短文案。 */
export function shortText(value: string, maxLength: number): string {
  const text = value.replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ')
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text
}

/** 解析路由参数中的正整数 id；非法值返回 undefined。 */
export function parsePositiveInt(raw: string | undefined): number | undefined {
  if (!raw || !/^\d+$/.test(raw)) return undefined
  const value = Number(raw)
  return Number.isSafeInteger(value) && value > 0 ? value : undefined
}
