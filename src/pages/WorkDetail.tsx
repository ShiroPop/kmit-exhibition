import { useParams } from 'react-router'
import { students, subjects, works } from '../content/data'

export default function WorkDetail() {
  const { id } = useParams()
  const work = works.find((w) => w.id === id)

  if (!work) {
    return (
      <main className="mx-auto max-w-page-max px-page-x py-14">
        <p className="text-paragraph text-ink-dim">작품을 찾을 수 없습니다.</p>
      </main>
    )
  }

  const subject = subjects.find((s) => s.id === work.subject)
  const names = work.students.map((sid) => students.find((s) => s.id === sid)?.name)

  return (
    <main className="mx-auto max-w-page-max py-14">
      <header className="px-page-x pb-10">
        <h1 className="mb-2 text-works-title">{work.title}</h1>
        <p className="text-paragraph text-ink-dim">
          {subject?.name} · {names.join(', ')}
        </p>
      </header>

      {/* 이미지에는 좌우 여백을 두지 않아 최대 1440px(max-w-page-max)로 보인다. 더 작은 원본은 키우지 않고 가운데에 둔다 */}
      {work.images.length > 0 ? (
        work.images.map((src, i) => (
          <img key={src} src={src} alt={`${work.title} 이미지 ${i + 1}`} className="mx-auto block h-auto max-w-full" />
        ))
      ) : (
        <p className="px-page-x text-paragraph text-ink-dim">[작품 이미지]</p>
      )}
    </main>
  )
}
