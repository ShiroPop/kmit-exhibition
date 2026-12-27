// 선생님이 채운 전시자료/작품.xlsx를 읽어 작품·학생 JSON을 만들고, 작품 이미지를 줄여 사이트 폴더에 넣는다.
// 실행: pnpm works (pnpm dev, pnpm build 전에 자동으로 돈다)
// 틀린 곳이 있으면 엑셀 줄 번호와 함께 모두 보여 주고, JSON은 바꾸지 않고 멈춘다.
// 학번은 같은 학생인지 확인하는 데만 쓰고 결과 파일에는 넣지 않는다(공개 사이트에 그대로 실리기 때문).
//
// 이미지: 작품마다 전시자료/이미지/<폴더>/ 하나. 엑셀 '폴더' 칸에 그 이름을 적는다.
//   썸네일*.jpg  → 목록 카드 한 장
//   그 밖의 파일 → 상세 화면에 파일 이름 순서(2가 10보다 앞)로 쌓인다
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, parse } from 'node:path'
import { readSheet } from 'read-excel-file/node'
import sharp from 'sharp'

const ROOT = join(import.meta.dirname, '..')
const INPUT_DIR = join(ROOT, '전시자료')
const SHEET_FILE = join(INPUT_DIR, '작품.xlsx')
const IMAGE_DIR = join(INPUT_DIR, '이미지')
const CONTENT_DIR = join(ROOT, 'src', 'content')
const OUT_IMAGE_DIR = join(ROOT, 'public', 'works')

/** 엑셀 첫 줄의 칸 이름. 순서는 바뀌어도 이름으로 찾는다 */
const COLUMNS = ['교과번호', '작품명', '학번', '이름', '폴더'] as const
type Column = (typeof COLUMNS)[number]

/** 학번 첫 자리 = 학년. 전시에 나오는 학년만 */
const GRADES = [2, 3]

/** 썸네일 폭. 카드는 가장 넓은 화면에서 약 303px((1440 - 72×2 - 28×3) ÷ 4)이고, 선명한 화면(2배)을 위해 2배로 */
const THUMB_WIDTH = 640
/** 상세 이미지 폭. 상세 화면을 1440px 기준으로 만든다 */
const DETAIL_WIDTH = 1440
/** WebP가 저장할 수 있는 가장 긴 변. 이보다 긴 이미지는 JPEG(최대 65535)로 저장한다 */
const WEBP_MAX = 16383

const THUMB_PREFIX = '썸네일'
const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp']
/** 운영체제가 몰래 만드는 파일. 이미지가 아니어도 에러로 치지 않는다 */
const IGNORED = ['.gitkeep', '.DS_Store', 'Thumbs.db', 'desktop.ini']

type Cell = string | number | boolean | Date | null | undefined

interface StudentRow {
  name: string
  grade: number
  subjects: Set<string>
  /** 처음 나온 엑셀 줄. 이름이 다르게 적혔을 때 알려 주려고 둔다 */
  row: number
}

/** 줄일 이미지 한 장: 원본 → 사이트 파일 */
interface ImageJob {
  src: string
  /** OUT_IMAGE_DIR 기준 경로. JSON에도 이대로 적는다 */
  out: string
  width: number
}

interface WorkOut {
  id: string
  title: string
  subject: string
  students: string[]
  /** 목록 카드 이미지. 폴더가 없으면 null */
  thumb: string | null
  /** 상세 화면 이미지, 위에서부터 */
  images: string[]
}

const pad2 = (n: number) => String(n).padStart(2, '0')
const text = (v: Cell) => (v == null ? '' : String(v).trim())
/** 쉼표로 나눈 여러 값: "20103, 20107" */
const list = (v: Cell) =>
  text(v)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
/** 엑셀이 01을 숫자 1로 바꿔 저장해도 '01'로 읽는다 */
const subjectId = (v: Cell) => {
  const t = text(v)
  return /^\d$/.test(t) ? pad2(Number(t)) : t
}
/** 파일 이름 순서. 숫자는 숫자로 비교해서 2.jpg가 10.jpg보다 앞 */
const byName = (a: string, b: string) => a.localeCompare(b, 'ko', { numeric: true })

const errors: string[] = []
const fail = (row: number, message: string) => errors.push(`작품.xlsx ${row}행: ${message}`)

function stop(): never {
  console.error(`\n작품 목록에 고칠 곳이 ${errors.length}개 있어요. 사이트 내용은 바꾸지 않았어요.\n`)
  for (const e of errors) console.error(`  - ${e}`)
  console.error('')
  process.exit(1)
}

