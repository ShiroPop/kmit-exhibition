import type { BandStyle, Grade } from '../../../content/types'
import { arrowHead, drawChunks } from '../../draw/canvas'
import { add, cross, mul, norm, rgba, rnd, type RGBA, type Vec2, type Vec3 } from '../../math'
import { onThemeChange, readPalette } from '../../palette'
import { ELEV_HOME, makeView } from '../../projection'
import { ribbonChunks, type Chunk } from '../../ribbon'

// 작품 히어로: 홈의 궤도를 옆으로 눕힌 것. 중심이 왼쪽에서 오른쪽으로 나아가고, 열두 궤도가 왼쪽으로 흘러간다.
// 색은 모두 theme.css에서 읽는다. 크림·블랙이 바뀌면 다시 읽는다.

export interface WorksSubject {
  /** 학생 수: 띠의 굵기 */
  n: number
  band: BandStyle
  grade: Grade
}

export interface WorksScene {
  /** 고른 학년의 궤도만 진하게 */
  setGrade(g: Grade): void
  destroy(): void
}

/** 중심이 나아가는 속도(시안 값) */
const V = 72
/** 고르지 않은 학년 궤도의 투명도(시안 값) */
const QUIET = 0.05
/** 궤도 끝 행성 점의 투명도 */
const PLANET_ALPHA = {
  picked: 0.1, // 고른 학년 점의 안쪽
  other: 0.1, // 고르지 않은 학년 점의 안쪽
  edge: 0.1, // 점 테두리(두 학년 같음)
}
const view = makeView(ELEV_HOME)
const N0 = norm([0.3, 1, 0.1])

function createOrbits(subjects: WorksSubject[]) {
  const last = Math.max(1, subjects.length - 1)
  return subjects.map((s, i) => {
    const R = 46 + 270 * Math.pow(i / last, 1.15) + (rnd(i + 3) - 0.5) * 24
    const N = norm(add(N0, [(rnd(i + 7) - 0.5) * 0.5, 0, (rnd(i + 11) - 0.5) * 0.4]))
    const U = norm(cross(N, [0, 0, 1]))
    const period = 2.1 * Math.pow(R / 46, 0.95)
    return {
      s, R, N, U, V: cross(N, U),
      w: s.band === 'line' ? 0.45 : 4.5 + (s.n - 10) * 0.6,
      omega: (Math.PI * 2) / period,
      phase: rnd(i + 29) * Math.PI * 2,
      trail: Math.min(34, Math.max(7, period * (1.4 + rnd(i + 31) * 0.8))),
      K: 200,
    }
  })
}

