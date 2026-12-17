import { useEffect } from 'react'
import { burst } from '@/effects/fx'
import { sfx } from '@/effects/sfx'
import { useGameStore } from '@/store/gameStore'

/** 破境弹层：破境时播一次音效与金光，3 秒后自动收功，点击任意处提前关闭。 */
export function LevelUpOverlay() {
  const levelUp = useGameStore((state) => state.levelUp)
  const dismissLevelUp = useGameStore((state) => state.dismissLevelUp)

  useEffect(() => {
    if (!levelUp) return undefined
    sfx.levelup()
    if (typeof window !== 'undefined') {
      burst(window.innerWidth / 2, window.innerHeight / 2 - 30, true)
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') dismissLevelUp()
    }
    const timer = window.setTimeout(dismissLevelUp, 3000)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [levelUp, dismissLevelUp])

  return (
    <div
      id="overlay"
      className="overlay"
      hidden={!levelUp}
      onClick={dismissLevelUp}
      role="presentation"
    >
      {levelUp ? (
        <div className="levelup" role="alertdialog" aria-label="破境" aria-modal="true">
          <div className="levelup-seal">破境</div>
          <div className="levelup-name">{levelUp.name}</div>
          <div className="levelup-note">{levelUp.note}</div>
        </div>
      ) : null}
    </div>
  )
}
