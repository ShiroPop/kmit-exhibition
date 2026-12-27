import departmentJson from './department.json'
import siteJson from './site.json'
import studentsJson from './students.json'
import subjectsJson from './subjects.json'
import worksJson from './works.json'
import type { BandStyle, Curriculum, Grade, PastYear, Site, Student, Subject, Work } from './types'

// 비개발자가 고치는 JSON을 불러와 값을 검사하고 타입을 붙인다. 고치는 방법은 README.md.
// works.json, students.json은 전시자료/작품.xlsx에서 만든다(pnpm works, scripts/build-works.ts).
// 화면과 계산 코드는 JSON을 직접 읽지 않고 여기서 가져간다.
// JSON을 import하면 TS는 grade를 number, band를 string으로 넓게 읽어 오타를 못 잡는다.
// 그래서 정해진 값만 쓰는 칸은 여기서 확인하고, 틀리면 어느 파일 몇 번째 항목인지 에러로 알린다.

const GRADES: Grade[] = [2, 3]
const BANDS: BandStyle[] = ['warm', 'deep', 'line']

/** value가 allowed 안에 있으면 그 타입으로 돌려주고, 없으면 에러를 낸다 */
function oneOf<T>(file: string, index: number, field: string, value: unknown, allowed: readonly T[]): T {
  if (!allowed.includes(value as T)) {
    throw new Error(
      `[content/${file}] ${index + 1}번째 항목의 ${field} "${value}"는 쓸 수 없어요. 쓸 수 있는 값: ${allowed.join(', ')}`,
    )
  }
  return value as T
}

export const site: Site = siteJson

export const deptPoints: string[] = departmentJson.points
export const curriculum: Curriculum = departmentJson.curriculum

/** 1KB쯤 되는 파일이라 보통 1초 안에 온다. 아카이브 서버가 멈춰도 첫 화면이 3초 넘게 비지 않게 한다 */
const ARCHIVE_TIMEOUT_MS = 3000

/**
 * 지난 전시 기록은 아카이브 레포에서 사이트를 열 때 가져온다. 못 가져오면 null.
 * 이 전시보다 이전 해만 남긴다. 나중에 기록이 더해져도 이 사이트의 지난 해 목록과 관측 기록 번호는 그대로다
 */
async function loadArchive(): Promise<PastYear[] | null> {
  try {
    const res = await fetch(site.archiveUrl, { signal: AbortSignal.timeout(ARCHIVE_TIMEOUT_MS) })
    if (!res.ok) throw new Error(`응답 ${res.status}`)
    const years: PastYear[] = await res.json()
    return years.filter((y) => y.year < site.year)
  } catch (error) {
    console.error('[content] 아카이브를 가져오지 못했어요. site.json의 archiveUrl을 확인해 주세요.', error)
    return null
  }
}

const loadedArchive = await loadArchive()
export const archiveFailed = loadedArchive === null
export const archive: PastYear[] = loadedArchive ?? []

export const subjects: Subject[] = subjectsJson.map((s, i) => ({
  ...s,
  grade: oneOf('subjects.json', i, 'grade', s.grade, GRADES),
  band: oneOf('subjects.json', i, 'band', s.band, BANDS),
}))

const subjectIds = subjects.map((s) => s.id)

/** 학생의 subjects에는 subjects.json에 있는 교과 id만 쓸 수 있다('1'이 아니라 '01') */
export const students: Student[] = studentsJson.map((s, i) => ({
  ...s,
  grade: oneOf('students.json', i, 'grade', s.grade, GRADES),
  subjects: s.subjects.map((id) => oneOf('students.json', i, 'subjects', id, subjectIds)),
}))

const studentIds = students.map((s) => s.id)

/**
 * 이미지는 public/works/<폴더>/에 줄여서 저장된다('김하늘_푸른궤도/01.webp').
 * 사이트가 /kmit-exhibition/ 아래에서 열려서 앞 주소(BASE_URL)를 붙이고, 한글 폴더 이름은 칸마다 주소용으로 바꾼다
 */
const imageUrl = (path: string) =>
  `${import.meta.env.BASE_URL}works/${path.split('/').map(encodeURIComponent).join('/')}`

export const works: Work[] = worksJson.map((w, i) => ({
  ...w,
  subject: oneOf('works.json', i, 'subject', w.subject, subjectIds),
  students: w.students.map((id) => oneOf('works.json', i, 'students', id, studentIds)),
  thumb: w.thumb ? imageUrl(w.thumb) : null,
  images: w.images.map(imageUrl),
}))
