import { describe, expect, it } from 'vitest'
import { codex, volumes } from '@/data'
import { getChapter } from './catalog'
import {
  STORAGE_KEY,
  chapterPoints,
  countClearedChapters,
  createFreshProgress,
  isCodexOpen,
  isVolumeCleared,
  isVolumeUnlocked,
  loadProgress,
  nextChapterId,
  nextGoal,
  nextRealm,
  normalizeProgress,
  realmOf,
  saveProgress,
  type Progress,
  type StorageLike,
} from './progress'

function volume(id: number) {
  const found = volumes.find((item) => item.id === id)
  if (!found) throw new Error(`卷 ${id} 不存在`)
  return found
}

function chapter(id: string) {
  const found = getChapter(id)
  if (!found) throw new Error(`章节 ${id} 不存在`)
  return found
}

function memoryStorage(seed: Record<string, string> = {}): StorageLike & {
  map: Map<string, string>
} {
  const map = new Map(Object.entries(seed))
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
  }
}

function withProgress(patch: Partial<Progress>): Progress {
  return { ...createFreshProgress(), ...patch }
}

const ALL_CHAPTERS = ['1-1', '1-2', '1-3', '2-1', '2-2', '2-3']

describe('normalizeProgress · 存档清洗', () => {
  it('缺失或非法输入回落到全新进度', () => {
    expect(normalizeProgress(null)).toEqual(createFreshProgress())
    expect(normalizeProgress('broken')).toEqual(createFreshProgress())
    expect(normalizeProgress([1, 2, 3])).toEqual(createFreshProgress())
  })

  it('只保留合法字段与题库中真实存在的 id', () => {
    const raw = {
      xp: 12.9,
      bestCombo: -3,
      solved: { '1-1-q1': true, ghost: true, '1-1-q2': false, '1-1-q3': 'yes' },
      wrong: ['1-1-q1', '1-1-q1', 'ghost', 42, '1-1-q2'],
      cleared: { '1-1': true, '9-9': true, '1-2': 1 },
      bosses: { '1': true, '2': 'yes', '3': true },
      sound: false,
      extra: 'ignored',
    }

    const normalized = normalizeProgress(raw)

    expect(normalized).toEqual({
      xp: 12,
      bestCombo: 0,
      solved: { '1-1-q1': true },
      wrong: ['1-1-q1', '1-1-q2'],
      cleared: { '1-1': true },
      bosses: { '1': true },
      sound: false,
    })
  })

  it('缺失字段沿用默认值', () => {
    const normalized = normalizeProgress({ xp: 100 })
    expect(normalized.xp).toBe(100)
    expect(normalized.bestCombo).toBe(0)
    expect(normalized.solved).toEqual({})
    expect(normalized.wrong).toEqual([])
    expect(normalized.cleared).toEqual({})
    expect(normalized.bosses).toEqual({})
    expect(normalized.sound).toBe(true)
  })

  it('不会被原型污染字段带偏', () => {
    const raw: unknown = JSON.parse(
      '{"__proto__":{"polluted":true},"solved":{"__proto__":true,"constructor":true},"cleared":{"toString":true},"bosses":{"__proto__":true}}',
    )
    const normalized = normalizeProgress(raw)

    expect(normalized.solved).toEqual({})
    expect(normalized.cleared).toEqual({})
    expect(normalized.bosses).toEqual({})
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
  })
})

describe('loadProgress / saveProgress', () => {
  it('写入后能原样读回，并使用 v1 存档键保持兼容', () => {
    const storage = memoryStorage()
    const progress = withProgress({
      xp: 150,
      solved: { '1-1-q1': true },
      cleared: { '1-1': true },
      bosses: { '1': true },
      wrong: ['1-1-q2'],
      sound: false,
    })

    expect(saveProgress(progress, storage)).toBe(true)
    expect(storage.map.has(STORAGE_KEY)).toBe(true)
    expect(loadProgress(storage)).toEqual(progress)
  })

  it('没有存档、坏 JSON 或存储抛错时安全回落到新进度', () => {
    expect(loadProgress(memoryStorage())).toEqual(createFreshProgress())
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: '{oops' }))).toEqual(
      createFreshProgress(),
    )

    const throwing: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(loadProgress(throwing)).toEqual(createFreshProgress())
    expect(saveProgress(createFreshProgress(), throwing)).toBe(false)
    expect(loadProgress(null)).toEqual(createFreshProgress())
    expect(saveProgress(createFreshProgress(), null)).toBe(false)
  })
})

