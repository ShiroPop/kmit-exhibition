import { Link } from "react-router";
import { thumbRatio } from "../../content/derived";
import type { Subject, Work } from "../../content/types";

interface Props {
  subject: Subject & { students: number };
  works: Work[];
}

/* 카드에 손을 올리거나 포커스하면 네 모서리 중 두 곳에 꺾쇠가 바깥으로 벌어진다(추적 괄호) */
const thumbClass = [
  "relative grid place-items-center bg-paper-2 font-mono text-data-note text-ink-dim",
  "before:absolute before:top-2.5 before:left-2.5 before:size-5.5 before:border-t before:border-l before:border-ink before:opacity-0 before:transition-all",
  "after:absolute after:right-2.5 after:bottom-2.5 after:size-5.5 after:border-r after:border-b after:border-ink after:opacity-0 after:transition-all",
  "group-hover/card:before:-top-1.5 group-hover/card:before:-left-1.5 group-hover/card:before:opacity-100",
  "group-hover/card:after:-right-1.5 group-hover/card:after:-bottom-1.5 group-hover/card:after:opacity-100",
  "group-focus-visible/card:before:-top-1.5 group-focus-visible/card:before:-left-1.5 group-focus-visible/card:before:opacity-100",
  "group-focus-visible/card:after:-right-1.5 group-focus-visible/card:after:-bottom-1.5 group-focus-visible/card:after:opacity-100",
].join(" ");

/** 교과 하나: 머리(번호·이름·소개·숫자)와 작품 카드 */
export function SubjectSection({ subject: s, works }: Props) {
  return (
    <section
      id={`s${s.id}`}
      aria-labelledby={`h${s.id}`}
      // 내비(52) + 학년 탭(min-h-16) 아래에서 멈추게
      className="group scroll-mt-[calc(var(--spacing-nav-height)+(--spacing(14)))]"
    >
      <div className="mx-auto max-w-page-max px-page-x">
        <div className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-end gap-7 border-t border-line pt-14 pb-7 group-first:border-t-0 group-first:pt-10 max-tab:grid-cols-[auto_minmax(0,1fr)_auto] max-tab:gap-4">
          <span className="self-start pt-2 font-mono text-data-note text-ink-dim">층 {s.id}</span>
          <div>
            <h2 id={`h${s.id}`} className="mb-2 text-subject-title">
              {s.name}
            </h2>
            <p className="max-w-[46ch] text-subject-desc text-ink-dim">{s.intro}</p>
          </div>
          <span className="font-mono text-data-note text-ink-dim">
            작품 {works.length} · 학생 {s.students}
          </span>
        </div>

        <ul className="mb-14 grid grid-cols-4 gap-7 max-tab:grid-cols-2">
          {works.map((w) => {
            const team = w.students.length > 1;
            return (
              <li key={w.id}>
                <Link
                  to={`/works/${w.id}`}
                  aria-label={team ? `${w.title}, 팀 ${w.students.length}명` : w.title}
                  className="group/card relative block no-underline"
                >
                  <span className="absolute -top-5 left-0 flex items-center gap-2 font-mono text-data-note text-ink-dim opacity-0 transition-opacity group-hover/card:opacity-100 group-focus-visible/card:opacity-100">
                    trk.{w.id}
                    <span className="inline-flex gap-0.75">
                      {team ? (
                        w.students.map((id) => <i key={id} className="size-1.25 rounded-round bg-ink" />)
                      ) : (
                        <i className="size-1.25 rounded-round border border-ink" />
                      )}
                    </span>
                  </span>
                  <span className={thumbClass} style={{ aspectRatio: thumbRatio }}>
                    {w.images[0] ? (
                      <img src={w.images[0]} alt="" className="size-full object-cover" />
                    ) : (
                      "[작품 이미지]"
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
