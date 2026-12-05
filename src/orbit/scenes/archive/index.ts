import { drawChunks } from '../../draw/canvas'
import { add, cross, mul, norm, rgba, rnd, type RGBA, type Vec2, type Vec3 } from '../../math'
import { onThemeChange, readPalette, type BandColors } from '../../palette'
import { ELEV_HOME, makeView } from '../../projection'
import { ribbonChunks, type Chunk } from '../../ribbon'

// 아카이브 배경: 홈 스크롤 끝의 '지나온 궤도'가 다 모인 모습. 중심 하나에 해마다 궤도 하나.
// 궤도 모양·색·빛은 홈(scenes/home/archive.ts, sheet.ts)과 같은 식을 쓴다.
// 색은 모두 theme.css에서 읽는다. 크림·블랙이 바뀌면 다시 읽는다.

export interface ArchiveYear {
  /** 졸업생 수: 행성 크기 */
  graduates: number
}

export interface ArchiveScene {
  destroy(): void
}

/** 홈 아카이브와 같은 흐름 속도(home/state.ts V 34의 절반) */
const V = 17
/** 해마다 다른 쪽으로 기운다(홈과 같은 값) */
const LEAN: Vec3[] = [[0.55, 1, 0.1], [-0.5, 1, 0.35], [0.1, 1, -0.6], [0.4, 1, 0.55], [-0.35, 1, -0.45]]
/** 글 뒤에 깔리므로 홈에서 강조하지 않은 해의 투명도(0.62)로 그린다 */
const QUIET = 0.62
/** 눈금자와 CSS 재단 표시(utilities.css --crop-gap 24px)가 같은 줄에 오게 */
const EDGE = 24
const view = makeView(ELEV_HOME)

function createOrbits(years: ArchiveYear[]) {
  return years.map((y, n) => {
    const N = norm(LEAN[n % LEAN.length])
    const U = norm(cross(N, [0, 0, 1]))
    const R = 130 + n * 52 + rnd(n + 3) * 20
    const omega = (Math.PI * 2) / (2.6 * Math.pow(R / 120, 0.9))
    const line = n % 2 === 1 // 한 해 걸러 가는 선 하나
    return {
      y, n, line, R, N, U, V: cross(N, U), omega,
      phase: rnd(n + 29) * 6.28,
      trail: ((2 * Math.PI) / omega) * (0.9 + n * 0.12),
      w: line ? 0.6 : 8 + rnd(n + 5) * 3,
      K: 160,
    }
  })
}

const mix = (c: RGBA, to: RGBA, k: number): RGBA => [c[0] + (to[0] - c[0]) * k, c[1] + (to[1] - c[1]) * k, c[2] + (to[2] - c[2]) * k, c[3]]
const mixBand = (b: BandColors, to: RGBA, k: number): BandColors => ({ f: mix(b.f, to, k), b: mix(b.b, to, k), s: mix(b.s, to, k) })

