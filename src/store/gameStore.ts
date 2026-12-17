import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { codex } from '@/data'
import { getBoss, getChapter, getQuestionEntry, getVolume } from '@/domain/catalog'
import {
  createFreshProgress,
  isCodexOpen,
  isVolumeCleared,
  isVolumeUnlocked,
  loadProgress,
  realmOf,
  saveProgress,
  type Progress,
  type StorageLike,
} from '@/domain/progress'
import { checkAnswer } from '@/domain/quiz'
import {
  createBossRun,
  createChapterRun,
  createPracticeRun,
  willFinish,
  type AnswerFeedback,
  type ChapterRun,
  type Run,
} from '@/domain/session'
import type { AnswerResponse, Boss, Chapter, CodexEntry, Realm } from '@/domain/types'
import { banner, burst, flash, floatText, shake, splat } from '@/effects/fx'
import { sfx } from '@/effects/sfx'
import { shortText } from '@/lib/format'
import { viewportCenter, type Point } from '@/lib/pointer'

export interface ToastMessage {
  id: number
  text: string
}

export interface GameState {
  /** 持久化进度（localStorage 存档键 prom-jianghu-v1） */
  progress: Progress
  /** 当前进行中的一局：章节 / 论剑 / 闭关；离开拆招页面后清空 */
  run: Run | null
  combo: number
  /** 待展示的破境弹层 */
  levelUp: Realm | null
  toast: ToastMessage | null
}

export interface GameActions {
  startChapterRun: (chapterId: string, onlyUnsolved?: boolean) => void
  retryChapter: () => void
  startBossRun: (volumeId: number) => void
  retryBoss: () => void
  startPracticeRun: () => void
  beginPractice: () => void
  leaveRunContext: () => void
  submitAnswer: (response: AnswerResponse, point?: Point) => void
  nextStep: () => void
  dismissLevelUp: () => void
  toggleSound: () => void
  resetProgress: () => void
}

export type GameStore = GameState & GameActions

export interface GameStoreOptions {
  initialProgress?: Progress
  /** 不传则使用 localStorage；显式传 null 可关闭持久化（测试用）。 */
  storage?: StorageLike | null
}

function playAnswerEffects(
  ok: boolean,
  gained: number,
  bonus: number,
  combo: number,
  point: Point,
): void {
  if (ok) {
    burst(point.x, point.y, bonus > 0)
    flash('gold')
    if (gained > 0) floatText(`+${gained}`, point.x, Math.max(90, point.y - 18))
    if (bonus > 0) {
      banner('一气呵成', `连击 ×${combo} · 额外 +5 修为`)
      sfx.win()
    } else {
      sfx.hit()
    }
  } else {
    splat(point.x, point.y)
    shake()
    flash('red')
    floatText('走火入魔', point.x, Math.max(90, point.y - 18), true)
    sfx.miss()
  }
}

function viewport(): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: 0, height: 0 }
  return { width: window.innerWidth, height: window.innerHeight }
}

/**
 * 工厂式 store：生产环境用模块级单例，测试可创建隔离实例。
 * 所有会对进度产生影响的动作都会立刻写入本地存档。
 */