/** 원본을 width로 줄였을 때 긴 변이 WebP 한도를 넘으면 JPEG로 저장한다 */
async function outName(src: string, dir: string, stem: string, width: number) {
  const meta = await sharp(src).metadata()
  const w = meta.autoOrient.width
  const h = meta.autoOrient.height
  const scale = Math.min(1, width / w)
  const ext = Math.round(h * scale) > WEBP_MAX ? 'jpg' : 'webp'
  return `${dir}/${stem}.${ext}`
}

/** 작품 폴더 하나를 읽어 썸네일과 상세 이미지 작업을 만든다. 틀리면 fail만 하고 null */
async function readFolder(row: number, folder: string): Promise<{ thumb: ImageJob | null; images: ImageJob[] } | null> {
  if (!folder) return { thumb: null, images: [] }
  const dir = join(IMAGE_DIR, folder)
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    fail(row, `폴더 "${folder}"가 전시자료/이미지 안에 없어요.`)
    return null
  }

  const files = readdirSync(dir)
    .filter((f) => !IGNORED.includes(f))
    .sort(byName)
  const notImage = files.filter((f) => !IMAGE_EXTS.includes(extname(f).toLowerCase()))
  if (notImage.length) {
    fail(row, `폴더 "${folder}"에 이미지가 아닌 파일이 있어요: ${notImage.join(', ')} (쓸 수 있는 형식: ${IMAGE_EXTS.join(', ')})`)
    return null
  }

  const thumbs = files.filter((f) => f.startsWith(THUMB_PREFIX))
  if (thumbs.length !== 1) {
    fail(row, `폴더 "${folder}"에 '${THUMB_PREFIX}'로 시작하는 파일이 ${thumbs.length}개예요. 꼭 한 개만 넣어 주세요.`)
    return null
  }
  const details = files.filter((f) => !f.startsWith(THUMB_PREFIX))
  const stems = details.map((f) => parse(f).name)
  const twins = stems.filter((s, k) => stems.indexOf(s) !== k)
  if (twins.length) {
    fail(row, `폴더 "${folder}"에 확장자만 다른 같은 이름 파일이 있어요: ${[...new Set(twins)].join(', ')}`)
    return null
  }

  try {
    const thumbSrc = join(dir, thumbs[0])
    const thumb = { src: thumbSrc, out: await outName(thumbSrc, folder, 'thumb', THUMB_WIDTH), width: THUMB_WIDTH }
    const images: ImageJob[] = []
    for (const f of details) {
      const src = join(dir, f)
      images.push({ src, out: await outName(src, folder, parse(f).name, DETAIL_WIDTH), width: DETAIL_WIDTH })
    }
    return { thumb, images }
  } catch {
    fail(row, `폴더 "${folder}"에 열 수 없는 이미지가 있어요. 파일이 깨졌는지 확인해 주세요.`)
    return null
  }
}

if (!existsSync(SHEET_FILE)) {
  errors.push(`${SHEET_FILE} 파일이 없어요. 전시자료 폴더에 작품.xlsx를 넣어 주세요.`)
  stop()
}

const subjectIds: string[] = JSON.parse(readFileSync(join(CONTENT_DIR, 'subjects.json'), 'utf8')).map(
  (s: { id: string }) => s.id,
)

const [header = [], ...rows] = await readSheet(SHEET_FILE)
const col = new Map<Column, number>()
for (const name of COLUMNS) {
  const index = header.findIndex((h) => text(h) === name)
  if (index === -1) errors.push(`작품.xlsx 1행: '${name}' 칸이 없어요. 첫 줄 칸 이름: ${COLUMNS.join(', ')}`)
  col.set(name, index)
}
if (errors.length) stop()

const cell = (r: Cell[], name: Column) => r[col.get(name)!]

const students = new Map<string, StudentRow>() // 학번 → 학생
const folderRow = new Map<string, number>() // 폴더 → 처음 쓴 줄
const works: {
  row: number
  subject: string
  title: string
  ids: string[]
  thumb: ImageJob | null
  images: ImageJob[]
}[] = []