export function createArchiveScene(canvas: HTMLCanvasElement, years: ArchiveYear[]): ArchiveScene {
  const ctx = canvas.getContext('2d')!
  const orbits = createOrbits(years)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const T0 = performance.now()
  let TH = readPalette(canvas)
  let W = 0, H = 0, S = 1, CX = 0, CY = 0

  const scr = (q: Vec3): Vec2 => [CX + q[0] * S, CY - q[1] * S]
  const inkA = (a: number) => rgba(TH.ink, a)

  function resize() {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    W = r.width
    H = r.height
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    // 크기 비율은 홈과 같다(home/index.ts). 높이는 화면 한 장 기준이라 페이지가 길어져도 궤도는 커지지 않는다
    const mob = W < 700
    const vh = Math.min(H, window.innerHeight)
    S = mob ? (W / 430) * 0.62 : Math.min(W / 1440, vh / 900) * 0.95
    CX = W * 0.5
    CY = vh * (mob ? 0.42 : 0.37)
  }

  /** 홈 배경의 번짐과 같은 모양: 가운데 진하고 바깥으로 사라진다 */
  function glow(x: number, y: number, r: number, c: RGBA, a = c[3]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, rgba(c, a))
    g.addColorStop(0.45, rgba(c, a * 0.55))
    g.addColorStop(1, rgba(c, 0))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }

  function drawBackground() {
    ctx.fillStyle = rgba(TH.paper, 1)
    ctx.fillRect(0, 0, W, H)
    const A = TH.atmo
    glow(CX - 330 * S, CY + 420 * S, 400 * S, A.deep) // 짙은 보라는 아래 왼쪽(홈 배경의 deep 자리)
    glow(CX, CY, 210 * S, A.core) // 가운데 번짐은 홈 배경의 core 자리 값. 글 뒤라서 홈 아카이브의 넓은 번짐(380, 0.55)은 쓰지 않는다
  }

  /** + 격자와 가장자리 눈금자 */
  function drawSheet() {
    const gx = 80 * S, gy = 70 * S
    ctx.strokeStyle = inkA(0.22)
    ctx.lineWidth = 0.8
    ctx.beginPath()
    for (let x = 120 * S; x < W - 60; x += gx) {
      for (let y = 40; y < H; y += gy) {
        ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y)
        ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4)
      }
    }
    ctx.stroke()
    ctx.strokeStyle = inkA(1)
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 120 * S, k = 0; x < W - 60; x += gx, k++) {
      const L = k % 4 === 0 ? 14 : 8
      ctx.moveTo(x, EDGE); ctx.lineTo(x, EDGE + L)
      ctx.moveTo(x, H - EDGE); ctx.lineTo(x, H - EDGE - L)
    }
    for (let y = 40; y < H - EDGE; y += gy) {
      if (y < 60) continue
      ctx.moveTo(EDGE, y); ctx.lineTo(EDGE + 8, y)
      ctx.moveTo(W - EDGE, y); ctx.lineTo(W - EDGE - 8, y)
    }
    ctx.stroke()
  }

  /** 축: 모든 해를 지나는 시간선. 눈금이 아래로 흘러간다 */
  function drawAxis(t: number) {
    ctx.strokeStyle = inkA(0.45) // 글 뒤라서 홈 보조선의 진하기로
    ctx.lineWidth = 1.2
    ctx.beginPath(); ctx.moveTo(CX, 0); ctx.lineTo(CX, H); ctx.stroke()
    ctx.lineWidth = 1
    ctx.beginPath()
    const tg = 40 * S, off = (V * t * S) % tg
    for (let y = off; y < H; y += tg) { ctx.moveTo(CX - 6, y); ctx.lineTo(CX + 6, y) }
    ctx.stroke()
  }

  function drawOrbits(t: number) {
    const { band, paper } = TH
    const chunks: Chunk[] = []
    const heads: Vec2[] = []
    for (const o of orbits) {
      const Nv = view(o.N)
      const pts: Vec3[] = []
      const dtau = o.trail / o.K
      for (let k = 0; k <= o.K; k++) {
        const a = o.omega * (t - k * dtau) + o.phase
        const R = o.R * (1 + 0.15 * (k / o.K))
        pts.push(view(add([0, -V * k * dtau, 0], add(mul(o.U, R * Math.cos(a)), mul(o.V, R * Math.sin(a))))))
      }
      heads.push(scr(pts[0]))
      // 그 해의 띠 색: 오래된 해일수록 paper 쪽으로 섞는다(홈과 같은 식)
      const base = o.line ? band.line : [band.warm, band.deep, mixBand(band.warm, paper, 0.3)][(o.n >> 1) % 3]
      ribbonChunks({
        pts, Nv, w: o.w, toScreen: scr, colors: mixBand(base, paper, o.n * 0.08), line: o.line,
        split: 12, alpha: (age) => (1 - Math.pow(age, 1.5)) * QUIET,
      }, chunks)
    }
    drawChunks(ctx, chunks)
    return heads
  }

  /** 행성: 그 해가 가득했던 만큼 크게 */
  function drawPlanets(heads: Vec2[]) {
    ctx.fillStyle = rgba(TH.planet, 1)
    ctx.strokeStyle = inkA(1)
    ctx.lineWidth = 0.8
    heads.forEach((h, i) => {
      ctx.beginPath(); ctx.arc(h[0], h[1], (3 + orbits[i].y.graduates / 28) * S, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    })
  }

  /** 중심의 빛: 홈 아카이브의 빛(실선 원 64, 빛줄기 없음) */
  function drawCenterLight() {
    const L = TH.light
    ctx.strokeStyle = rgba(L.ring, 0.8)
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.arc(CX, CY, 64 * S, 0, Math.PI * 2); ctx.stroke()
    ctx.globalCompositeOperation = 'lighter'
    const R = 70 * S
    let g = ctx.createRadialGradient(CX, CY, 0, CX, CY, R)
    g.addColorStop(0, rgba(L.glow, 0.45))
    g.addColorStop(1, rgba(L.glow, 0))
    ctx.fillStyle = g
    ctx.fillRect(CX - R, CY - R, R * 2, R * 2)
    const r = 16 * S
    g = ctx.createRadialGradient(CX, CY, 0, CX, CY, r)
    g.addColorStop(0, rgba(L.point, L.point[3]))
    g.addColorStop(0.3, rgba(L.halo, L.halo[3]))
    g.addColorStop(1, rgba(L.fade, L.fade[3]))
    ctx.fillStyle = g
    ctx.fillRect(CX - r, CY - r, r * 2, r * 2)
    ctx.globalCompositeOperation = 'source-over'
  }

  function render(now: number) {
    const t = reduce ? 30 : 30 + (now - T0) / 1000
    drawBackground()
    drawSheet()
    const heads = drawOrbits(t)
    drawAxis(t)
    drawPlanets(heads)
    drawCenterLight()
  }

  let raf = 0
  function loop(now: number) {
    render(now)
    raf = requestAnimationFrame(loop)
  }

  // 캔버스 크기를 다시 넣으면 그림이 지워지므로 바로 다시 그린다(홈과 같은 이유)
  const ro = new ResizeObserver(() => {
    resize()
    render(performance.now())
  })
  ro.observe(canvas)
  const offTheme = onThemeChange(() => {
    TH = readPalette(canvas)
    if (reduce) render(performance.now())
  })

  resize()
  if (reduce) render(performance.now())
  else raf = requestAnimationFrame(loop)

  return {
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      offTheme()
    },
  }
}
