import { useEffect, useRef, type ReactNode, type RefObject } from 'react'

/**
 * 背景画卷：夜空、月、远山、中峰与塔、近岭、前景松枝、飞鸟、山岚。
 * 全部为内联 SVG + 一层 Canvas 浮尘，没有任何图片资源；鼠标视差只改 CSS 变量。
 */

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function pagesRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

interface Star {
  cx: string
  cy: string
  r: string
  opacity: string
  delay: string
  duration: string
}

function generateStars(): Star[] {
  const random = pagesRng(20261217)
  const stars: Star[] = []
  for (let index = 0; index < 74; index += 1) {
    stars.push({
      cx: (random() * 1440).toFixed(0),
      cy: (random() * 430).toFixed(0),
      r: (0.5 + random() * 1.3).toFixed(2),
      opacity: (0.18 + random() * 0.6).toFixed(2),
      delay: (random() * 4).toFixed(2),
      duration: (2.6 + random() * 3.4).toFixed(2),
    })
  }
  return stars
}

const STARS = generateStars()

function Pagoda({ cx, baseY }: { cx: number; baseY: number }) {
  const tiers: ReactNode[] = []
  let y = baseY - 5

  for (let index = 0; index < 5; index += 1) {
    const width = 36 - index * 5
    const height = 11 - index * 0.9
    y -= height
    const top = y
    const roofWidth = width / 2 + 12 - index
    tiers.push(
      <g key={index}>
        <rect
          x={cx - width / 2}
          y={top.toFixed(1)}
          width={width}
          height={(height + 2).toFixed(1)}
        />
        <path
          d={`M ${(cx - roofWidth).toFixed(1)} ${(top + 1.5).toFixed(1)} L ${(cx - width / 2 - 2).toFixed(1)} ${(top - 7.5).toFixed(1)} L ${(cx + width / 2 + 2).toFixed(1)} ${(top - 7.5).toFixed(1)} L ${(cx + roofWidth).toFixed(1)} ${(top + 1.5).toFixed(1)} Z`}
        />
        <path
          d={`M ${(cx - roofWidth).toFixed(1)} ${(top + 1.5).toFixed(1)} q -5 -0.6 -8 -4.2 q 4.2 1.6 8 1.8 Z`}
        />
        <path
          d={`M ${(cx + roofWidth).toFixed(1)} ${(top + 1.5).toFixed(1)} q 5 -0.6 8 -4.2 q -4.2 1.6 -8 1.8 Z`}
        />
      </g>,
    )
    y -= 8.5
  }

  return (
    <g className="pagoda">
      <rect x={cx - 36} y={baseY - 5} width={72} height={7} rx={1} />
      {tiers}
      <rect x={cx - 1.4} y={(y - 12).toFixed(1)} width={2.8} height={16} />
      <path
        d={`M ${cx - 3.2} ${(y - 19).toFixed(1)} L ${cx + 3.2} ${(y - 19).toFixed(1)} L ${cx} ${(y - 32).toFixed(1)} Z`}
      />
    </g>
  )
}

function Pine() {
  const clusters: Array<[number, number, number]> = [
    [232, 88, -38],
    [122, 128, -52],
    [202, 108, -30],
    [268, 132, 6],
  ]
  const needles: ReactNode[] = []

  clusters.forEach(([x, y, startAngle], clusterIndex) => {
    for (let index = 0; index < 9; index += 1) {
      const angle = ((startAngle + index * 12 + (index % 2) * 3) * Math.PI) / 180
      const length = 18 + (index % 3) * 6
      needles.push(
        <path
          key={`${clusterIndex}-${index}`}
          d={`M ${x} ${y} l ${(Math.cos(angle) * length).toFixed(1)} ${(Math.sin(angle) * length).toFixed(1)}`}
          strokeWidth="1.5"
        />,
      )
    }
  })

  return (
    <g className="pine" fill="none" stroke="#05060a" strokeLinecap="round">
      <path d="M -12 26 C 64 54, 142 46, 232 88" strokeWidth="7" />
      <path d="M 66 54 C 92 80, 106 98, 122 128" strokeWidth="3.4" />
      <path d="M 146 58 C 168 78, 184 92, 202 108" strokeWidth="3" />
      <path d="M 232 88 C 250 98, 262 114, 268 132" strokeWidth="2.6" />
      {needles}
    </g>
  )
}