export function createWorksScene(canvas: HTMLCanvasElement, subjects: WorksSubject[], initialGrade: Grade): WorksScene {
  const ctx = canvas.getContext('2d')!
  const orbits = createOrbits(subjects)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const T0 = performance.now()
  let TH = readPalette(canvas)
  let grade = initialGrade
  let W = 0, H = 0, S = 1, CX = 0, CY = 0

  // 홈의 세로 축이 여기서는 가로: 홈의 '위'가 여기의 '오른쪽'
  const scr = (q: Vec3): Vec2 => [CX + q[1] * S, CY + q[0] * S]
  const inkA = (a: number) => rgba(TH.ink, a)

  function resize() {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    W = r.width
    H = r.height
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    S = (380 * 0.5 - 30) / 340 // 시안의 380px 비율 그대로: 궤도가 넘쳐서 틀에 잘린다
    CX = W * 0.74
    CY = H * 0.5
  }

  /** 홈 배경의 번짐과 같은 모양: 가운데 진하고 바깥으로 사라진다 */
  function glow(x: number, y: number, r: number, c: RGBA) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, rgba(c, c[3]))
    g.addColorStop(0.45, rgba(c, c[3] * 0.55))
    g.addColorStop(1, rgba(c, 0))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }

  function drawBackground() {
    ctx.fillStyle = rgba(TH.paper, 1)
    ctx.fillRect(0, 0, W, H)
    glow(CX, CY, H * 0.9, TH.atmo.core) // 따뜻한 빛은 중심에
    glow(W * 0.18, H * 0.7, H * 1.3, TH.atmo.worksDeep) // 짙은 보라는 지나온 왼쪽에
  }

  /** + 격자가 왼쪽으로 흘러간다: 이것이 움직임 */
  function drawGrid(flow: number) {
    const gx = 80, gy = 70, off = flow % gx
    ctx.strokeStyle = inkA(0.16)
    ctx.lineWidth = 0.8
    ctx.beginPath()
    for (let x = W + off; x > -gx; x -= gx) {
      for (let y = 30; y < H - 10; y += gy) {
        ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y)
        ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4)
      }
    }
    ctx.stroke()
  }

  function drawOrbits(t: number): Vec2[] {
    const chunks: Chunk[] = []
    const heads: Vec2[] = []
    for (const o of orbits) {
      const Nv = view(o.N)
      const pts: Vec3[] = []
      const dtau = o.trail / o.K
      for (let k = 0; k <= o.K; k++) {
        const a = o.omega * (t - k * dtau) + o.phase
        const R = o.R * (1 + 0.2 * (k / o.K))
        pts.push(view(add([0, -V * k * dtau, 0], add(mul(o.U, R * Math.cos(a)), mul(o.V, R * Math.sin(a))))))
      }
      heads.push(scr(pts[0]))
      const quiet = o.s.grade === grade ? 1 : QUIET
      ribbonChunks({
        pts, Nv, w: o.w, toScreen: scr, colors: TH.band[o.s.band], line: o.s.band === 'line',
        split: 14, alpha: (age) => (1 - Math.pow(age, 1.4)) * quiet,
      }, chunks)
    }
    drawChunks(ctx, chunks)
    return heads
  }

  /** 축: 지나온 길은 실선, 갈 길은 점선 */
  function drawAxis(flow: number) {
    ctx.strokeStyle = inkA(0.9)
    ctx.lineWidth = 2.4
    ctx.beginPath(); ctx.moveTo(0, CY); ctx.lineTo(CX, CY); ctx.stroke()
    ctx.lineWidth = 1
    ctx.setLineDash([3, 6])
    ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(W, CY); ctx.stroke()
    ctx.setLineDash([])
    ctx.beginPath()
    for (let x = CX - (flow % 40); x > 0; x -= 40) { ctx.moveTo(x, CY - 5); ctx.lineTo(x, CY + 5) }
    ctx.stroke()
  }

  function drawHeads(heads: Vec2[]) {
    ctx.strokeStyle = inkA(PLANET_ALPHA.edge)
    ctx.lineWidth = 0.8
    heads.forEach((h, i) => {
      ctx.fillStyle = rgba(TH.planet, orbits[i].s.grade === grade ? PLANET_ALPHA.picked : PLANET_ALPHA.other)
      ctx.beginPath(); ctx.arc(h[0], h[1], 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    })
  }

  /** 중심의 빛: 심지, 가로세로 빛줄기, 둘레의 원 */
  function drawCenterLight(t: number) {
    const L = TH.light
    ctx.globalCompositeOperation = 'lighter'
    let g = ctx.createRadialGradient(CX, CY, 0, CX, CY, 16)
    g.addColorStop(0, rgba(L.point, L.point[3]))
    g.addColorStop(0.3, rgba(L.halo, L.halo[3]))
    g.addColorStop(1, rgba(L.fade, L.fade[3]))
    ctx.fillStyle = g
    ctx.fillRect(CX - 16, CY - 16, 32, 32)
    const flare = L.flare[3] * (0.85 + 0.15 * Math.sin(t * 3.1))
    g = ctx.createLinearGradient(CX - 90, 0, CX + 90, 0)
    g.addColorStop(0, rgba(L.flare, 0)); g.addColorStop(0.5, rgba(L.flare, flare)); g.addColorStop(1, rgba(L.flare, 0))
    ctx.fillStyle = g
    ctx.fillRect(CX - 90, CY - 0.7, 180, 1.4)
    g = ctx.createLinearGradient(0, CY - 44, 0, CY + 44)
    g.addColorStop(0, rgba(L.flare, 0)); g.addColorStop(0.5, rgba(L.flare, flare)); g.addColorStop(1, rgba(L.flare, 0))
    ctx.fillStyle = g
    ctx.fillRect(CX - 0.7, CY - 44, 1.4, 88)
    ctx.globalCompositeOperation = 'source-over'
    ctx.strokeStyle = rgba(L.ring, L.ring[3])
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.arc(CX, CY, 56, 0, Math.PI * 2); ctx.stroke()
  }

  /** 이탈: 중심이 가는 쪽으로 빨간 화살표. 빨강은 여기에만 쓴다. */
  function drawArrow() {
    ctx.save()
    ctx.strokeStyle = TH.signal
    ctx.fillStyle = TH.signal
    ctx.lineWidth = 1.5
    ctx.setLineDash([2, 5])
    ctx.beginPath(); ctx.moveTo(CX + 70, CY - 40); ctx.lineTo(CX + 190, CY - 40); ctx.stroke()
    ctx.setLineDash([])
    arrowHead(ctx, CX + 196, CY - 40, 0)
    ctx.restore()
  }

  function render(now: number) {
    const t = reduce ? 30 : 30 + (now - T0) / 1000
    const flow = V * t * S
    drawBackground()
    drawGrid(flow)
    const heads = drawOrbits(t)
    drawAxis(flow)
    drawHeads(heads)
    drawCenterLight(t)
    drawArrow()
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
    setGrade(g) {
      grade = g
      if (reduce) render(performance.now())
    },
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      offTheme()
    },
  }
}
