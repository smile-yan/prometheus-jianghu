import { expect, test, type Page } from '@playwright/test'

interface SavedProgress {
  xp: number
  bestCombo: number
  solved: Record<string, boolean>
  wrong: string[]
  cleared: Record<string, boolean>
  bosses: Record<string, boolean>
  sound: boolean
}

const FRESH: SavedProgress = {
  xp: 0,
  bestCombo: 0,
  solved: {},
  wrong: [],
  cleared: {},
  bosses: {},
  sound: true,
}

const VOL1_CLEARED = { '1-1': true, '1-2': true, '1-3': true }

const errorsByPage = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  errorsByPage.set(page, errors)
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
})

test.afterEach(async ({ page }) => {
  expect(errorsByPage.get(page) ?? []).toEqual([])
})

async function seedProgress(page: Page, patch: Partial<SavedProgress> = {}): Promise<void> {
  await page.goto('/')
  const progress: SavedProgress = { ...FRESH, ...patch }
  await page.evaluate((value) => {
    window.localStorage.setItem('prom-jianghu-v1', JSON.stringify(value))
  }, progress)
}

async function readSaved(page: Page): Promise<SavedProgress | null> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('prom-jianghu-v1')
    return raw ? (JSON.parse(raw) as SavedProgress) : null
  })
}

async function pickOption(page: Page, index: number): Promise<void> {
  await page.locator(`#duel .opt[data-opt="${index}"]`).click()
}

async function clickNext(page: Page, expectedLabel?: string): Promise<void> {
  const button = page.locator('#nextBtn')
  if (expectedLabel) await expect(button).toHaveText(expectedLabel)
  await button.click()
}

test.describe('路由与页面 URL', () => {
  test('首页、卷、章节、兵器谱、错题簿拥有独立 URL，可直接访问与刷新', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle('Prometheus 江湖录')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('江湖录')
    await expect(page.locator('.vol')).toHaveCount(4)
    await expect(page.locator('.vol.locked')).toHaveCount(3)

    await page.getByRole('link', { name: /进入卷壹 初入山门/ }).click()
    await expect(page).toHaveURL('/volumes/1')
    await expect(page).toHaveTitle('卷壹 · 初入山门 · Prometheus 江湖录')
    await expect(page.getByRole('heading', { level: 2, name: '初入山门' })).toBeVisible()
    await expect(page.locator('a.row')).toHaveCount(3)
    await expect(page.locator('.boss-row.locked')).toContainText('守关人未现身')

    await page.locator('a.row', { hasText: '何为 Prometheus' }).click()
    await expect(page).toHaveURL('/chapters/1-1')
    await expect(page).toHaveTitle('何为 Prometheus · Prometheus 江湖录')
    await expect(page.locator('#duel .q-title')).toContainText('Prometheus 是怎么拿到监控数据的？')

    // 真实路径直接刷新仍然停在当前页
    await page.reload()
    await expect(page).toHaveURL('/chapters/1-1')
    await expect(page.locator('#duel .q-title')).toContainText('Prometheus 是怎么拿到监控数据的？')

    const nav = page.locator('.topbar-nav')
    await nav.locator('a', { hasText: '兵器谱' }).click()
    await expect(page).toHaveURL('/codex')
    await expect(page).toHaveTitle('兵器谱 · Prometheus 江湖录')
    await expect(page.locator('.codex-card')).toHaveCount(15)
    await expect(page.locator('.codex-card.open')).toHaveCount(0)
    await expect(nav.locator('a[href="/codex"]')).toHaveAttribute('aria-current', 'page')

    await nav.locator('a', { hasText: '错题簿' }).click()
    await expect(page).toHaveURL('/wrong')
    await expect(page.getByRole('heading', { name: '经脉通畅' })).toBeVisible()
    await expect(page.locator('#wrongDot')).toBeHidden()

    await page.locator('a.brand').click()
    await expect(page).toHaveURL('/')
    await expect(page).toHaveTitle('Prometheus 江湖录')
  })

  test('旧 hash 链接重定向、未解锁直达、空闭关与 404 都得到明确结果', async ({ page }) => {
    await page.goto('/#/home')
    await expect(page).toHaveURL('/')

    await page.goto('/#/chapter/1-1')
    await expect(page).toHaveURL('/chapters/1-1')
    await expect(page.locator('#duel .q-title')).toContainText('Prometheus 是怎么拿到监控数据的？')

    await page.goto('/#/boss/1')
    await expect(page).toHaveURL('/volumes/1/boss')
    await expect(page.getByRole('heading', { name: '此页未启封' })).toBeVisible()

    await page.goto('/volumes/2')
    await expect(page).toHaveURL('/volumes/2')
    await expect(page.getByRole('heading', { name: '此页未启封' })).toBeVisible()

    await page.goto('/chapters/2-1')
    await expect(page).toHaveURL('/chapters/2-1')
    await expect(page.getByRole('heading', { name: '此页未启封' })).toBeVisible()

    await page.goto('/practice')
    await expect(page).toHaveURL('/wrong')
    await expect(page.getByRole('heading', { name: '经脉通畅' })).toBeVisible()

    await page.goto('/no-such-page')
    await expect(page).toHaveURL('/no-such-page')
    await expect(page.getByRole('heading', { name: '此路不通' })).toBeVisible()
    await expect(page).toHaveTitle('此路不通 · Prometheus 江湖录')

    await page.goto('/chapters/not-a-chapter')
    await expect(page.getByRole('heading', { name: '此路不通' })).toBeVisible()

    await page.goto('/volumes/999')
    await expect(page.getByRole('heading', { name: '此路不通' })).toBeVisible()
  })
})

