import { bosses, realms, volumes } from '@/data'
import { paths } from '@/routes/paths'
import { allChapters, allQuestionIds, getBoss, getChapter, getQuestionEntry, getVolume } from './catalog'
import type { Chapter, CodexEntry, Realm, Volume } from './types'

/** 存档键沿用 v1，保证旧版本进度可以直接带过来。 */
export const STORAGE_KEY = 'prom-jianghu-v1'

export interface Progress {
  xp: number
  bestCombo: number
  solved: Record<string, boolean>
  wrong: string[]
  cleared: Record<string, boolean>
  bosses: Record<string, boolean>
  sound: boolean
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export interface NextGoal {
  to: string
  label: string
}

export function createFreshProgress(): Progress {
  return {
    xp: 0,
    bestCombo: 0,
    solved: {},
    wrong: [],
    cleared: {},
    bosses: {},
    sound: true,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

function nonNegativeInt(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null
  return Math.floor(value)
}

/**
 * 把不可信的存档（旧格式、手改、损坏）整理成合法进度：
 * 只保留题库里真实存在的题目/章节/卷，忽略未知字段，缺失字段回落到默认值。
 * 采用白名单遍历，避免原型污染与脏 id。
 */
export function normalizeProgress(raw: unknown): Progress {
  const progress = createFreshProgress()
  if (!isRecord(raw)) return progress

  const xp = nonNegativeInt(raw.xp)
  if (xp !== null) progress.xp = xp

  const bestCombo = nonNegativeInt(raw.bestCombo)
  if (bestCombo !== null) progress.bestCombo = bestCombo

  if (isRecord(raw.solved)) {
    for (const id of allQuestionIds) {
      if (raw.solved[id] === true) progress.solved[id] = true
    }
  }

  if (Array.isArray(raw.wrong)) {
    const seen = new Set<string>()
    for (const id of raw.wrong) {
      if (typeof id !== 'string' || seen.has(id) || !getQuestionEntry(id)) continue
      seen.add(id)
      progress.wrong.push(id)
    }
  }

  if (isRecord(raw.cleared)) {
    for (const chapter of allChapters) {
      if (raw.cleared[chapter.id] === true) progress.cleared[chapter.id] = true
    }
  }

  if (isRecord(raw.bosses)) {
    for (const volume of volumes) {
      const key = String(volume.id)
      if (getBoss(volume.boss) && raw.bosses[key] === true) progress.bosses[key] = true
    }
  }

  if (typeof raw.sound === 'boolean') progress.sound = raw.sound

  return progress
}

/** 读取存档；任何存储异常（隐私模式、禁用 Storage、坏 JSON）都安全回落到新进度。 */
export function loadProgress(storage: StorageLike | null = defaultStorage()): Progress {
  if (!storage) return createFreshProgress()
  try {
    const raw = storage.getItem(STORAGE_KEY)
    if (!raw) return createFreshProgress()
    return normalizeProgress(JSON.parse(raw) as unknown)
  } catch {
    return createFreshProgress()
  }
}

/** 写入存档；失败（如配额已满）返回 false，不打断游戏。 */
export function saveProgress(
  progress: Progress,
  storage: StorageLike | null = defaultStorage(),
): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}

/* ============ 派生状态 ============ */

export function realmOf(xp: number): Realm {
  let current = realms[0]
  if (!current) throw new Error('境界数据为空')
  for (const realm of realms) {
    if (xp >= realm.xp) current = realm
  }
  return current
}

export function nextRealm(xp: number): Realm | null {
  return realms.find((realm) => realm.xp > xp) ?? null
}

/** 卷是否已解锁可修行：卷一默认开启，后续卷需先胜上一卷论剑台；封存中的卷恒为未解锁。 */
export function isVolumeUnlocked(volume: Volume, progress: Progress): boolean {
  if (volume.coming) return false
  if (volume.id <= 1) return true
  return progress.bosses[String(volume.id - 1)] === true
}

/** 本卷所有残页是否都已悟透。 */
export function isVolumeCleared(volume: Volume, progress: Progress): boolean {
  return (
    volume.chapters.length > 0 &&
    volume.chapters.every((chapterId) => progress.cleared[chapterId] === true)
  )
}

export function chapterPoints(chapter: Chapter, progress: Progress): number {
  return chapter.questions.filter((question) => progress.solved[question.id] === true).length
}

export function isCodexOpen(entry: CodexEntry, progress: Progress): boolean {
  return Boolean(entry.from) && progress.cleared[entry.from] === true
}

export function nextChapterId(chapter: Chapter): string | null {
  const volume = getVolume(chapter.vol)
  if (!volume) return null
  const index = volume.chapters.indexOf(chapter.id)
  if (index < 0 || index >= volume.chapters.length - 1) return null
  return volume.chapters[index + 1] ?? null
}

/** 山门主按钮的下一目标：优先未悟残页，其次未胜论剑台，全部圆满则重温旧招。 */
export function nextGoal(progress: Progress): NextGoal {
  for (const volume of volumes) {
    if (!isVolumeUnlocked(volume, progress)) break
    for (const chapterId of volume.chapters) {
      if (progress.cleared[chapterId] !== true) {
        const chapter = getChapter(chapterId)
        if (chapter) return { to: paths.chapter(chapterId), label: `继续修行 · ${chapter.name}` }
      }
    }
    const boss = getBoss(volume.boss)
    if (boss && progress.bosses[String(volume.id)] !== true) {
      return { to: paths.boss(volume.id), label: `上论剑台 · ${boss.name}` }
    }
  }
  const firstChapterId = volumes[0]?.chapters[0]
  if (firstChapterId && getChapter(firstChapterId)) {
    return { to: paths.chapter(firstChapterId), label: '重温旧招' }
  }
  return { to: paths.home, label: '重温旧招' }
}

/** 已悟残页数量。 */
export function countClearedChapters(progress: Progress): number {
  return Object.values(progress.cleared).filter(Boolean).length
}

export const totalChapterCount = allChapters.length
export const totalBossCount = Object.keys(bosses).length
