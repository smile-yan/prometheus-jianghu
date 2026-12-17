// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFreshProgress, loadProgress, saveProgress, type Progress, type StorageLike } from '@/domain/progress'
import { getQuestionEntry } from '@/domain/catalog'
import type { Run } from '@/domain/session'
import type { AnswerResponse, Question } from '@/domain/types'
import { createGameStore } from './gameStore'

type Store = ReturnType<typeof createGameStore>

function memoryStorage(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
  }
}

function setup(patch?: Partial<Progress>): { store: Store; storage: ReturnType<typeof memoryStorage> } {
  const storage = memoryStorage()
  if (patch) {
    saveProgress({ ...createFreshProgress(), ...patch }, storage)
  }
  const store = createGameStore({ storage })
  return { store, storage }
}

function mustRun(store: Store): Run {
  const run = store.getState().run
  if (!run) throw new Error('期望存在进行中的一局')
  return run
}

function currentQuestion(store: Store): Question {
  const run = mustRun(store)
  const entry = getQuestionEntry(run.qids[run.idx])
  if (!entry) throw new Error(`找不到当前题目：${run.qids[run.idx]}`)
  return entry.question
}

function correctResponse(question: Question): AnswerResponse {
  if (question.type === 'single') return question.answer
  if (question.type === 'multi') return [...question.answer]
  return question.answer
}

function wrongResponse(question: Question): AnswerResponse {
  if (question.type === 'single') return (question.answer + 1) % question.options.length
  if (question.type === 'multi') return []
  return '__definitely_wrong__'
}

/** 作答当前题，不自动进入下一题。 */
function answer(store: Store, correct: boolean): Question {
  const question = currentQuestion(store)
  store.getState().submitAnswer(correct ? correctResponse(question) : wrongResponse(question), {
    x: 100,
    y: 200,
  })
  return question
}