test.describe('章节修炼', () => {
  test('全对通关：单选、多选、连击奖励、结算、兵器谱显影、下一章与存档', async ({ page }) => {
    await page.goto('/chapters/1-1')
    await expect(page.locator('.crumbs')).toContainText('山门')
    await expect(page.locator('.lesson-title')).toHaveText('山门规矩')
    await expect(page.locator('#duel .q-title')).toContainText('Prometheus 是怎么拿到监控数据的？')

    // 第 1 题：单选
    await pickOption(page, 1)
    await expect(page.locator('.feedback .fb-title')).toHaveText('招式已破')
    await expect(page.locator('.feedback .fb-xp')).toHaveText('+10 修为')
    await expect(page.locator('#topStats')).toContainText('10 / 60')
    await clickNext(page, '再拆一式 →')

    // 第 2 题：单选，连击 ×2 显示在顶栏
    await expect(page.locator('#duel .q-title')).toContainText('一条时间序列，靠什么唯一确定身份？')
    await pickOption(page, 1)
    await expect(page.locator('.feedback .fb-title')).toHaveText('招式已破')
    await expect(page.locator('.tp-combo')).toHaveText('连击 ×2')
    await expect(page.locator('#topStats')).toContainText('20 / 60')
    await clickNext(page, '再拆一式 →')

    // 第 3 题：多选，可反复勾选；连击 3 触发额外 +5
    await expect(page.locator('#duel .q-kind')).toHaveText('拆招 · 多选')
    await expect(page.locator('#submitMulti')).toBeDisabled()
    await pickOption(page, 0)
    await expect(page.locator('#submitMulti')).toBeEnabled()
    await pickOption(page, 0)
    await expect(page.locator('#submitMulti')).toBeDisabled()
    await pickOption(page, 0)
    await pickOption(page, 1)
    await pickOption(page, 2)
    await expect(page.locator('#submitMulti')).toBeEnabled()
    await page.locator('#submitMulti').click()

    await expect(page.locator('.feedback .fb-title')).toHaveText('一气呵成！')
    await expect(page.locator('.fb-combo')).toHaveText('连击 ×3 · 一气呵成 额外 +5')
    await expect(page.locator('.feedback .fb-xp')).toHaveText('+15 修为')
    await expect(page.locator('#topStats')).toContainText('35 / 60')
    await clickNext(page, '再拆一式 →')

    // 第 4 题：单选，答完即可收功
    await expect(page.locator('#duel .q-title')).toContainText('短命批处理任务')
    await pickOption(page, 1)
    await expect(page.locator('.feedback .fb-title')).toHaveText('招式已破')
    await clickNext(page, '收功')

    // 结算：全通赏 +12，解锁 3 条图鉴
    await expect(page.locator('.endcard h3')).toHaveText('残页已悟')
    await expect(page.locator('.endcard .end-seal')).toHaveText('悟')
    await expect(page.locator('.end-stats')).toContainText('4 / 4')
    await expect(page.locator('.end-stats')).toContainText('+57')
    await expect(page.locator('.loot')).toContainText('入兵器谱')
    await expect(page.locator('.loot-item')).toHaveCount(3)
    await expect(page.locator('.loot')).toContainText('Pull 拉取')
    await expect(page.locator('#topStats')).toContainText('57 / 60')
    await expect(page.locator('.tp-combo')).toHaveCount(0)
    await expect(page.locator('#toast')).toContainText('兵器谱显影：Pull 拉取、Exporter、Pushgateway')

    const saved = await readSaved(page)
    expect(saved?.cleared).toEqual({ '1-1': true })
    expect(saved?.xp).toBe(57)
    expect(Object.keys(saved?.solved ?? {})).toHaveLength(4)
    expect(saved?.wrong).toEqual([])

    await page.getByRole('link', { name: /下一页残页/ }).click()
    await expect(page).toHaveURL('/chapters/1-2')
    await expect(page.getByRole('heading', { level: 2, name: '四象兵器' })).toBeVisible()
    await expect(page.locator('#duel .q-title')).toContainText('HTTP 请求的累计总次数')

    await page.locator('.topbar-nav a', { hasText: '兵器谱' }).click()
    await expect(page).toHaveURL('/codex')
    await expect(page.locator('.codex-card.open')).toHaveCount(3)
    await expect(page.locator('.chapter-head p')).toContainText('已显影 3 / 15 件')
    await expect(page.locator('.codex-card.open', { hasText: 'Pull 拉取' })).toContainText(
      '得自 初入山门 · 第一式',
    )

    await page.reload()
    await expect(page.locator('.codex-card.open')).toHaveCount(3)
  })

  test('已解锁章节可直达；填空题支持空答校验、宽松匹配与回车提交', async ({ page }) => {
    await seedProgress(page, { cleared: { '1-1': true } })

    await page.goto('/chapters/1-2')
    await expect(page).toHaveURL('/chapters/1-2')
    await expect(page.getByRole('heading', { level: 2, name: '四象兵器' })).toBeVisible()
    await expect(page.locator('.lesson-title')).toHaveText('四种指标，四件兵器')

    await pickOption(page, 0)
    await expect(page.locator('.feedback .fb-title')).toHaveText('招式已破')
    await clickNext(page)

    await pickOption(page, 1)
    await clickNext(page)

    await pickOption(page, 0)
    await pickOption(page, 1)
    await pickOption(page, 2)
    await page.locator('#submitMulti').click()
    await expect(page.locator('.feedback .fb-title')).toHaveText('一气呵成！')
    await clickNext(page)

    // 第 4 题：填空
    await expect(page.locator('#duel .q-kind')).toHaveText('补全秘籍 · 填空')
    const input = page.locator('#fillInput')
    await expect(input).toBeFocused()

    // 空答：不判错、不记错题，只标红提示
    await page.locator('#submitFill').click()
    await expect(input).toHaveClass(/bad/)
    await expect(page.locator('.feedback')).toHaveCount(0)

    // 填入带空格和全角括号的写法，回车提交
    await input.fill(' Rate（） ')
    await expect(input).not.toHaveClass(/bad/)
    await input.press('Enter')
    await expect(page.locator('.feedback .fb-title')).toHaveText('招式已破')
    await expect(page.locator('.feedback .fb-xp')).toHaveText('+10 修为')
    await expect(input).toBeDisabled()
    await expect(input).toHaveClass(/ok/)
    await expect(page.locator('#wrongDot')).toBeHidden()

    await clickNext(page, '收功')
    await expect(page.locator('.endcard h3')).toHaveText('残页已悟')
    await expect(page.locator('.loot-item')).toHaveCount(4)
    await expect(page.locator('.loot')).toContainText('Counter')
    await expect(page.locator('#topStats')).toContainText('57 / 60')

    const saved = await readSaved(page)
    expect(saved?.cleared).toEqual({ '1-1': true, '1-2': true })
    expect(saved?.xp).toBe(57)
    expect(saved?.wrong).toEqual([])
  })

  test('卷二章节可直达，讲义中的代码块完整呈现', async ({ page }) => {
    await seedProgress(page, { xp: 185, cleared: VOL1_CLEARED, bosses: { '1': true } })

    await page.goto('/chapters/2-1')
    await expect(page).toHaveURL('/chapters/2-1')
    await expect(page.getByRole('heading', { level: 2, name: '抓取之道' })).toBeVisible()
    await expect(page.locator('.lesson-title')).toHaveText('抓取之道')
    await expect(page.locator('.scroll-paper .code')).toBeVisible()
    await expect(page.locator('.scroll-paper .code')).toContainText('scrape_configs:')
    await expect(page.locator('.scroll-paper .code')).toContainText('targets: ["127.0.0.1:9100"]')
    await expect(page.locator('#duel .q-title')).toContainText('Prometheus 抓取目标的哪个路径？')
  })

  test('错题闭环：答错 → 再战未破之招 → 错题簿 → 闭关重修 → 自动划去', async ({ page }) => {
    await page.goto('/chapters/1-1')

    // 第 1 题故意答错
    await pickOption(page, 0)
    await expect(page.locator('.feedback .fb-title')).toHaveText('走火入魔，记入错题簿')
    await expect(page.locator('.feedback .fb-stamp')).toHaveText('误')
    await expect(page.locator('#wrongDot')).toBeVisible()
    await expect(page.locator('#wrongDot')).toHaveText('1')
    await expect(page.locator('.tp-combo')).toHaveCount(0)
    await clickNext(page)

    // 后三题全对：+10、+10、+15（连击 3）
    await pickOption(page, 1)
    await expect(page.locator('.feedback .fb-title')).toHaveText('招式已破')
    await clickNext(page)
    await pickOption(page, 0)
    await pickOption(page, 1)
    await pickOption(page, 2)
    await page.locator('#submitMulti').click()
    await clickNext(page)
    await pickOption(page, 1)
    await expect(page.locator('.fb-combo')).toContainText('连击 ×3')
    await clickNext(page, '收功')

    // 未全对：不发全通赏、不解锁图鉴
    await expect(page.locator('.endcard h3')).toHaveText('尚有招式未破')
    await expect(page.locator('.endcard .end-seal')).toHaveText('未')
    await expect(page.locator('.end-stats')).toContainText('3 / 4')
    await expect(page.locator('.end-stats')).toContainText('+35')
    await expect(page.locator('.endcard .loot')).toHaveCount(0)
    await expect(page.locator('#topStats')).toContainText('35 / 60')

    // 再战未破之招：只带未破的第 1 题
    await page.getByRole('button', { name: '再战未破之招' }).click()
    await expect(page.locator('.endcard')).toHaveCount(0)
    await expect(page.locator('#duel .q-title')).toContainText('Prometheus 是怎么拿到监控数据的？')
    await expect(page.locator('#duel .dots i')).toHaveCount(1)

    // 再次答错，仍未通关
    await pickOption(page, 0)
    await expect(page.locator('.feedback .fb-title')).toHaveText('走火入魔，记入错题簿')
    await clickNext(page, '收功')
    await expect(page.locator('.endcard h3')).toHaveText('尚有招式未破')
    await expect(page.locator('.end-stats')).toContainText('0 / 1')
    await expect(page.locator('.end-stats')).toContainText('+0')
    await expect(page.locator('#wrongDot')).toHaveText('1')

    // 错题簿：展开可见原题与心法点拨
    await page.locator('.topbar-nav a', { hasText: '错题簿' }).click()
    await expect(page).toHaveURL('/wrong')
    await expect(page.getByRole('heading', { name: '走火入魔 · 错题簿' })).toBeVisible()
    await expect(page.locator('.wrong-item')).toHaveCount(1)
    await expect(page.locator('.wrong-item summary')).toContainText('初入山门 · 第一式 · 山门三问')
    await expect(page.locator('.wrong-item summary')).toContainText('Prometheus 是怎么拿到监控数据的？')
    await page.locator('.wrong-item summary').click()
    await expect(page.locator('.wrong-item .insight')).toBeVisible()
    await expect(page.locator('.wrong-item .insight')).toContainText('拉取（pull）是它最核心的脾气')

    // 闭关重修：答对即从错题簿划去，并拿到首次修为
    await page.getByRole('button', { name: '闭关重修（1 式）' }).click()
    await expect(page).toHaveURL('/practice')
    await expect(page.getByRole('heading', { level: 2, name: '闭关重修' })).toBeVisible()
    await expect(page.locator('#duel .duel-mode')).toHaveText('闭关 · 重修')

    await pickOption(page, 1)
    await expect(page.locator('.feedback .fb-title')).toHaveText('招式已破')
    await expect(page.locator('.feedback .fb-xp')).toHaveText('+10 修为')
    await expect(page.locator('#toast')).toContainText('走火入魔已解：')
    await expect(page.locator('#wrongDot')).toBeHidden()
    await clickNext(page, '收功')

    await expect(page.locator('.endcard h3')).toHaveText('经脉通畅')
    await expect(page.locator('.endcard .end-seal')).toHaveText('通')
    await expect(page.locator('.end-stats')).toContainText('1 / 1')
    await expect(page.locator('#topStats')).toContainText('45 / 60')

    await page.getByRole('link', { name: '回到错题簿' }).click()
    await expect(page).toHaveURL('/wrong')
    await expect(page.getByRole('heading', { name: '经脉通畅' })).toBeVisible()

    const saved = await readSaved(page)
    expect(saved?.wrong).toEqual([])
    expect(saved?.xp).toBe(45)
    expect(saved?.cleared).toEqual({})
    expect(saved?.solved['1-1-q1']).toBe(true)

    // 错题簿为空时直接访问闭关页会回到错题簿
    await page.goto('/practice')
    await expect(page).toHaveURL('/wrong')
  })
})