function Birds() {
  const birds: Array<[number, number, number]> = [
    [1452, 262, 1.1],
    [1492, 286, 0.8],
    [1508, 244, 0.65],
  ]
  return (
    <g className="birds">
      {birds.map(([x, y, scale], index) => (
        <path
          key={index}
          transform={`translate(${x} ${y}) scale(${scale})`}
          d="M 0 0 q 5 -5 10 0 q 5 -5 10 0"
          fill="none"
          stroke="#0a0c14"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ))}
    </g>
  )
}

function SceneSvg() {
  return (
    <svg
      className="scene-svg"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070912" />
          <stop offset="0.5" stopColor="#101425" />
          <stop offset="1" stopColor="#1b1922" />
        </linearGradient>
        <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f4e3b8" stopOpacity="0.22" />
          <stop offset="0.45" stopColor="#f4e3b8" stopOpacity="0.07" />
          <stop offset="1" stopColor="#f4e3b8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="moon" cx="0.38" cy="0.34" r="0.78">
          <stop offset="0" stopColor="#fdf5df" />
          <stop offset="0.62" stopColor="#f0dcae" />
          <stop offset="1" stopColor="#d6ba84" />
        </radialGradient>
        <linearGradient id="gFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#28314c" />
          <stop offset="1" stopColor="#121729" />
        </linearGradient>
        <linearGradient id="gMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#181d30" />
          <stop offset="1" stopColor="#0a0c17" />
        </linearGradient>
        <linearGradient id="gNear" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#090b13" />
          <stop offset="1" stopColor="#040509" />
        </linearGradient>
        <linearGradient id="mistG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#cfd8ee" stopOpacity="0" />
          <stop offset="0.5" stopColor="#cfd8ee" stopOpacity="0.11" />
          <stop offset="1" stopColor="#cfd8ee" stopOpacity="0" />
        </linearGradient>
        <filter id="soft" x="-20%" y="-80%" width="140%" height="260%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
      </defs>

      <g className="layer l-sky">
        {STARS.map((star, index) => (
          <circle
            key={index}
            className="twinkle"
            cx={star.cx}
            cy={star.cy}
            r={star.r}
            fill="#f5ecd8"
            opacity={star.opacity}
            style={{ animationDelay: `${star.delay}s`, animationDuration: `${star.duration}s` }}
          />
        ))}
        <circle cx="1092" cy="208" r="186" fill="url(#halo)" />
        <circle cx="1092" cy="208" r="62" fill="url(#moon)" />
        <circle cx="1074" cy="192" r="9" fill="#d9c18d" opacity="0.28" />
        <circle cx="1110" cy="228" r="13" fill="#d9c18d" opacity="0.2" />
        <circle cx="1084" cy="232" r="5" fill="#d9c18d" opacity="0.24" />
      </g>

      <g className="layer l-far">
        <path
          fill="url(#gFar)"
          opacity="0.8"
          d="M0 606 L88 556 L176 590 L262 520 L344 574 L430 540 L520 598 L612 558 L700 520 L792 584 L884 542 L980 598 L1080 528 L1170 580 L1262 544 L1342 590 L1440 560 V900 H0 Z"
        />
      </g>

      <g className="layer l-mist">
        <rect
          className="mist-a"
          x="-200"
          y="540"
          width="1100"
          height="92"
          fill="url(#mistG)"
          filter="url(#soft)"
        />
        <rect
          className="mist-b"
          x="480"
          y="580"
          width="1300"
          height="110"
          fill="url(#mistG)"
          filter="url(#soft)"
          opacity="0.8"
        />
      </g>

      <g className="layer l-mid">
        <path
          fill="url(#gMid)"
          d="M0 702 L118 656 L228 690 L322 618 L424 676 L540 640 L652 702 L762 666 L880 712 L986 656 L1084 698 L1186 640 L1298 692 L1440 660 V900 H0 Z"
        />
        <Pagoda cx={990} baseY={664} />
      </g>

      <g className="layer l-mist">
        <rect
          className="mist-b"
          x="-300"
          y="690"
          width="1200"
          height="100"
          fill="url(#mistG)"
          filter="url(#soft)"
        />
        <rect
          className="mist-a"
          x="560"
          y="720"
          width="1300"
          height="96"
          fill="url(#mistG)"
          filter="url(#soft)"
          opacity="0.7"
        />
      </g>

      <g className="layer l-near">
        <path
          fill="url(#gNear)"
          d="M0 792 L140 762 L262 792 L382 742 L502 786 L642 756 L762 800 L902 750 L1042 794 L1182 746 L1302 790 L1440 760 V900 H0 Z"
        />
      </g>

      <g className="layer l-fore">
        <path fill="#06070b" d="M0 862 Q 240 834 480 856 T 960 852 T 1440 846 V900 H0 Z" />
        <Pine />
      </g>

      <Birds />
    </svg>
  )
}

