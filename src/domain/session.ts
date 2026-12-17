import type { AnswerResponse, Boss, Chapter, CodexEntry, QuestionEntry } from './types'
import { getQuestionEntry } from './catalog'

export type RunMode = 'chapter' | 'boss' | 'practice'

/** 一题提交后的即时反馈，驱动选项落印、反馈卡与“下一式”按钮。 */
export interface AnswerFeedback {
  ok: boolean
  response: AnswerResponse
  gained: number
  bonus: number
  combo: number
  first: boolean
}

interface RunBase {
  /** 每一局的唯一 id；用于让题目组件在重开/换题时彻底重置。 */
  id: number
  key: string
  qids: string[]
  idx: number
  correct: number
  wrong: number
  xp: number
  results: (boolean | undefined)[]
  locked: boolean
  finished: boolean
  clearBonus: number
  newCodex: CodexEntry[]
  feedback: AnswerFeedback | null
}

export interface ChapterRun extends RunBase {
  mode: 'chapter'
  chapterId: string
  wasCleared: boolean
}

export interface BossRun extends RunBase {
  mode: 'boss'
  volumeId: number
  bossHp: number
  playerHp: number
  taunt: string
  tauntSeq: number
  hitSeq: number
  win: boolean
}

export interface PracticeRun extends RunBase {
  mode: 'practice'
}

export type Run = ChapterRun | BossRun | PracticeRun

function emptyResults(length: number): (boolean | undefined)[] {
  return Array.from({ length }, () => undefined)
}

/** 开始一局章节修炼；onlyUnsolved=true 时只取尚未答对的招式（全对时回落到全部）。 */
export function createChapterRun(args: {
  chapter: Chapter
  solved: Record<string, boolean>
  wasCleared: boolean
  onlyUnsolved: boolean
  id: number
}): ChapterRun {
  const { chapter, solved, wasCleared, onlyUnsolved, id } = args
  const unsolved = chapter.questions.filter((question) => solved[question.id] !== true)
  const questions = onlyUnsolved && unsolved.length > 0 ? unsolved : chapter.questions
  const qids = questions.map((question) => question.id)
  return {
    id,
    mode: 'chapter',
    key: chapter.id,
    chapterId: chapter.id,
    wasCleared,
    qids,
    idx: 0,
    correct: 0,
    wrong: 0,
    xp: 0,
    results: emptyResults(qids.length),
    locked: false,
    finished: false,
    clearBonus: 0,
    newCodex: [],
    feedback: null,
  }
}

/** 开始一局论剑。 */
export function createBossRun(boss: Boss, id: number): BossRun {
  const qids = boss.questions.map((question) => question.id)
  return {
    id,
    mode: 'boss',
    key: String(boss.vol),
    volumeId: boss.vol,
    qids,
    idx: 0,
    correct: 0,
    wrong: 0,
    xp: 0,
    results: emptyResults(qids.length),
    locked: false,
    finished: false,
    clearBonus: 0,
    newCodex: [],
    feedback: null,
    bossHp: boss.hp,
    playerHp: boss.playerHp,
    taunt: boss.lines.intro,
    tauntSeq: 0,
    hitSeq: 0,
    win: false,
  }
}

/** 开始一局闭关重修；qids 固定为开始时的错题快照。 */
export function createPracticeRun(wrongIds: readonly string[], id: number): PracticeRun {
  const qids = [...wrongIds]
  return {
    id,
    mode: 'practice',
    key: 'wrong',
    qids,
    idx: 0,
    correct: 0,
    wrong: 0,
    xp: 0,
    results: emptyResults(qids.length),
    locked: false,
    finished: false,
    clearBonus: 0,
    newCodex: [],
    feedback: null,
  }
}

/** 当前题目在课程体系中的条目。 */
export function currentEntry(run: Run): QuestionEntry | undefined {
  return getQuestionEntry(run.qids[run.idx])
}

/** 本题作答后是否就要结算本局（论剑台气血归零或题目用尽）。 */
export function willFinish(run: Run): boolean {
  if (run.mode === 'boss' && (run.bossHp <= 0 || run.playerHp <= 0)) return true
  return run.idx + 1 >= run.qids.length
}