export function createGameStore(options: GameStoreOptions = {}) {
  const storage = options.storage
  let nextRunId = 1
  let nextToastId = 1
  const timers = new Set<ReturnType<typeof setTimeout>>()

  const schedule = (task: () => void, delay: number): void => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      task()
    }, delay)
    timers.add(timer)
  }

  const clearScheduled = (): void => {
    for (const timer of timers) clearTimeout(timer)
    timers.clear()
  }

  return createStore<GameStore>()((set, get) => {
    const save = (progress: Progress): void => {
      saveProgress(progress, storage)
    }

    const showToast = (text: string): void => {
      set({ toast: { id: nextToastId++, text } })
    }

    const beginChapterRun = (chapter: Chapter, onlyUnsolved: boolean): void => {
      const progress = get().progress
      const run = createChapterRun({
        chapter,
        solved: progress.solved,
        wasCleared: progress.cleared[chapter.id] === true,
        onlyUnsolved,
        id: nextRunId++,
      })
      set({ run, combo: 0 })
    }

    const beginBossRun = (boss: Boss): void => {
      set({ run: createBossRun(boss, nextRunId++), combo: 0 })
    }

    const finishRun = (): void => {
      const state = get()
      const run = state.run
      if (!run || run.finished) return

      const beforeRealm = realmOf(state.progress.xp)
      let nextProgress = state.progress
      let finishedRun: Run
      let codexToast: string | null = null
      let bonusToast: string | null = null

      if (run.mode === 'chapter') {
        const chapter = getChapter(run.chapterId)
        let clearBonus = 0
        let newCodex: CodexEntry[] = []

        if (chapter) {
          const allSolved = chapter.questions.every(
            (question) => nextProgress.solved[question.id] === true,
          )
          if (allSolved && nextProgress.cleared[chapter.id] !== true) {
            nextProgress = {
              ...nextProgress,
              xp: nextProgress.xp + 12,
              cleared: { ...nextProgress.cleared, [chapter.id]: true },
            }
            clearBonus = 12
            newCodex = codex.filter(
              (entry) => entry.from === chapter.id && isCodexOpen(entry, nextProgress),
            )
          }
        }

        finishedRun = {
          ...run,
          finished: true,
          locked: true,
          clearBonus,
          xp: run.xp + clearBonus,
          newCodex,
        }
        if (clearBonus > 0) sfx.win()
        if (newCodex.length > 0) {
          codexToast = `兵器谱显影：${newCodex.map((entry) => entry.name).join('、')}`
        }
      } else if (run.mode === 'boss') {
        const win = run.bossHp <= 0
        let clearBonus = 0
        if (win && nextProgress.bosses[run.key] !== true) {
          nextProgress = {
            ...nextProgress,
            xp: nextProgress.xp + 20,
            bosses: { ...nextProgress.bosses, [run.key]: true },
          }
          clearBonus = 20
        }

        finishedRun = { ...run, finished: true, locked: true, win, clearBonus, xp: run.xp + clearBonus }

        const { width, height } = viewport()
        if (win) {
          sfx.win()
          flash('gold')
          burst(width / 2, height * 0.35, true)
          if (clearBonus > 0) bonusToast = `论剑得胜 · 额外修为 +${clearBonus}`
        } else {
          sfx.miss()
          splat(width / 2, height * 0.55)
        }
      } else {
        finishedRun = { ...run, finished: true, locked: true }
      }

      save(nextProgress)
      set({ progress: nextProgress, run: finishedRun })

      const afterRealm = realmOf(nextProgress.xp)
      if (afterRealm.name !== beforeRealm.name) {
        schedule(() => set({ levelUp: afterRealm }), 650)
      }
      if (codexToast) schedule(() => showToast(codexToast), 950)
      if (bonusToast) schedule(() => showToast(bonusToast), 700)
    }

    return {
      progress: options.initialProgress ?? loadProgress(storage),
      run: null,
      combo: 0,
      levelUp: null,
      toast: null,

      startChapterRun(chapterId, onlyUnsolved = false) {
        const chapter = getChapter(chapterId)
        if (!chapter) return
        const volume = getVolume(chapter.vol)
        if (!volume || !isVolumeUnlocked(volume, get().progress)) return
        beginChapterRun(chapter, onlyUnsolved)
      },

      retryChapter() {
        const current = get().run
        if (!current || current.mode !== 'chapter') return
        const chapter = getChapter(current.chapterId)
        if (!chapter) return
        beginChapterRun(chapter, true)
        showToast('再战未破之招')
      },

      startBossRun(volumeId) {
        const volume = getVolume(volumeId)
        if (!volume) return
        const boss = getBoss(volume.boss)
        if (!boss) return
        const progress = get().progress
        if (!isVolumeUnlocked(volume, progress) || !isVolumeCleared(volume, progress)) return
        beginBossRun(boss)
      },

      retryBoss() {
        const current = get().run
        if (!current || current.mode !== 'boss') return
        const volume = getVolume(current.volumeId)
        const boss = volume ? getBoss(volume.boss) : undefined
        if (!boss) return
        beginBossRun(boss)
        showToast('调息完毕 · 再度叫阵')
      },

      startPracticeRun() {
        const wrong = [...get().progress.wrong]
        if (wrong.length === 0) return
        set({ run: createPracticeRun(wrong, nextRunId++), combo: 0 })
      },

      beginPractice() {
        set({ run: null, combo: 0 })
        get().startPracticeRun()
      },

      leaveRunContext() {
        const state = get()
        if (state.run || state.combo) set({ run: null, combo: 0 })
      },

      submitAnswer(response, point) {
        const state = get()
        const run = state.run
        if (!run || run.locked || run.finished) return

        const entry = getQuestionEntry(run.qids[run.idx])
        if (!entry) return
        const question = entry.question
        const ok = checkAnswer(question, response)

        const progress = state.progress
        const beforeRealm = realmOf(progress.xp)
        const first = progress.solved[question.id] !== true

        let gained = 0
        let bonus = 0
        let combo = state.combo
        let bestCombo = progress.bestCombo
        let solved = progress.solved
        let wrong = progress.wrong
        let toastText: string | null = null

        if (ok) {
          combo += 1
          if (combo > bestCombo) bestCombo = combo
          if (first) {
            gained += run.mode === 'boss' ? 15 : 10
            solved = { ...solved, [question.id]: true }
          }
          if (first && combo % 3 === 0) {
            bonus = 5
            gained += bonus
          }
          if (wrong.includes(question.id)) {
            wrong = wrong.filter((id) => id !== question.id)
            toastText = `走火入魔已解：${shortText(question.prompt, 18)}`
          }
        } else {
          combo = 0
          if (!wrong.includes(question.id)) wrong = [...wrong, question.id]
        }

        const nextProgress: Progress = {
          ...progress,
          xp: progress.xp + gained,
          bestCombo,
          solved,
          wrong,
        }
        save(nextProgress)

        const feedback: AnswerFeedback = { ok, response, gained, bonus, combo, first }
        const shared = {
          results: run.results.map((value, index) => (index === run.idx ? ok : value)),
          correct: run.correct + (ok ? 1 : 0),
          wrong: run.wrong + (ok ? 0 : 1),
          xp: run.xp + gained,
          locked: true,
          feedback,
        }

        let nextRun: Run
        if (run.mode === 'boss') {
          const boss = getBoss(run.volumeId)
          if (ok) {
            const bossHp = Math.max(0, run.bossHp - 1)
            const lines = boss?.lines
            const taunt =
              bossHp <= 0
                ? (lines?.defeat ?? run.taunt)
                : (lines?.hit[Math.min(bossHp, lines.hit.length - 1)] ?? run.taunt)
            nextRun = {
              ...run,
              ...shared,
              bossHp,
              hitSeq: run.hitSeq + 1,
              taunt,
              tauntSeq: run.tauntSeq + 1,
            }
          } else {
            const playerHp = Math.max(0, run.playerHp - 1)
            const misses = boss?.lines.miss
            const missIndex = (Math.max(1, shared.wrong) - 1) % Math.max(1, misses?.length ?? 0)
            const taunt = misses?.[missIndex] ?? run.taunt
            nextRun = {
              ...run,
              ...shared,
              playerHp,
              taunt,
              tauntSeq: run.tauntSeq + 1,
            }
          }
        } else if (run.mode === 'chapter') {
          const chapterRun: ChapterRun = { ...run, ...shared }
          nextRun = chapterRun
        } else {
          nextRun = { ...run, ...shared }
        }

        const patch: Partial<GameState> = {
          progress: nextProgress,
          run: nextRun,
          combo,
        }
        if (toastText) patch.toast = { id: nextToastId++, text: toastText }
        set(patch)

        playAnswerEffects(ok, gained, bonus, combo, point ?? viewportCenter())
        if (ok && bonus > 0) schedule(() => sfx.stamp(), 200)

        const afterRealm = realmOf(nextProgress.xp)
        if (afterRealm.name !== beforeRealm.name) {
          schedule(() => set({ levelUp: afterRealm }), bonus > 0 ? 950 : 560)
        }
      },

      nextStep() {
        const state = get()
        const run = state.run
        if (!run || !run.locked || run.finished) return
        if (willFinish(run)) {
          finishRun()
          return
        }
        set({
          run: { ...run, idx: run.idx + 1, locked: false, feedback: null },
        })
        sfx.click()
      },

      dismissLevelUp() {
        if (get().levelUp) set({ levelUp: null })
      },

      toggleSound() {
        const progress = get().progress
        const sound = !progress.sound
        const nextProgress: Progress = { ...progress, sound }
        save(nextProgress)
        sfx.setOn(sound)
        if (sound) sfx.select()
        set({ progress: nextProgress })
      },

      resetProgress() {
        clearScheduled()
        const progress = createFreshProgress()
        save(progress)
        sfx.setOn(true)
        set({
          progress,
          run: null,
          combo: 0,
          levelUp: null,
          toast: { id: nextToastId++, text: '已重入江湖 · 从头再来' },
        })
      },
    }
  })
}

/** 应用运行时使用的唯一 store。 */
export const gameStore = createGameStore()

/** React 组件读取 store 的 hook。 */
export function useGameStore<T>(selector: (state: GameStore) => T): T {
  return useStore(gameStore, selector)
}
