import { describe, expect, it } from 'vitest'
import { bosses, chapters, codex, realms, volumes } from '@/data'
import { allQuestionIds } from './catalog'
import type { Question } from './types'

function assertQuestionShape(question: Question): void {
  expect(question.id.trim().length).toBeGreaterThan(0)
  expect(question.prompt.trim().length).toBeGreaterThan(0)
  expect(question.explain.trim().length).toBeGreaterThan(0)

  if (question.type === 'fill') {
    expect(question.accepts.length).toBeGreaterThan(0)
    expect(question.accepts.every((item) => item.trim().length > 0)).toBe(true)
    expect(question.accepts).toContain(question.answer)
    return
  }

  expect(question.options.length).toBeGreaterThanOrEqual(2)
  expect(question.options.every((item) => item.trim().length > 0)).toBe(true)

  if (question.type === 'single') {
    expect(Number.isInteger(question.answer)).toBe(true)
    expect(question.answer).toBeGreaterThanOrEqual(0)
    expect(question.answer).toBeLessThan(question.options.length)
    return
  }

  expect(question.answer.length).toBeGreaterThan(0)
  expect(new Set(question.answer).size).toBe(question.answer.length)
  for (const index of question.answer) {
    expect(Number.isInteger(index)).toBe(true)
    expect(index).toBeGreaterThanOrEqual(0)
    expect(index).toBeLessThan(question.options.length)
  }
}

describe('课程内容完整性', () => {
  it('迁移后保留完整的内容规模', () => {
    expect(Object.keys(chapters)).toHaveLength(6)
    expect(Object.keys(bosses)).toHaveLength(2)
    expect(allQuestionIds).toHaveLength(36)
    expect(codex).toHaveLength(15)
    expect(volumes).toHaveLength(4)
    expect(realms).toHaveLength(6)
  })

  it('所有题目 id 唯一、结构合法', () => {
    const questions = [
      ...Object.values(chapters).flatMap((chapter) => chapter.questions),
      ...Object.values(bosses).flatMap((boss) => boss.questions),
    ]
    const ids = questions.map((question) => question.id)

    expect(questions).toHaveLength(36)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...allQuestionIds].sort()).toEqual([...ids].sort())

    for (const question of questions) assertQuestionShape(question)
  })

  it('卷、章、论剑台之间的引用完全对齐', () => {
    expect(volumes.map((volume) => volume.id)).toEqual([1, 2, 3, 4])
    expect(new Set(volumes.map((volume) => volume.id)).size).toBe(volumes.length)

    const chaptersInVolumes = volumes.flatMap((volume) => volume.chapters)
    expect([...chaptersInVolumes].sort()).toEqual(Object.keys(chapters).sort())

    for (const volume of volumes) {
      for (const chapterId of volume.chapters) {
        const chapter = chapters[chapterId]
        expect(chapter, `卷 ${volume.id} 引用了不存在的章节 ${chapterId}`).toBeDefined()
        expect(chapter?.vol).toBe(volume.id)
      }

      if (volume.coming) {
        expect(volume.chapters).toHaveLength(0)
        expect(volume.epigraph.length).toBeGreaterThan(0)
        continue
      }

      expect(volume.chapters.length).toBeGreaterThan(0)
      const indices = volume.chapters.map((chapterId) => chapters[chapterId]?.idx)
      expect(indices).toEqual(volume.chapters.map((_, index) => index + 1))

      const boss = bosses[volume.boss]
      expect(boss, `卷 ${volume.id} 缺少守关人 ${volume.boss}`).toBeDefined()
      expect(boss?.vol).toBe(volume.id)
      expect(boss?.id).toBe(volume.boss)
    }
  })

  it('两座论剑台的数值与题型配置可通关', () => {
    for (const [key, boss] of Object.entries(bosses)) {
      expect(boss.id).toBe(key)
      expect(boss.hp).toBeGreaterThan(0)
      expect(boss.playerHp).toBeGreaterThan(0)
      expect(boss.questions.length).toBeGreaterThanOrEqual(boss.hp)
      expect(boss.lines.intro.length).toBeGreaterThan(0)
      expect(boss.lines.defeat.length).toBeGreaterThan(0)
      expect(boss.lines.hit.length).toBeGreaterThan(0)
      expect(boss.lines.miss.length).toBeGreaterThan(0)
      for (const question of boss.questions) assertQuestionShape(question)
    }
  })

  it('兵器谱来源都指向真实章节且每章都有图鉴', () => {
    const names = codex.map((entry) => entry.name)
    expect(new Set(names).size).toBe(names.length)

    for (const entry of codex) {
      expect(chapters[entry.from], `图鉴 ${entry.name} 的来源 ${entry.from} 不存在`).toBeDefined()
      expect(entry.alias.length).toBeGreaterThan(0)
      expect(entry.desc.length).toBeGreaterThan(0)
    }

    for (const chapterId of Object.keys(chapters)) {
      expect(
        codex.some((entry) => entry.from === chapterId),
        `章节 ${chapterId} 没有任何图鉴奖励`,
      ).toBe(true)
    }
  })

  it('境界按修为严格递增且从 0 起步', () => {
    expect(realms[0]?.xp).toBe(0)
    for (let index = 1; index < realms.length; index += 1) {
      const previous = realms[index - 1]
      const current = realms[index]
      expect(previous && current && current.xp > previous.xp).toBe(true)
    }
    expect(realms.every((realm) => realm.name.length > 0 && realm.note.length > 0)).toBe(true)
  })
})
