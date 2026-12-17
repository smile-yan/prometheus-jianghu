/**
 * 站内路由表：所有页面 URL 都在这里集中生成，避免散落的硬编码路径。
 * 使用 History 路由（真实路径），部署时需将未知路径回退到 index.html。
 */
export const paths = {
  home: '/',
  codex: '/codex',
  wrong: '/wrong',
  practice: '/practice',
  volume: (volumeId: number | string) => `/volumes/${volumeId}`,
  chapter: (chapterId: string) => `/chapters/${encodeURIComponent(chapterId)}`,
  boss: (volumeId: number | string) => `/volumes/${volumeId}/boss`,
} as const

/** 这些路径承载一局进行中的拆招/论剑/闭关，离开后应清空临时局状态。 */
export function isDuelPath(pathname: string): boolean {
  return (
    /^\/chapters\/[^/]+\/?$/.test(pathname) ||
    /^\/volumes\/[^/]+\/boss\/?$/.test(pathname) ||
    /^\/practice\/?$/.test(pathname)
  )
}

/**
 * 把旧版 hash 链接（#/chapter/1-1 等）映射为新版路径，便于旧书签继续可用。
 * 返回 null 表示不是旧版链接。
 */
export function legacyHashToPath(hash: string): string | null {
  if (!hash.startsWith('#/')) return null
  const raw = hash.slice(2).replace(/\/+$/, '')
  const [page = '', id = ''] = raw.split('/')
  switch (page) {
    case '':
    case 'home':
      return paths.home
    case 'volume':
      return id ? paths.volume(encodeURIComponent(id)) : null
    case 'chapter':
      return id ? paths.chapter(id) : null
    case 'boss':
      return id ? paths.boss(encodeURIComponent(id)) : null
    case 'codex':
      return paths.codex
    case 'wrong':
      return paths.wrong
    case 'practice':
      return paths.practice
    default:
      return null
  }
}