interface DustParticle {
  x: number
  y: number
  r: number
  vy: number
  ph: number
  sp: number
  a: number
  hue: string
}

function useDustCanvas(canvasRef: RefObject<HTMLCanvasElement | null>): void {
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    const reduce = prefersReducedMotion()
    let width = 0
    let height = 0
    let dpr = 1
    let elapsed = 0
    let particles: DustParticle[] = []
    let rafId = 0
    let running = true

    const resize = (): void => {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const seed = (): void => {
      particles = []
      for (let index = 0; index < 34; index += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.7 + Math.random() * 1.9,
          vy: -(0.08 + Math.random() * 0.3),
          ph: Math.random() * Math.PI * 2,
          sp: 0.4 + Math.random() * 0.9,
          a: 0.12 + Math.random() * 0.38,
          hue: Math.random() < 0.3 ? '236,198,138' : '240,224,198',
        })
      }
    }

    const draw = (): void => {
      ctx.clearRect(0, 0, width, height)
      for (const particle of particles) {
        if (!reduce) {
          particle.y += particle.vy
          particle.x += Math.sin(elapsed * particle.sp + particle.ph) * 0.18
          if (particle.y < -8) {
            particle.y = height + 8
            particle.x = Math.random() * width
          }
        }
        const twinkle = reduce ? 1 : 0.65 + 0.35 * Math.sin(elapsed * 1.6 + particle.ph)
        ctx.globalAlpha = particle.a * twinkle
        ctx.fillStyle = `rgb(${particle.hue})`
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const loop = (): void => {
      if (!running) return
      elapsed += 0.016
      draw()
      rafId = requestAnimationFrame(loop)
    }

    const handleResize = (): void => {
      resize()
      seed()
      if (reduce) draw()
    }

    resize()
    seed()
    window.addEventListener('resize', handleResize)
    if (reduce) draw()
    else loop()

    return () => {
      running = false
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', handleResize)
    }
  }, [canvasRef])
}

function useParallax(hostRef: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const host = hostRef.current
    if (!host || prefersReducedMotion()) return undefined

    let ticking = false
    let rafId = 0
    const onPointerMove = (event: PointerEvent): void => {
      if (ticking) return
      ticking = true
      rafId = requestAnimationFrame(() => {
        const x = (event.clientX / window.innerWidth - 0.5) * 2
        const y = (event.clientY / window.innerHeight - 0.5) * 2
        host.style.setProperty('--px', x.toFixed(3))
        host.style.setProperty('--py', y.toFixed(3))
        ticking = false
      })
    }

    window.addEventListener('pointermove', onPointerMove)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [hostRef])
}

export function SceneBackdrop() {
  const hostRef = useRef<HTMLDivElement>(null)
  const dustRef = useRef<HTMLCanvasElement>(null)
  useParallax(hostRef)
  useDustCanvas(dustRef)

  return (
    <div className="scene" id="scene" aria-hidden="true" ref={hostRef}>
      <SceneSvg />
      <canvas id="dust" ref={dustRef} />
    </div>
  )
}
