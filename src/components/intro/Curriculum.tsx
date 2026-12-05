import { useLayoutEffect, useRef, useState } from 'react'
import { curriculum } from '../../content/department'

// 교육과정 흐름도. 넓으면 SVG 한 장, 좁으면 세로 목록.
// 좌표는 시안(intro.html)의 viewBox 1296 × 360 기준이다. 색은 theme.css 토큰을 따른다.
// 폭이 시안보다 좁으면 글자 크기는 그대로 두고 선의 가로 길이만 줄인다.
// (viewBox 폭을 실제 폭과 같게 두어 1단위 = 1px로 그리고, x 좌표만 비율 k로 줄인다)

const W = 1296
const H = 360
/** 1학년, 2학년, 3학년의 x */
const COLS = [120, 420, 720]
/** 공통·2D·3D 줄의 y */
const Y = { common: 110, d2: 220, d3: 320 }
/** 세 갈래가 모이는 점. 심화 제목은 이보다 6 오른쪽 */
const MEET = { x: 1034, y: Y.d2 + 6 }
/** 2D·3D가 공통 줄에서 갈라지기 시작하는 x */
const SPLIT = COLS[1] - 90
/** 세 줄이 모이는 곡선이 시작되는 x */
const JOIN = MEET.x - 104
/** 과목 이름이 두 줄일 때 줄 사이 */
const LINE = 19
/** 모이는 점 오른쪽(심화 글자 자리)은 줄이지 않는다 */
const RIGHT = W - MEET.x
/*
 * 선을 너무 줄이면 과목 이름이 다음 열과 겹친다.
 * 가장 긴 과목명 '컴퓨터 그래픽 기본실습'(약 132px) + 점과 글자 사이 12 + 다음 열과 띄울 24 = 168px가
 * 열 간격(시안 300 × k)에 들어가야 하므로 k ≥ 0.56,
 * 폭으로는 RIGHT 262 + 0.56 × 1034 ≈ 841px. 그보다 좁으면 목록으로 바꾼다(아래 @min-[841px]).
 */

/** 비율 k에 맞춘 선. 모이는 점 왼쪽의 x만 k배 한다 */
function paths(k: number) {
  const x = (v: number) => v * k
  const toMeet = (y: number) =>
    `H${x(JOIN)}C${x(JOIN + 60)},${y} ${x(MEET.x - 50)},${MEET.y} ${x(MEET.x)},${MEET.y}`
  const branch = (y: number) =>
    `M${x(SPLIT)},${Y.common}C${x(SPLIT + 50)},${Y.common} ${x(SPLIT + 30)},${y} ${x(SPLIT + 80)},${y}${toMeet(y)}`
  return {
    common: `M${x(COLS[0] - 30)},${Y.common}${toMeet(Y.common)}`,
    d2: branch(Y.d2),
    d3: branch(Y.d3),
  }
}

const TRACKS = [
  { key: 'common', label: '공통' },
  { key: 'd2', label: '2D' },
  { key: 'd3', label: '3D' },
] as const

/** 점 하나와 그 위의 과목 이름(한두 줄) */
function Node({ x, y, courses }: { x: number; y: number; courses: string[] }) {
  return (
    <g>
      <circle cx={x} cy={y} r={4} className="fill-planet stroke-ink" strokeWidth={0.8} />
      {courses.map((c, k) => (
        <text key={c} x={x + 12} y={y - 13 - LINE * (courses.length - 1 - k)} className="fill-ink text-dept-list">
          {c}
        </text>
      ))}
    </g>
  )
}

