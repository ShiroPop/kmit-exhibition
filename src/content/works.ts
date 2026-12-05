import { students } from './students'
import { subjects } from './subjects'
import type { Work } from './types'

// [자리 표시] 실제 작품 목록을 받으면 손으로 적은 배열로 바꾼다.
// 지금은 교과마다 그 교과 학생 한 명에 개인 작품 하나를 만들어 둔다. 팀 작품은 students에 여러 명을 넣는다.
// id는 '교과-순번'(01-03). 주소(/works/01-03)와 카드의 trk 번호에 쓴다.
export const works: Work[] = subjects.flatMap((sj) =>
  students
    .filter((st) => st.subjects.includes(sj.id))
    .map((st, k) => ({
      id: `${sj.id}-${String(k + 1).padStart(2, '0')}`,
      title: '[작품명]',
      subject: sj.id,
      students: [st.id],
      images: [],
    })),
)
