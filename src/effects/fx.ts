/**
 * 特效层：Canvas 气劲涟漪 / 金光迸散 / 朱砂溅墨 + 飘字 / 横幅 / 震屏 / 闪屏。
 * 全部自绘，不依赖任何库或图片；尊重 prefers-reduced-motion。
 */

interface Particle {
  kind: 'ring' | 'dot'
  x: number
  y: number
  r: number
  vx: number
  vy: number
  drag: number
  a: number
  max: number
  color: string
  life: number
  grow?: number
  w?: number
  g?: number
}

let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let W = 0
let H = 0
let dpr = 1
let particles: Particle[] = []
let hadParticles = false
let rafId = 0
let resizeListener: (() => void) | null = null
let shakeTimer: number | null = null

function reducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function resize(): void {
  if (!canvas || !ctx) return
  dpr = Math.min(2, window.devicePixelRatio || 1)
  W = window.innerWidth
  H = window.innerHeight
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function addParticle(particle: Omit<Particle, 'life'>): void {
  if (!ctx) return
  if (particles.length < 280) particles.push({ ...particle, life: 0 })
}

function loop(): void {
  if (!ctx) return
  if (particles.length === 0) {
    if (hadParticles) {
      ctx.clearRect(0, 0, W, H)
      hadParticles = false
    }
    rafId = requestAnimationFrame(loop)
    return
  }

  hadParticles = true
  ctx.clearRect(0, 0, W, H)
  for (let index = particles.length - 1; index >= 0; index -= 1) {
    const p = particles[index]
    if (!p) continue
    p.life += 1
    const progress = p.life / p.max
    if (progress >= 1) {
      particles.splice(index, 1)
      continue
    }
    p.x += p.vx
    p.y += p.vy
    p.vx *= p.drag
    p.vy = p.vy * p.drag + (p.g ?? 0)

    ctx.globalAlpha = p.a * (1 - progress)
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color
      ctx.lineWidth = Math.max(0.4, (p.w ?? 1) * (1 - progress) + 0.4)
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r + (p.grow ?? 0) * progress, 0, Math.PI * 2)
      ctx.stroke()
    } else {
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(0.2, p.r * (1 - progress * 0.55)), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  rafId = requestAnimationFrame(loop)
}

function disposeFx(): void {
  cancelAnimationFrame(rafId)
  rafId = 0
  if (resizeListener) {
    window.removeEventListener('resize', resizeListener)
    resizeListener = null
  }
  if (ctx) ctx.clearRect(0, 0, W, H)
  ctx = null
  canvas = null
  particles = []
  hadParticles = false
  if (shakeTimer !== null) {
    window.clearTimeout(shakeTimer)
    shakeTimer = null
  }
  document.body?.classList.remove('shake')
}

/** 绑定特效画布；返回清理函数（供 React effect 卸载时调用）。 */
export function initFx(element: HTMLCanvasElement): () => void {
  const context = element.getContext('2d')
  if (!context) return () => undefined

  disposeFx()
  canvas = element
  ctx = context
  resize()
  resizeListener = () => resize()
  window.addEventListener('resize', resizeListener)
  rafId = requestAnimationFrame(loop)

  return disposeFx
}

/** 普通点击：一圈淡金气劲 + 几粒飞屑。 */
export function ripple(x: number, y: number): void {
  if (!ctx || reducedMotion()) return
  addParticle({
    kind: 'ring',
    x,
    y,
    r: 2,
    grow: 20,
    w: 2,
    vx: 0,
    vy: 0,
    drag: 1,
    a: 0.42,
    max: 24,
    color: '#e8c27a',
  })
  for (let index = 0; index < 4; index += 1) {
    const angle = Math.random() * Math.PI * 2
    const speed = 0.5 + Math.random() * 1.5
    addParticle({
      kind: 'dot',
      x,
      y,
      r: 1.1 + Math.random() * 1.5,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.4,
      g: 0.02,
      drag: 0.94,
      a: 0.5,
      max: 24,
      color: '#e8c27a',
    })
  }
}

/** 答对：金青两圈 + 飞溅光屑；strong 用于连击/破境。 */
export function burst(x: number, y: number, strong: boolean): void {
  if (!ctx || reducedMotion()) return
  addParticle({
    kind: 'ring',
    x,
    y,
    r: 8,
    grow: 44,
    w: 3,
    vx: 0,
    vy: 0,
    drag: 1,
    a: 0.8,
    max: 34,
    color: '#7fe0c4',
  })
  addParticle({
    kind: 'ring',
    x,
    y,
    r: 4,
    grow: 28,
    w: 2,
    vx: 0,
    vy: 0,
    drag: 1,
    a: 0.7,
    max: 30,
    color: '#e8c27a',
  })
  const count = strong ? 26 : 15
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2
    const speed = 1.4 + Math.random() * 4.4
    addParticle({
      kind: 'dot',
      x,
      y,
      r: 1.4 + Math.random() * 2.3,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      g: 0.12,
      drag: 0.94,
      a: 0.95,
      max: 38 + Math.random() * 24,
      color: index % 3 === 0 ? '#7fe0c4' : '#f3cf8b',
    })
  }
}

