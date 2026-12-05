import { Curriculum } from '../components/intro/Curriculum'
import { deptPoints } from '../content/department'
import { graduates, pad2, recordLabel, recordNo } from '../content/derived'
import { site } from '../content/site'
import { subjects } from '../content/subjects'
import { works } from '../content/works'

/** 올해의 관측: 모두 원본 데이터에서 계산한다 */
const record = [
  { label: '관측 기록', value: recordLabel(recordNo) },
  { label: '졸업생', value: graduates },
  { label: '교과', value: subjects.length },
  { label: '작품', value: works.length },
]

export default function Intro() {
  return (
    <main className="grid-plus relative mx-auto max-w-page-max px-page-x">
      <span className="crop-marks" />

      <section aria-labelledby="h-dept" className="py-section-y">
        <div className="mb-30 grid grid-cols-2 gap-x-30 max-tab:mb-18 max-tab:grid-cols-1 max-tab:gap-y-7">
          <div>
            <p className="mb-10 flex items-baseline gap-3">
              <b id="h-dept" className="text-section-label">
                학과 소개
              </b>
              <span className="font-mono text-section-label-en text-ink-dim">DEPARTMENT</span>
            </p>
            <h2 className="text-dept-name">
              {site.school}
              <br />
              {site.department}
            </h2>
          </div>
          <ol className="border-t border-line">
            {deptPoints.map((p, i) => (
              <li key={p} className="grid grid-cols-[40px_1fr] gap-2 border-b border-line py-4 text-dept-list">
                <span className="pt-1 font-mono text-data-note text-ink-dim">{pad2(i + 1)}</span>
                {p}
              </li>
            ))}
          </ol>
        </div>

        <p className="mb-10 flex items-baseline gap-3">
          <b className="text-section-label">교육과정</b>
          <span className="font-mono text-section-label-en text-ink-dim">CURRICULUM</span>
        </p>
        <Curriculum />
      </section>

      <section aria-labelledby="h-record" className="border-t border-line py-section-y">
        <p className="mb-10 flex items-baseline gap-3">
          <b id="h-record" className="text-section-label">
            올해의 관측
          </b>
          <span className="font-mono text-section-label-en text-ink-dim">THIS YEAR</span>
        </p>
        <div className="flex flex-wrap items-baseline gap-x-14 gap-y-4">
          <dl className="contents">
            {record.map((r) => (
              <div key={r.label} className="flex flex-col gap-2">
                <dt className="font-mono text-data-note text-ink-dim">{r.label}</dt>
                <dd className="text-record-number">{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className="ml-auto self-end font-mono text-data-note text-ink-dim max-tab:ml-0">
            작품 데이터에서 자동으로 채워집니다
          </p>
        </div>
      </section>
    </main>
  )
}
