import { archive, archiveFailed, site, students, subjects, works } from './data'
import worksDisplay from './works-display.json'

// 원본 데이터에서 계산되는 값. 여기 있는 숫자는 손으로 적지 않는다.

export const pad2 = (n: number) => String(n).padStart(2, '0')

export const siteTitle = site.keywords.join(' · ')

export const studentsIn = (subjectId: string) => students.filter((s) => s.subjects.includes(subjectId))
export const worksIn = (subjectId: string) => works.filter((w) => w.subject === subjectId)

export const subjectsWithCount = subjects.map((s) => ({ ...s, students: studentsIn(s.id).length }))

/** 올해의 관측 기록 번호: 지난 기록 다음 번호. 지난 기록을 못 가져오면 알 수 없어서 null */
export const recordNo = archiveFailed ? null : archive.reduce((n, y) => Math.max(n, y.record), 0) + 1
export const recordLabel = (n: number) => `No.${pad2(n)}`

/** 홈에 나오는 최근 다섯 해(가까운 해부터) */
export const recentYears = [...archive].sort((a, b) => b.year - a.year).slice(0, 5)

export const graduates = students.filter((s) => s.grade === 3).length

/** 작품 이미지 비율. works-display.json의 thumbRatio에 이름을 적어 고른다 */
const THUMB_RATIOS = {
  square: '1 / 1', // 정사각형
  a4: '210 / 297', // A4 세로(210 × 297mm)
}

/** 목록에 없는 이름을 적으면 정사각형 */
export const thumbRatio = Object.hasOwn(THUMB_RATIOS, worksDisplay.thumbRatio)
  ? THUMB_RATIOS[worksDisplay.thumbRatio as keyof typeof THUMB_RATIOS]
  : THUMB_RATIOS.square
