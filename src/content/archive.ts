import type { PastYear } from './types'

// 지난 해의 기록. 한 해가 끝나면 올해를 맨 위에 더한다.
// 홈에는 최근 다섯 해만 나오고, 그 이전은 아카이브 페이지에서 본다.
// [자리 표시] 졸업생 수, 소개 글은 실제 기록으로 바꾼다. 전시 사이트 주소는 url에 넣는다.
const DESC = '[자리 표시] 그 해 전시를 소개하는 한두 줄. 대표 이미지가 없으면 선생님이나 학생의 응원 메시지를 넣어도 됩니다.'

export const archive: PastYear[] = [
  { year: 2025, record: 5, graduates: 81, desc: DESC },
  { year: 2024, record: 4, graduates: 75, desc: DESC },
  { year: 2023, record: 3, graduates: 81, desc: DESC },
  { year: 2022, record: 2, graduates: 79, desc: DESC },
  { year: 2021, record: 1, graduates: 84, desc: DESC },
]
