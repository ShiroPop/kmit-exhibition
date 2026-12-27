/** 궤도 띠의 모양: 따뜻한 띠, 보라 띠, 선 하나 */
export type BandStyle = 'warm' | 'deep' | 'line'

export type Grade = 2 | 3

export interface Subject {
  /** 두 자리 번호. 주소와 앵커에 쓴다(/works#s01). */
  id: string
  name: string
  grade: Grade
  band: BandStyle
  /** 이 수업에서 무엇을 배우고 어떤 작업을 했는지, 두 줄 정도. 없으면 화면에 나오지 않는다 */
  intro?: string
}

export interface Student {
  id: string
  name: string
  grade: Grade
  /** 들은 교과의 id. 한 학생이 여러 교과에 들어갈 수 있다. */
  subjects: string[]
}

export interface Work {
  id: string
  title: string
  subject: string
  /** 팀 작품이면 여러 명 */
  students: string[]
  /** 목록 카드 이미지. 없으면 null */
  thumb: string | null
  /** 상세 화면 이미지, 위에서부터 */
  images: string[]
}

/** 교육과정의 한 학년 */
export interface CurriculumYear {
  grade: string
  /** 모두 듣는 과목 */
  common: string[]
  /** 2D·3D 갈래 과목(2학년부터) */
  d2?: string[]
  d3?: string[]
}

/** 교육과정 전체: 학년별 과정과, 갈래가 다시 모이는 심화 과정 */
export interface Curriculum {
  years: CurriculumYear[]
  final: { label: string; courses: string[]; note: string }
}

/** 전시 연도와 학교·학과 이름. 전시명은 넣지 않는다. */
export interface Site {
  /** 이 사이트가 여는 전시의 연도. 해마다 고친다 */
  year: number
  school: string
  department: string
  keywords: string[]
  /** 아카이브 레포의 archive.json 주소 */
  archiveUrl: string
}

/** 지난 해 한 번의 기록 */
export interface PastYear {
  year: number
  /** 관측 기록 번호(No.01부터) */
  record: number
  graduates: number
  /** 아카이브 페이지에 나오는 그 해의 소개 */
  desc: string
  /** 그 해 전시 사이트 주소. 없으면 바로가기 버튼이 눌리지 않는다 */
  url?: string
}
