import { Link, NavLink } from 'react-router-dom'
import { nextRealm, realmOf } from '@/domain/progress'
import { paths } from '@/routes/paths'
import { useGameStore } from '@/store/gameStore'

/** 顶栏：山门入口、境界修为、连击、兵器谱 / 错题簿 / 音效开关。 */
export function TopBar() {
  const xp = useGameStore((state) => state.progress.xp)
  const wrongCount = useGameStore((state) => state.progress.wrong.length)
  const sound = useGameStore((state) => state.progress.sound)
  const run = useGameStore((state) => state.run)
  const combo = useGameStore((state) => state.combo)
  const toggleSound = useGameStore((state) => state.toggleSound)

  const realm = realmOf(xp)
  const upcoming = nextRealm(xp)
  const percent = upcoming
    ? Math.max(0, Math.min(100, ((xp - realm.xp) / (upcoming.xp - realm.xp)) * 100))
    : 100

  return (
    <header className="topbar">
      <Link className="brand" to={paths.home} aria-label="Prometheus 江湖录 · 回山门">
        <span className="seal-logo">录</span>
        <span className="brand-text">
          <span className="brand-en">Prometheus</span>
          <span className="brand-cn">江湖录</span>
        </span>
      </Link>

      <div className="topbar-stats" id="topStats" aria-live="polite">
        <div className="tp-realm" title={realm.note}>
          <span className="tp-realm-tag">境界</span>
          <strong>{realm.name}</strong>
        </div>
        <div className="tp-bar-wrap">
          <div className="tp-bar">
            <i style={{ width: `${percent.toFixed(1)}%` }} />
          </div>
          <span className="tp-xp">
            {xp}
            {upcoming ? ` / ${upcoming.xp}` : ' · 圆满'}
          </span>
        </div>
        {run && !run.finished && combo >= 2 ? <div className="tp-combo">连击 ×{combo}</div> : null}
      </div>

      <nav className="topbar-nav" aria-label="功能入口">
        <NavLink
          className={({ isActive }) => `chip-link nav-codex${isActive ? ' active' : ''}`}
          to={paths.codex}
        >
          兵器谱
        </NavLink>
        <NavLink
          className={({ isActive }) => `chip-link nav-wrong${isActive ? ' active' : ''}`}
          to={paths.wrong}
        >
          错题簿
          <span className="badge-dot" id="wrongDot" hidden={wrongCount === 0}>
            {wrongCount > 0 ? wrongCount : ''}
          </span>
        </NavLink>
        <button
          className={`chip-btn${sound ? '' : ' off'}`}
          id="soundBtn"
          type="button"
          aria-label="切换音效"
          aria-pressed={sound}
          title={sound ? '音效：开' : '音效：关'}
          onClick={toggleSound}
        >
          ♪
        </button>
      </nav>
    </header>
  )
}