/** 答错：朱砂溅墨。 */
export function splat(x: number, y: number): void {
  if (!ctx || reducedMotion()) return
  for (let index = 0; index < 14; index += 1) {
    const angle = Math.random() * Math.PI * 2
    const speed = 1 + Math.random() * 4
    addParticle({
      kind: 'dot',
      x,
      y,
      r: 3 + Math.random() * 5,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.6,
      g: 0.16,
      drag: 0.92,
      a: 0.78,
      max: 24 + Math.random() * 16,
      color: '#c8422e',
    })
  }
  addParticle({
    kind: 'ring',
    x,
    y,
    r: 6,
    grow: 34,
    w: 2.5,
    vx: 0,
    vy: 0,
    drag: 1,
    a: 0.65,
    max: 24,
    color: '#e0523c',
  })
}

export function floatText(text: string, x: number, y: number, bad = false): void {
  if (typeof document === 'undefined') return
  const element = document.createElement('div')
  element.className = `float-text${bad ? ' bad' : ''}`
  element.setAttribute('aria-hidden', 'true')
  element.textContent = text
  element.style.left = `${Math.round(x)}px`
  element.style.top = `${Math.round(y)}px`
  document.body.appendChild(element)
  window.setTimeout(() => element.remove(), 1050)
}

export function banner(text: string, sub = ''): void {
  if (typeof document === 'undefined' || reducedMotion()) return
  const element = document.createElement('div')
  element.className = 'banner'
  element.setAttribute('aria-hidden', 'true')
  const strong = document.createElement('strong')
  strong.textContent = text
  const span = document.createElement('span')
  span.textContent = sub
  element.appendChild(strong)
  element.appendChild(span)
  document.body.appendChild(element)
  window.setTimeout(() => element.remove(), 1600)
}

export function shake(): void {
  if (typeof document === 'undefined' || reducedMotion()) return
  const body = document.body
  body.classList.remove('shake')
  void body.offsetWidth
  body.classList.add('shake')
  if (shakeTimer !== null) window.clearTimeout(shakeTimer)
  shakeTimer = window.setTimeout(() => {
    body.classList.remove('shake')
    shakeTimer = null
  }, 470)
}

export function flash(kind: 'gold' | 'red'): void {
  if (typeof document === 'undefined' || reducedMotion()) return
  const element = document.createElement('div')
  element.className = 'flash'
  element.setAttribute('aria-hidden', 'true')
  element.style.background =
    kind === 'red'
      ? 'radial-gradient(circle at 50% 62%, rgba(200,66,46,.36), rgba(200,66,46,0) 66%)'
      : 'radial-gradient(circle at 50% 55%, rgba(226,178,100,.24), rgba(226,178,100,0) 66%)'
  document.body.appendChild(element)
  window.setTimeout(() => element.remove(), 540)
}
