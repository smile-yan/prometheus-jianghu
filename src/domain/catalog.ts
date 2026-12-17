import { bosses, chapters, codex, volumes } from '@/data'
import type { Boss, Chapter, CodexEntry, QuestionEntry, Volume } from './types'

/** 全部章节（按内容声明顺序）。 */
export const allChapters: readonly Chapter[] = Object.values(chapters)

/** 全部图鉴条目。 */
export const allCodex: readonly CodexEntry[] = codex

const entries = new Map<string, QuestionEntry>()

for (const chapter of allChapters) {
  for (const question of chapter.questions) {
    entries.set(question.id, { question, chapterId: chapter.id })
  }
}

for (const boss of Object.values(bosses)) {
  for (const question of boss.questions) {
    entries.set(question.id, { question, bossId: boss.id })
  }
}

/** 全部题目 id（章节题 + 论剑题）。 */
export const allQuestionIds: readonly string[] = [...entries.keys()]

/** 按 id 查题；同时带出它所属的章节或守关人。 */
export function getQuestionEntry(id: string | undefined): QuestionEntry | undefined {
  return id === undefined ? undefined : entries.get(id)
}

export function getChapter(id: string | undefined): Chapter | undefined {
  return id === undefined ? undefined : chapters[id]
}

export function getVolume(id: number | undefined): Volume | undefined {
  if (id === undefined) return undefined
  return volumes.find((volume) => volume.id === id)
}

/** 论剑台按卷 id（也就是 Boss id）索引。 */
export function getBoss(volumeOrBossId: number | string | undefined): Boss | undefined {
  return volumeOrBossId === undefined ? undefined : bosses[String(volumeOrBossId)]
}
