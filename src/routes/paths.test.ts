import { describe, expect, it } from 'vitest'
import { isDuelPath, legacyHashToPath, paths } from './paths'

describe('paths · 路由表', () => {
  it('集中生成所有页面 URL', () => {
    expect(paths.home).toBe('/')
    expect(paths.codex).toBe('/codex')
    expect(paths.wrong).toBe('/wrong')
    expect(paths.practice).toBe('/practice')
    expect(paths.volume(2)).toBe('/volumes/2')
    expect(paths.chapter('1-1')).toBe('/chapters/1-1')
    expect(paths.boss(2)).toBe('/volumes/2/boss')
  })
})

describe('isDuelPath', () => {
  it('只把章节、论剑台与闭关视为进行中的拆招页面', () => {
    expect(isDuelPath('/chapters/1-1')).toBe(true)
    expect(isDuelPath('/chapters/2-3/')).toBe(true)
    expect(isDuelPath('/volumes/1/boss')).toBe(true)
    expect(isDuelPath('/practice')).toBe(true)

    expect(isDuelPath('/')).toBe(false)
    expect(isDuelPath('/volumes/1')).toBe(false)
    expect(isDuelPath('/chapters')).toBe(false)
    expect(isDuelPath('/chapters/1-1/extra')).toBe(false)
    expect(isDuelPath('/volumes/1/boss/extra')).toBe(false)
    expect(isDuelPath('/practice/again')).toBe(false)
    expect(isDuelPath('/codex')).toBe(false)
    expect(isDuelPath('/wrong')).toBe(false)
  })
})

describe('legacyHashToPath · 旧版 hash 链接兼容', () => {
  it('把旧的 #/xxx 路由映射到新版真实路径', () => {
    expect(legacyHashToPath('#/home')).toBe('/')
    expect(legacyHashToPath('#/')).toBe('/')
    expect(legacyHashToPath('#/volume/2')).toBe('/volumes/2')
    expect(legacyHashToPath('#/volume/2/')).toBe('/volumes/2')
    expect(legacyHashToPath('#/chapter/1-1')).toBe('/chapters/1-1')
    expect(legacyHashToPath('#/boss/2')).toBe('/volumes/2/boss')
    expect(legacyHashToPath('#/codex')).toBe('/codex')
    expect(legacyHashToPath('#/wrong')).toBe('/wrong')
    expect(legacyHashToPath('#/practice')).toBe('/practice')
  })

  it('忽略普通锚点、未知页面与缺少 id 的旧链接', () => {
    expect(legacyHashToPath('')).toBeNull()
    expect(legacyHashToPath('#section')).toBeNull()
    expect(legacyHashToPath('#/unknown')).toBeNull()
    expect(legacyHashToPath('#/volume')).toBeNull()
    expect(legacyHashToPath('#/chapter')).toBeNull()
    expect(legacyHashToPath('#/boss')).toBeNull()
  })
})