test.describe('论剑台', () => {
  test('四招得胜：破境弹层、论剑赏、解锁卷二并持久化', async ({ page }) => {
    await seedProgress(page, { xp: 100, bestCombo: 5, cleared: VOL1_CLEARED })

    await page.goto('/volumes/1')
    await expect(page.locator('a.boss-row')).toContainText('可挑战')
    await page.locator('a.boss-row').click()

    await expect(page).toHaveURL('/volumes/1/boss')
    await expect(page).toHaveTitle('论剑台 · 心魔 · 四象乱 · Prometheus 江湖录')
    await expect(page.getByRole('heading', { level: 2, name: '心魔 · 四象乱' })).toBeVisible()
    await expect(page.locator('#bossHpText')).toHaveText('4 / 4')
    await expect(page.locator('#bossHpBar .hp-seg.on')).toHaveCount(4)
    await expect(page.locator('#playerLives i.on')).toHaveCount(3)
    await expect(page.locator('#bossTaunt')).toContainText('后生，连四件兵器都分不清')

    // 第 1 招
    await expect(page.locator('#duel .duel-mode')).toHaveText('论剑 · 第 一 招 / 共 六 招')
    await pickOption(page, 0)
    await expect(page.locator('.feedback .fb-title')).toHaveText('招式已破')
    await expect(page.locator('.feedback .fb-xp')).toHaveText('+15 修为')
    await expect(page.locator('#bossHpText')).toHaveText('3 / 4')
    await expect(page.locator('#bossHpBar .hp-seg.on')).toHaveCount(3)
    await expect(page.locator('#playerLives i.on')).toHaveCount(3)
    await expect(page.locator('#bossTaunt')).toContainText('咳，竟被你拆中要害……')
    await expect(page.locator('#topStats')).toContainText('115 / 150')
    await clickNext(page, '再拆一招 →')

    // 第 2 招
    await pickOption(page, 0)
    await expect(page.locator('#bossHpText')).toHaveText('2 / 4')
    await expect(page.locator('#topStats')).toContainText('130 / 150')
    await clickNext(page, '再拆一招 →')

    // 第 3 招：连击 3 额外 +5；修为越过 150 触发破境
    await pickOption(page, 0)
    await expect(page.locator('.feedback .fb-title')).toHaveText('一气呵成！')
    await expect(page.locator('.feedback .fb-xp')).toHaveText('+20 修为')
    await expect(page.locator('#bossHpText')).toHaveText('1 / 4')
    await expect(page.locator('#topStats')).toContainText('150 / 270')

    const overlay = page.locator('#overlay')
    await expect(overlay).toBeVisible({ timeout: 3000 })
    await expect(page.locator('.levelup-name')).toHaveText('登堂入室')
    await expect(page.locator('.levelup-note')).toHaveText('能独自巡山抓数')
    await page.keyboard.press('Escape')
    await expect(overlay).toBeHidden()
    await clickNext(page, '再拆一招 →')

    // 第 4 招（多选）：气血归零，收剑结算
    await expect(page.locator('#duel .q-title')).toContainText('哪些标签写法会埋下「基数爆炸」的雷？')
    await pickOption(page, 0)
    await pickOption(page, 1)
    await pickOption(page, 3)
    await page.locator('#submitMulti').click()
    await expect(page.locator('.feedback .fb-title')).toHaveText('招式已破')
    await expect(page.locator('#bossHpText')).toHaveText('0 / 4')
    await expect(page.locator('#bossTaunt')).toContainText('心魔散了……你且去吧。')
    await clickNext(page, '收剑')

    await expect(page.locator('.endcard h3')).toHaveText('论剑得胜')
    await expect(page.locator('.endcard .end-seal')).toHaveText('胜')
    await expect(page.locator('.end-stats')).toContainText('4 / 6')
    await expect(page.locator('.end-stats')).toContainText('3 / 3')
    await expect(page.locator('.end-stats')).toContainText('+85')
    await expect(page.locator('.loot')).toContainText('论剑赏 · 已计入')
    await expect(page.locator('.loot')).toContainText('+20 修为')
    await expect(page.locator('#topStats')).toContainText('185 / 270')
    await expect(page.locator('#toast')).toContainText('论剑得胜 · 额外修为 +20')

    const saved = await readSaved(page)
    expect(saved?.bosses).toEqual({ '1': true })
    expect(saved?.xp).toBe(185)
    expect(saved?.cleared).toEqual(VOL1_CLEARED)

    // 下一卷已解锁；刷新后仍可访问
    await page.getByRole('link', { name: /下一卷 · 巡山采药/ }).click()
    await expect(page).toHaveURL('/volumes/2')
    await expect(page.getByRole('heading', { level: 2, name: '巡山采药' })).toBeVisible()
    await expect(page.locator('.vol-head')).toContainText('名帖写错一字，山头走偏百里。')
    await expect(page.locator('a.row')).toHaveCount(3)

    await page.reload()
    await expect(page.getByRole('heading', { level: 2, name: '巡山采药' })).toBeVisible()

    // 山门：卷一已通，下一步指向卷二第一章
    await page.locator('a.brand').click()
    await expect(page).toHaveURL('/')
    await expect(page.locator('.vol').first()).toContainText('已通')
    await expect(page.locator('.hero-actions a.btn-primary')).toHaveText(/继续修行 · 抓取之道/)
    await expect(page.locator('.hero-actions a.btn-primary')).toHaveAttribute('href', '/chapters/2-1')
  })

  test('气血耗尽惜败：错题入簿、再上论剑台重整，并可直达错题簿', async ({ page }) => {
    await seedProgress(page, { xp: 100, cleared: VOL1_CLEARED })

    await page.goto('/volumes/1/boss')
    await expect(page.locator('#bossTaunt')).toContainText('后生，连四件兵器都分不清')

    // 连续三招答错，我方气血归零
    await pickOption(page, 1)
    await expect(page.locator('.feedback .fb-title')).toHaveText('走火入魔，记入错题簿')
    await expect(page.locator('#playerLives i.on')).toHaveCount(2)
    await expect(page.locator('#bossHpText')).toHaveText('4 / 4')
    await expect(page.locator('#bossTaunt')).toContainText('哈哈，露怯了！')
    await clickNext(page, '再拆一招 →')

    await pickOption(page, 1)
    await expect(page.locator('#playerLives i.on')).toHaveCount(1)
    await expect(page.locator('#bossTaunt')).toContainText('回去把残页再抄十遍！')
    await clickNext(page, '再拆一招 →')

    await pickOption(page, 1)
    await expect(page.locator('#playerLives i.on')).toHaveCount(0)
    await expect(page.locator('.fb-hint')).toHaveText('气血耗尽……')
    await expect(page.locator('#wrongDot')).toHaveText('3')
    await clickNext(page, '退下')

    await expect(page.locator('.endcard h3')).toHaveText('惜败退下')
    await expect(page.locator('.endcard .end-seal')).toHaveText('退')
    await expect(page.locator('.end-stats')).toContainText('0 / 6')
    await expect(page.locator('.end-stats')).toContainText('0 / 3')
    await expect(page.locator('.end-stats')).toContainText('+0')
    await expect(page.locator('.endcard .loot')).toHaveCount(0)
    await expect(page.locator('#topStats')).toContainText('100 / 150')

    const saved = await readSaved(page)
    expect(saved?.bosses).toEqual({})
    expect(saved?.xp).toBe(100)
    expect(saved?.wrong).toEqual(['b1-q1', 'b1-q2', 'b1-q3'])

    // 再上论剑台：满血重开，回到第一招
    await page.getByRole('button', { name: '再上论剑台' }).click()
    await expect(page.locator('.endcard')).toHaveCount(0)
    await expect(page.locator('#bossHpText')).toHaveText('4 / 4')
    await expect(page.locator('#playerLives i.on')).toHaveCount(3)
    await expect(page.locator('#bossTaunt')).toContainText('后生，连四件兵器都分不清')
    await expect(page.locator('#duel .duel-mode')).toHaveText('论剑 · 第 一 招 / 共 六 招')
    await expect(page.locator('#toast')).toContainText('调息完毕 · 再度叫阵')

    // 论剑错题也进入错题簿
    await page.locator('.topbar-nav a', { hasText: '错题簿' }).click()
    await expect(page).toHaveURL('/wrong')
    await expect(page.locator('.wrong-item')).toHaveCount(3)
    await expect(page.locator('.wrong-tag')).toHaveText([
      '论剑台 · 守关人',
      '论剑台 · 守关人',
      '论剑台 · 守关人',
    ])

    // 再次直接进入论剑台仍是全新一局
    await page.goto('/volumes/1/boss')
    await expect(page.locator('#bossHpText')).toHaveText('4 / 4')
    await expect(page.locator('#bossTaunt')).toContainText('后生，连四件兵器都分不清')
  })
})