describe('境界', () => {
  it('按修为阈值匹配境界', () => {
    expect(realmOf(0).name).toBe('初窥门径')
    expect(realmOf(59).name).toBe('初窥门径')
    expect(realmOf(60).name).toBe('略有小成')
    expect(realmOf(149).name).toBe('略有小成')
    expect(realmOf(150).name).toBe('登堂入室')
    expect(realmOf(270).name).toBe('融会贯通')
    expect(realmOf(420).name).toBe('炉火纯青')
    expect(realmOf(580).name).toBe('一代宗师')
    expect(realmOf(9999).name).toBe('一代宗师')
  })

  it('下一境界与圆满', () => {
    expect(nextRealm(0)?.xp).toBe(60)
    expect(nextRealm(59)?.xp).toBe(60)
    expect(nextRealm(60)?.xp).toBe(150)
    expect(nextRealm(579)?.xp).toBe(580)
    expect(nextRealm(580)).toBeNull()
  })
})

describe('解锁与进度派生', () => {
  it('卷一默认开启，后续卷需先胜上一卷论剑台，封存卷恒不可进', () => {
    const fresh = createFreshProgress()
    expect(isVolumeUnlocked(volume(1), fresh)).toBe(true)
    expect(isVolumeUnlocked(volume(2), fresh)).toBe(false)
    expect(isVolumeUnlocked(volume(3), fresh)).toBe(false)
    expect(isVolumeUnlocked(volume(4), fresh)).toBe(false)

    const afterBoss1 = withProgress({ bosses: { '1': true } })
    expect(isVolumeUnlocked(volume(2), afterBoss1)).toBe(true)
    expect(isVolumeUnlocked(volume(3), afterBoss1)).toBe(false)

    const allBosses = withProgress({ bosses: { '1': true, '2': true, '3': true } })
    expect(isVolumeUnlocked(volume(3), allBosses)).toBe(false)
    expect(isVolumeUnlocked(volume(4), allBosses)).toBe(false)
  })

  it('本卷所有残页都悟透才算通关，封存卷不算通关', () => {
    const v1 = volume(1)
    expect(isVolumeCleared(v1, withProgress({ cleared: { '1-1': true, '1-2': true } }))).toBe(false)
    expect(
      isVolumeCleared(v1, withProgress({ cleared: { '1-1': true, '1-2': true, '1-3': true } })),
    ).toBe(true)
    expect(isVolumeCleared(volume(3), createFreshProgress())).toBe(false)
  })

  it('章节已破题数、图鉴解封与下一章', () => {
    const ch = chapter('1-1')
    const progress = withProgress({
      solved: { '1-1-q1': true, '1-1-q3': true },
      cleared: { '1-1': true },
    })
    expect(chapterPoints(ch, progress)).toBe(2)
    expect(nextChapterId(ch)).toBe('1-2')
    expect(nextChapterId(chapter('1-3'))).toBeNull()
    expect(nextChapterId(chapter('2-3'))).toBeNull()

    expect(codex[0]?.from).toBe('1-1')
    expect(codex[0] && isCodexOpen(codex[0], createFreshProgress())).toBe(false)
    expect(codex[0] && isCodexOpen(codex[0], progress)).toBe(true)
    expect(codex.filter((entry) => isCodexOpen(entry, progress))).toHaveLength(3)
  })

  it('统计已悟残页数', () => {
    expect(countClearedChapters(createFreshProgress())).toBe(0)
    expect(
      countClearedChapters(
        withProgress({ cleared: { '1-1': true, '1-2': true, '1-3': true } }),
      ),
    ).toBe(3)
  })
})

describe('nextGoal · 山门下一步指引', () => {
  it('按顺序推进：残页 → 论剑台 → 下一卷', () => {
    expect(nextGoal(createFreshProgress())).toEqual({
      to: '/chapters/1-1',
      label: '继续修行 · 何为 Prometheus',
    })

    expect(
      nextGoal(withProgress({ cleared: { '1-1': true } })),
    ).toEqual({ to: '/chapters/1-2', label: '继续修行 · 四象兵器' })

    const volumeOneCleared = withProgress({ cleared: { '1-1': true, '1-2': true, '1-3': true } })
    expect(nextGoal(volumeOneCleared)).toEqual({
      to: '/volumes/1/boss',
      label: '上论剑台 · 心魔 · 四象乱',
    })

    const afterBossOne = withProgress({
      cleared: { '1-1': true, '1-2': true, '1-3': true },
      bosses: { '1': true },
    })
    expect(nextGoal(afterBossOne)).toEqual({
      to: '/chapters/2-1',
      label: '继续修行 · 抓取之道',
    })
  })

  it('第二卷残页清完后指向第二座论剑台', () => {
    const progress = withProgress({
      cleared: Object.fromEntries(ALL_CHAPTERS.map((id) => [id, true])),
      bosses: { '1': true },
    })
    expect(nextGoal(progress)).toEqual({
      to: '/volumes/2/boss',
      label: '上论剑台 · 黑风寨主 · 断抓手',
    })
  })

  it('全部圆满后回到第一章重温旧招，不会进入封存卷', () => {
    const progress = withProgress({
      cleared: Object.fromEntries(ALL_CHAPTERS.map((id) => [id, true])),
      bosses: { '1': true, '2': true },
    })
    expect(nextGoal(progress)).toEqual({ to: '/chapters/1-1', label: '重温旧招' })
  })
})
