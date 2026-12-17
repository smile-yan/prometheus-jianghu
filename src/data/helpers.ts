import type {
  FillQuestion,
  MultiChoiceQuestion,
  SingleChoiceQuestion,
} from '@/domain/types'

/** 单选题的简写构造器。 */
export function q(
  id: string,
  type: 'single',
  prompt: string,
  options: string[],
  answer: number,
  explain: string,
  hint?: string,
): SingleChoiceQuestion
/** 多选题的简写构造器。 */
export function q(
  id: string,
  type: 'multi',
  prompt: string,
  options: string[],
  answer: number[],
  explain: string,
  hint?: string,
): MultiChoiceQuestion
export function q(
  id: string,
  type: 'single' | 'multi',
  prompt: string,
  options: string[],
  answer: number | number[],
  explain: string,
  hint = '',
): SingleChoiceQuestion | MultiChoiceQuestion {
  if (type === 'single') {
    return {
      id,
      type,
      prompt,
      options,
      answer: answer as number,
      explain,
      hint,
    }
  }
  return {
    id,
    type,
    prompt,
    options,
    answer: answer as number[],
    explain,
    hint,
  }
}

/** 填空题的简写构造器。accepts[0] 作为标准答案展示。 */
export function fq(
  id: string,
  prompt: string,
  accepts: string[],
  explain: string,
  placeholder = '在此落笔',
  hint = '',
): FillQuestion {
  return {
    id,
    type: 'fill',
    prompt,
    options: [],
    accepts,
    answer: accepts[0] ?? '',
    explain,
    placeholder,
    hint,
  }
}