export function Curriculum() {
  const { years, final } = curriculum
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(W)

  // 영역 폭을 재서 viewBox 폭으로 쓴다(시안 폭보다 넓으면 시안 폭).
  // 화면에 그리기 전에 재야 첫 화면부터 글자 크기가 맞는다.
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(Math.min(el.clientWidth, W)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const k = (w - RIGHT) / MEET.x
  const meetX = MEET.x * k
  const line = paths(k)
  const heads = [
    ...years.map((y, i) => ({ label: y.grade, x: COLS[i] * k })),
    { label: final.label, x: meetX + 6 },
  ]

  return (
    <div ref={box} className="@container">
      <div className="mt-2 hidden @min-[841px]:block">
        <svg
          viewBox={`0 0 ${w} ${H}`}
          role="img"
          aria-label="1학년 공통 과정에서 2학년부터 2D와 3D로 나뉘고, 캡스톤 디자인과 언리얼 엔진으로 다시 모이는 교육과정"
          className="block h-auto w-full"
        >
          <defs>
            <radialGradient id="curriculum-glow">
              <stop offset="0" style={{ stopColor: 'var(--light-core)' }} />
              <stop offset="0.3" style={{ stopColor: 'var(--light-mid)', stopOpacity: 0.7 }} />
              <stop offset="1" style={{ stopColor: 'var(--light-edge)', stopOpacity: 0 }} />
            </radialGradient>
          </defs>

          {heads.map((h) => (
            <text key={h.label} x={h.x} y={30} className="fill-ink text-legend-title">
              {h.label}
            </text>
          ))}
          <path d={`M0,48H${w}`} className="stroke-line" />
          {TRACKS.map((t) => (
            <text key={t.key} x={0} y={Y[t.key] + 4} className="fill-ink-dim font-mono text-data-note">
              {t.label}
            </text>
          ))}

          <path d={line.d3} fill="none" strokeWidth={6} strokeOpacity={0.92} className="stroke-band-deep" />
          <path d={line.d2} fill="none" strokeWidth={6} strokeOpacity={0.92} className="stroke-band-warm" />
          <path d={line.common} fill="none" strokeWidth={1.2} strokeOpacity={0.92} className="stroke-ink" />

          <circle cx={meetX} cy={MEET.y} r={44} fill="url(#curriculum-glow)" />
          <circle cx={meetX} cy={MEET.y} r={24} fill="none" strokeOpacity={0.6} strokeDasharray="1 3" className="stroke-(--light-ring)" />
          <circle cx={meetX} cy={MEET.y} r={3} className="fill-(--light-point)" />

          {years.map((y, i) => (
            <g key={y.grade}>
              <Node x={COLS[i] * k} y={Y.common} courses={y.common} />
              {y.d2 && <Node x={COLS[i] * k} y={Y.d2} courses={y.d2} />}
              {y.d3 && <Node x={COLS[i] * k} y={Y.d3} courses={y.d3} />}
            </g>
          ))}

          {final.courses.map((c, j) => (
            <text key={c} x={meetX + 60} y={MEET.y - 10 + 26 * j} className="fill-ink text-legend-title font-semibold">
              {c}
            </text>
          ))}
          <text x={meetX + 60} y={MEET.y + 42} className="fill-ink-dim text-legend-desc">
            {final.note}
          </text>
        </svg>
      </div>

      {/* 좁을 때: 같은 내용을 세로 목록으로. 넓을 때는 숨기므로 화면 낭독기는 위 SVG의 설명만 읽는다 */}
      <ol className="mt-4 @min-[841px]:hidden">
        {years.map((y) => (
          <li
            key={y.grade}
            className="relative pb-6.5 pl-6.5 before:absolute before:top-2 before:-bottom-2 before:left-1 before:w-px before:bg-ink before:opacity-50 after:absolute after:top-1 after:left-0 after:size-2 after:rounded-round after:bg-planet after:ring-1 after:ring-ink"
          >
            <b className="mb-2 block text-section-label">{y.grade}</b>
            <p className="mb-1.5 border-l border-ink pl-3.5 text-dept-list">{y.common.join(' · ')}</p>
            {y.d2 && (
              <p className="mb-1.5 border-l-3 border-band-warm pl-3 text-dept-list">
                <i className="mr-2 font-mono text-data-note text-ink-dim not-italic">2D</i>
                {y.d2.join(' · ')}
              </p>
            )}
            {y.d3 && (
              <p className="mb-1.5 border-l-3 border-band-deep pl-3 text-dept-list">
                <i className="mr-2 font-mono text-data-note text-ink-dim not-italic">3D</i>
                {y.d3.join(' · ')}
              </p>
            )}
          </li>
        ))}
        <li className="relative pl-6.5 after:absolute after:top-0.5 after:-left-0.5 after:size-3 after:rounded-round after:bg-(--light-core) after:shadow-[0_0_14px_6px_var(--light-glow)]">
          <b className="mb-2 block text-section-label">{final.label}</b>
          <p className="text-legend-title font-semibold">{final.courses.join(' · ')}</p>
        </li>
      </ol>
    </div>
  )
}
