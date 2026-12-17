/** 题库与关卡内容的数据类型。内容与逻辑分离，所有题目、卷、Boss 都遵循这里的约定。 */

export type QuestionType = 'single' | 'multi' | 'fill'

interface QuestionBase {
  id: string
  prompt: string
  explain: string
  hint: string
}

export interface SingleChoiceQuestion extends QuestionBase {
  type: 'single'
  options: string[]
  /** 正确选项下标 */
  answer: number
}

export interface MultiChoiceQuestion extends QuestionBase {
  type: 'multi'
  options: string[]
  /** 正确选项下标集合 */
  answer: number[]
}

export interface FillQuestion extends QuestionBase {
  type: 'fill'
  options: []
  /** 可接受的写法（判题时做宽松归一化） */
  accepts: string[]
  /** 标准答案，用作 accepts 的补充 */
  answer: string
  placeholder: string
}

export type Question = SingleChoiceQuestion | MultiChoiceQuestion | FillQuestion

/** 作答：单选为下标，多选为下标数组，填空为字符串。 */
export type AnswerResponse = number | number[] | string

/** 讲义残页中的段落块。 */
export type LessonBlock =
  | { p: string }
  | { code: string }
  | { analogy: string }
  | { mantra: string }

export interface Lesson {
  title: string
  blocks: LessonBlock[]
}

export interface Chapter {
  id: string
  vol: number
  idx: number
  tag: string
  name: string
  lesson: Lesson
  questions: Question[]
}

export interface BossLines {
  intro: string
  hit: string[]
  miss: string[]
  defeat: string
}

export interface Boss {
  id: string
  vol: number
  name: string
  hp: number
  playerHp: number
  lines: BossLines
  questions: Question[]
}

export interface CodexEntry {
  name: string
  alias: string
  desc: string
  /** 解封来源章节 id */
  from: string
}

export interface Volume {
  id: number
  numeral: string
  title: string
  epigraph: string
  desc: string
  chapters: string[]
  boss: string
  coming?: boolean
}

export interface Realm {
  xp: number
  name: string
  note: string
}

/** 题目在课程体系中的归属，用于错题簿标签与判分定位。 */
export interface QuestionEntry {
  question: Question
  chapterId?: string
  bossId?: string
}