for (const [i, r] of rows.entries()) {
  const row = i + 2 // 1행은 칸 이름
  if (r.every((v) => text(v) === '')) continue // 빈 줄은 건너뛴다

  const subject = subjectId(cell(r, '교과번호'))
  const title = text(cell(r, '작품명'))
  const ids = list(cell(r, '학번'))
  const names = list(cell(r, '이름'))
  const folder = text(cell(r, '폴더'))

  if (!subjectIds.includes(subject)) fail(row, `교과번호 "${subject}"는 없어요. 쓸 수 있는 번호: ${subjectIds.join(', ')}`)
  if (!title) fail(row, '작품명이 비어 있어요.')
  if (!ids.length) fail(row, '학번이 비어 있어요.')
  if (ids.length !== names.length) {
    fail(row, `학번 ${ids.length}개, 이름 ${names.length}개로 수가 달라요. 팀 작품은 같은 순서로 쉼표를 넣어 적어 주세요.`)
  }
  if (folder && folderRow.has(folder)) fail(row, `폴더 "${folder}"는 ${folderRow.get(folder)}행에서 이미 썼어요.`)
  if (folder) folderRow.set(folder, row)
  const found = await readFolder(row, folder)

  // 수가 다르면 누가 누구인지 알 수 없어서, 이름 비교로 엉뚱한 에러가 더 나오지 않게 여기서 멈춘다
  if (ids.length !== names.length || !found) continue

  ids.forEach((id, k) => {
    const name = names[k]
    const grade = Number(id[0])
    if (!/^\d+$/.test(id)) return fail(row, `학번 "${id}"는 숫자가 아니에요.`)
    if (!GRADES.includes(grade)) return fail(row, `학번 "${id}"의 첫 자리(학년)는 ${GRADES.join(' 또는 ')}여야 해요.`)
    const seen = students.get(id)
    if (!seen) {
      students.set(id, { name, grade, subjects: new Set([subject]), row })
      return
    }
    if (seen.name !== name) fail(row, `학번 ${id}의 이름이 ${seen.row}행에서는 "${seen.name}", 여기서는 "${name}"이에요.`)
    seen.subjects.add(subject)
  })

  works.push({ row, subject, title, ids, ...found })
}

if (!works.length && !errors.length) errors.push('작품.xlsx에 작품이 한 줄도 없어요.')
if (errors.length) stop()

// 이미지 줄이기. 이미 줄인 파일이 원본보다 새것이면 건너뛴다(매번 다시 하면 느려서)
const jobs = works.flatMap((w) => (w.thumb ? [w.thumb, ...w.images] : w.images))
let made = 0
for (const job of jobs) {
  const out = join(OUT_IMAGE_DIR, job.out)
  if (existsSync(out) && statSync(out).mtimeMs >= statSync(job.src).mtimeMs) continue
  mkdirSync(join(out, '..'), { recursive: true })
  const img = sharp(job.src).autoOrient().resize({ width: job.width, withoutEnlargement: true })
  await (job.out.endsWith('.jpg') ? img.jpeg({ mozjpeg: true }) : img.webp()).toFile(out)
  made++
}

// 엑셀에서 빠진 작품·이미지의 파일은 지운다(지난 해 파일이 섞이지 않게)
const keep = new Set(jobs.map((j) => join(OUT_IMAGE_DIR, j.out)))
if (existsSync(OUT_IMAGE_DIR)) {
  for (const f of readdirSync(OUT_IMAGE_DIR, { recursive: true, encoding: 'utf8' })) {
    const path = join(OUT_IMAGE_DIR, f)
    if (statSync(path).isFile() && !keep.has(path)) rmSync(path)
  }
  for (const d of readdirSync(OUT_IMAGE_DIR)) {
    const path = join(OUT_IMAGE_DIR, d)
    if (statSync(path).isDirectory() && !readdirSync(path).length) rmSync(path, { recursive: true })
  }
}

// 학생 번호는 학번 순서로 붙여서, 엑셀 줄 순서를 바꿔도 같은 학생은 같은 번호를 받는다
const studentIdOf = new Map<string, string>()
const studentsOut = [...students.keys()]
  .sort()
  .map((num, k) => {
    const s = students.get(num)!
    const id = `s${String(k + 1).padStart(3, '0')}`
    studentIdOf.set(num, id)
    return { id, name: s.name, grade: s.grade, subjects: subjectIds.filter((sid) => s.subjects.has(sid)) }
  })

// 작품 번호는 '교과-순번'(01-03). 순번은 그 교과 안에서 엑셀에 나온 순서
const countIn = new Map<string, number>()
const worksOut: WorkOut[] = works.map((w) => {
  const n = (countIn.get(w.subject) ?? 0) + 1
  countIn.set(w.subject, n)
  return {
    id: `${w.subject}-${pad2(n)}`,
    title: w.title,
    subject: w.subject,
    students: w.ids.map((num) => studentIdOf.get(num)!),
    thumb: w.thumb?.out ?? null,
    images: w.images.map((j) => j.out),
  }
})

writeFileSync(join(CONTENT_DIR, 'works.json'), `${JSON.stringify(worksOut, null, 2)}\n`)
writeFileSync(join(CONTENT_DIR, 'students.json'), `${JSON.stringify(studentsOut, null, 2)}\n`)

console.log(
  `작품 ${worksOut.length}개, 학생 ${studentsOut.length}명, 이미지 ${jobs.length}장을 반영했어요(새로 줄인 이미지 ${made}장).`,
)