/** 作答并点击“下一式 / 收功”。 */
function answerAndAdvance(store: Store, correct = true): Question {
  const question = answer(store, correct)
  store.getState().nextStep()
  return question
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('开局与守卫', () => {
  it('锁定内容、非法 id 与没有错题时不会开局', () => {
    const { store } = setup()

    store.getState().startChapterRun('2-1')
    expect(store.getState().run).toBeNull()

    store.getState().startChapterRun('no-such-chapter')
    expect(store.getState().run).toBeNull()

    store.getState().startBossRun(1)
    expect(store.getState().run).toBeNull()

    store.getState().startPracticeRun()
    expect(store.getState().run).toBeNull()

    store.getState().retryChapter()
    store.getState().retryBoss()
    store.getState().submitAnswer(0, { x: 0, y: 0 })
    store.getState().nextStep()
    expect(store.getState().run).toBeNull()
    expect(store.getState().progress.xp).toBe(0)
  })

  it('卷一已通关但论剑台未胜时，仍不能进入卷二', () => {
    const { store } = setup({
      cleared: { '1-1': true, '1-2': true, '1-3': true },
    })

    store.getState().startChapterRun('2-1')
    expect(store.getState().run).toBeNull()

    store.getState().startBossRun(2)
    expect(store.getState().run).toBeNull()

    store.getState().startBossRun(1)
    expect(mustRun(store).mode).toBe('boss')
  })

  it('进入章节会建立对应的一局，离开拆招上下文会清空临时局但保留进度', () => {
    const { store } = setup()
    store.getState().startChapterRun('1-1')
    const run = mustRun(store)
    expect(run.mode).toBe('chapter')
    expect(run.qids).toEqual(['1-1-q1', '1-1-q2', '1-1-q3', '1-1-q4'])

    answer(store, true)
    expect(store.getState().combo).toBe(1)

    store.getState().leaveRunContext()
    expect(store.getState().run).toBeNull()
    expect(store.getState().combo).toBe(0)
    expect(store.getState().progress.xp).toBe(10)
    expect(store.getState().progress.solved['1-1-q1']).toBe(true)
  })
})

describe('章节修炼', () => {
  it('答错记错题、连对触发一气呵成；重战未破之招后全通并解锁兵器谱', () => {
    const { store, storage } = setup()
    store.getState().startChapterRun('1-1')
    const firstRunId = mustRun(store).id

    // 第 1 题答错
    const q1 = answer(store, false)
    expect(q1.id).toBe('1-1-q1')
    let state = store.getState()
    expect(state.progress.xp).toBe(0)
    expect(state.progress.wrong).toEqual(['1-1-q1'])
    expect(state.combo).toBe(0)
    expect(state.run).toMatchObject({
      locked: true,
      correct: 0,
      wrong: 1,
      results: [false, undefined, undefined, undefined],
      feedback: { ok: false, response: 2, gained: 0, bonus: 0, combo: 0, first: true },
    })

    // 锁定期间重复提交无效
    state.submitAnswer(1, { x: 0, y: 0 })
    expect(store.getState().run?.feedback?.ok).toBe(false)
    expect(store.getState().progress.xp).toBe(0)

    store.getState().nextStep()
    expect(mustRun(store)).toMatchObject({ idx: 1, locked: false, feedback: null })

    // 第 2、3、4 题连续答对：+10、+10、+15（第 3 连击额外 +5）
    answerAndAdvance(store, true)
    answerAndAdvance(store, true)
    const q4 = answerAndAdvance(store, true)
    expect(q4.id).toBe('1-1-q4')

    state = store.getState()
    expect(state.progress.xp).toBe(35)
    expect(state.combo).toBe(3)
    expect(state.progress.bestCombo).toBe(3)
    expect(state.progress.wrong).toEqual(['1-1-q1'])
    expect(state.progress.cleared).toEqual({})
    expect(state.run).toMatchObject({
      finished: true,
      correct: 3,
      wrong: 1,
      xp: 35,
      clearBonus: 0,
      newCodex: [],
    })
    // 已悟 3 式但未全通，不算通关
    expect(Object.keys(state.progress.solved)).toHaveLength(3)

    // 再战未破之招：只带未答对的第 1 题
    store.getState().retryChapter()
    state = store.getState()
    expect(state.run?.id).toBeGreaterThan(firstRunId)
    expect(state.run).toMatchObject({
      mode: 'chapter',
      qids: ['1-1-q1'],
      idx: 0,
      wasCleared: false,
      locked: false,
      finished: false,
    })
    expect(state.combo).toBe(0)
    expect(state.toast?.text).toBe('再战未破之招')

    // 攻破最后一题并收功：首次全通 +12，解锁 3 条图鉴
    answerAndAdvance(store, true)
    state = store.getState()
    expect(state.progress.cleared).toEqual({ '1-1': true })
    expect(state.progress.xp).toBe(57)
    expect(state.progress.bestCombo).toBe(3)
    expect(state.progress.wrong).toEqual([])
    expect(state.run).toMatchObject({
      finished: true,
      correct: 1,
      wrong: 0,
      xp: 22,
      clearBonus: 12,
    })
    expect(state.run?.newCodex.map((entry) => entry.name)).toEqual([
      'Pull 拉取',
      'Exporter',
      'Pushgateway',
    ])

    // 存档已同步
    expect(loadProgress(storage)).toEqual(state.progress)
    expect(storage.map.has('prom-jianghu-v1')).toBe(true)

    // 950ms 后提示兵器谱显影
    vi.advanceTimersByTime(949)
    expect(store.getState().toast?.text).not.toContain('兵器谱显影')
    vi.advanceTimersByTime(1)
    expect(store.getState().toast?.text).toBe('兵器谱显影：Pull 拉取、Exporter、Pushgateway')
  })

  it('全对通关、跨境界时延迟弹出破境并可关闭', () => {
    const { store } = setup({ xp: 10 })
    store.getState().startChapterRun('1-1')

    for (let index = 0; index < 4; index += 1) {
      answerAndAdvance(store, true)
    }

    let state = store.getState()
    expect(state.progress.xp).toBe(67)
    expect(state.progress.cleared).toEqual({ '1-1': true })
    expect(state.progress.bestCombo).toBe(4)
    expect(state.run).toMatchObject({
      finished: true,
      wrong: 0,
      correct: 4,
      xp: 57,
      clearBonus: 12,
      newCodex: [
        expect.objectContaining({ name: 'Pull 拉取' }),
        expect.objectContaining({ name: 'Exporter' }),
        expect.objectContaining({ name: 'Pushgateway' }),
      ],
    })
    expect(state.levelUp).toBeNull()

    vi.advanceTimersByTime(649)
    expect(store.getState().levelUp).toBeNull()
    vi.advanceTimersByTime(1)
    state = store.getState()
    expect(state.levelUp).toMatchObject({ name: '略有小成' })

    store.getState().dismissLevelUp()
    expect(store.getState().levelUp).toBeNull()
  })

  it('已通关章节重温全对时不再重复发放全通赏', () => {
    const { store } = setup({
      xp: 57,
      cleared: { '1-1': true },
      solved: { '1-1-q1': true, '1-1-q2': true, '1-1-q3': true, '1-1-q4': true },
    })

    store.getState().startChapterRun('1-1')
    expect(mustRun(store)).toMatchObject({ wasCleared: true, qids: ['1-1-q1', '1-1-q2', '1-1-q3', '1-1-q4'] })

    for (let index = 0; index < 4; index += 1) {
      answerAndAdvance(store, true)
    }

    const state = store.getState()
    expect(state.run).toMatchObject({ finished: true, wrong: 0, clearBonus: 0, xp: 0, newCodex: [] })
    expect(state.progress.xp).toBe(57)
  })
})

describe('闭关重修', () => {
  it('答对即从错题簿划去，最后答对仍能看到结算', () => {
    const { store } = setup({ xp: 5, wrong: ['1-1-q1', '1-1-q3'] })

    store.getState().startPracticeRun()
    expect(mustRun(store)).toMatchObject({
      mode: 'practice',
      key: 'wrong',
      qids: ['1-1-q1', '1-1-q3'],
    })

    const q1 = answerAndAdvance(store, true)
    expect(q1.id).toBe('1-1-q1')
    let state = store.getState()
    expect(state.progress.wrong).toEqual(['1-1-q3'])
    expect(state.progress.xp).toBe(15)
    expect(state.toast?.text.startsWith('走火入魔已解：')).toBe(true)

    answerAndAdvance(store, true)
    state = store.getState()
    expect(state.progress.wrong).toEqual([])
    expect(state.progress.xp).toBe(25)
    expect(state.run).toMatchObject({
      finished: true,
      correct: 2,
      wrong: 0,
      clearBonus: 0,
      xp: 20,
    })
    expect(state.progress.cleared).toEqual({})
    expect(state.progress.solved).toMatchObject({ '1-1-q1': true, '1-1-q3': true })

    store.getState().leaveRunContext()
    store.getState().startPracticeRun()
    expect(store.getState().run).toBeNull()
  })

  it('闭关中仍答错则保留在错题簿，结算为未全通', () => {
    const { store } = setup({ wrong: ['1-1-q1'] })

    store.getState().startPracticeRun()
    answerAndAdvance(store, false)

    const state = store.getState()
    expect(state.progress.wrong).toEqual(['1-1-q1'])
    expect(state.run).toMatchObject({ finished: true, correct: 0, wrong: 1, xp: 0 })
    expect(state.progress.xp).toBe(0)
  })

  it('beginPractice 先清空旧局再以当前错题开新局', () => {
    const { store } = setup({ wrong: ['1-1-q1', '1-1-q2'] })
    store.getState().startPracticeRun()
    const firstId = mustRun(store).id
    store.getState().beginPractice()
    expect(mustRun(store).id).toBeGreaterThan(firstId)
    expect(mustRun(store).qids).toEqual(['1-1-q1', '1-1-q2'])
  })
})

describe('论剑台', () => {
  function volumeOneCleared(extra: Partial<Progress> = {}): Partial<Progress> {
    return {
      xp: 100,
      cleared: { '1-1': true, '1-2': true, '1-3': true },
      ...extra,
    }
  }

  it('连破四招得胜：论剑赏 +20、解锁第二卷、剩余气血保留', () => {
    const { store } = setup(volumeOneCleared())
    store.getState().startBossRun(1)

    expect(mustRun(store)).toMatchObject({
      mode: 'boss',
      key: '1',
      volumeId: 1,
      bossHp: 4,
      playerHp: 3,
      win: false,
      taunt: '后生，连四件兵器都分不清，也敢闯藏经阁？',
    })

    answerAndAdvance(store, true)
    expect(mustRun(store)).toMatchObject({ bossHp: 3, hitSeq: 1 })
    answerAndAdvance(store, true)
    expect(mustRun(store)).toMatchObject({ bossHp: 2, hitSeq: 2 })
    answerAndAdvance(store, true) // 第 3 连击额外 +5
    expect(mustRun(store)).toMatchObject({ bossHp: 1, hitSeq: 3, locked: false })
    expect(store.getState().progress.xp).toBe(150)

    answer(store, true)
    expect(mustRun(store)).toMatchObject({ bossHp: 0, locked: true })
    expect(mustRun(store).feedback).toMatchObject({ ok: true, gained: 15, bonus: 0, combo: 4 })
    expect(mustRun(store).finished).toBe(false)

    // 气血归零后虽还有两题，但收剑即结算
    store.getState().nextStep()
    let state = store.getState()
    expect(state.progress.xp).toBe(185)
    expect(state.progress.bosses).toEqual({ '1': true })
    expect(state.progress.cleared).toEqual({ '1-1': true, '1-2': true, '1-3': true })
    expect(state.run).toMatchObject({
      mode: 'boss',
      finished: true,
      win: true,
      correct: 4,
      wrong: 0,
      xp: 85,
      clearBonus: 20,
      bossHp: 0,
      playerHp: 3,
      taunt: '心魔散了……你且去吧。',
    })

    // 第 3 招命中时修为已越过 150，且触发了连击奖励，破境弹层按 950ms 延迟触发
    expect(store.getState().levelUp).toBeNull()
    vi.advanceTimersByTime(700)
    expect(store.getState().levelUp).toBeNull()
    expect(store.getState().toast?.text).toBe('论剑得胜 · 额外修为 +20')
    vi.advanceTimersByTime(249)
    expect(store.getState().levelUp).toBeNull()
    vi.advanceTimersByTime(1)
    expect(store.getState().levelUp?.name).toBe('登堂入室')
    store.getState().dismissLevelUp()

    // 论剑得胜解锁第二卷
    state = store.getState()
    state.leaveRunContext()
    state.startChapterRun('2-1')
    expect(mustRun(store).mode).toBe('chapter')
    expect(mustRun(store).key).toBe('2-1')
  })

  it('再次战胜已胜守关人不再重复发放论剑赏', () => {
    const { store } = setup(
      volumeOneCleared({
        bosses: { '1': true },
        xp: 185,
        solved: { 'b1-q1': true, 'b1-q2': true, 'b1-q3': true, 'b1-q4': true },
      }),
    )
    store.getState().startBossRun(1)
    for (let index = 0; index < 4; index += 1) answerAndAdvance(store, true)

    const state = store.getState()
    expect(state.run).toMatchObject({ finished: true, win: true, clearBonus: 0, xp: 0 })
    expect(state.progress.xp).toBe(185)
    expect(state.progress.bosses).toEqual({ '1': true })
  })

  it('三次答错气血耗尽惜败：不发奖励、不解锁，可重整再战', () => {
    const { store } = setup(volumeOneCleared())
    store.getState().startBossRun(1)
    const firstRunId = mustRun(store).id

    answerAndAdvance(store, false)
    expect(mustRun(store)).toMatchObject({ playerHp: 2, bossHp: 4, tauntSeq: 1 })
    answerAndAdvance(store, false)
    expect(mustRun(store)).toMatchObject({ playerHp: 1, bossHp: 4 })
    answer(store, false)
    expect(mustRun(store)).toMatchObject({ playerHp: 0, locked: true })
    store.getState().nextStep()

    let state = store.getState()
    expect(state.progress.bosses).toEqual({})
    expect(state.progress.xp).toBe(100)
    expect(state.progress.cleared).toEqual({ '1-1': true, '1-2': true, '1-3': true })
    expect(state.run).toMatchObject({
      finished: true,
      win: false,
      clearBonus: 0,
      correct: 0,
      wrong: 3,
      playerHp: 0,
      xp: 0,
    })
    expect(state.progress.wrong).toEqual(['b1-q1', 'b1-q2', 'b1-q3'])

    // 再上论剑台：满血重开
    store.getState().retryBoss()
    state = store.getState()
    expect(state.run?.id).toBeGreaterThan(firstRunId)
    expect(state.run).toMatchObject({
      bossHp: 4,
      playerHp: 3,
      finished: false,
      win: false,
      taunt: '后生，连四件兵器都分不清，也敢闯藏经阁？',
    })
    expect(state.toast?.text).toBe('调息完毕 · 再度叫阵')
  })
})

describe('音效与重置', () => {
  it('切换音效并立即写入存档', () => {
    const { store, storage } = setup({ sound: true })
    expect(loadProgress(storage).sound).toBe(true)

    store.getState().toggleSound()
    expect(store.getState().progress.sound).toBe(false)
    expect(loadProgress(storage).sound).toBe(false)

    store.getState().toggleSound()
    expect(store.getState().progress.sound).toBe(true)
    expect(loadProgress(storage).sound).toBe(true)
  })

  it('重入江湖清空进度、临时局与待触发的延迟事件', () => {
    const { store, storage } = setup({ xp: 10, sound: false })
    store.getState().startChapterRun('1-1')
    for (let index = 0; index < 4; index += 1) answerAndAdvance(store, true)
    expect(store.getState().progress.xp).toBe(67)

    store.getState().resetProgress()
    const state = store.getState()
    expect(state.progress).toEqual(createFreshProgress())
    expect(state.run).toBeNull()
    expect(state.combo).toBe(0)
    expect(state.levelUp).toBeNull()
    expect(state.toast?.text).toBe('已重入江湖 · 从头再来')
    expect(loadProgress(storage)).toEqual(createFreshProgress())

    // 原本 650ms 后会弹出的破境已被取消
    vi.advanceTimersByTime(5000)
    expect(store.getState().levelUp).toBeNull()
  })
})