test('音效开关持久化与重入江湖（含取消确认）', async ({ page }) => {
  await seedProgress(page, {
    xp: 100,
    bestCombo: 4,
    cleared: VOL1_CLEARED,
    bosses: { '1': true },
    sound: true,
  })

  await page.goto('/')
  const soundButton = page.locator('#soundBtn')
  await expect(soundButton).toHaveAttribute('aria-pressed', 'true')
  await soundButton.click()
  await expect(soundButton).toHaveAttribute('aria-pressed', 'false')
  await expect(soundButton).toHaveClass(/off/)
  await expect(page.locator('#topStats')).toContainText('100 / 150')

  await page.reload()
  await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'false')
  expect((await readSaved(page))?.sound).toBe(false)

  await page.locator('#soundBtn').click()
  await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true')

  // 第一次取消：进度不变
  page.once('dialog', (dialog) => dialog.dismiss())
  await page.getByRole('button', { name: /重入江湖（清空进度）/ }).click()
  await expect(page.locator('#topStats')).toContainText('100 / 150')
  await expect(page.locator('.vol.locked')).toHaveCount(2)

  // 第二次确认：全部清零并回到山门
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: /重入江湖（清空进度）/ }).click()
  await expect(page).toHaveURL('/')
  await expect(page.locator('#topStats')).toContainText('0 / 60')
  await expect(page.locator('#toast')).toHaveText('已重入江湖 · 从头再来')
  await expect(page.locator('.vol.locked')).toHaveCount(3)
  await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', 'true')

  expect(await readSaved(page)).toEqual(FRESH)
})
