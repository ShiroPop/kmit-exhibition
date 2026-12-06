import { useRef, useState } from "react";
import { useLocation } from "react-router";
import { OrbitCanvas } from "../components/orbit/OrbitCanvas";
import { SubjectSection } from "../components/works/SubjectSection";
import { subjectsWithCount, worksIn } from "../content/derived";
import type { Grade } from "../content/types";
import { works } from "../content/works";
import { createWorksScene, type WorksScene } from "../orbit/scenes/works";

const GRADES: Grade[] = [2, 3];

/** 그 학년 교과 번호의 처음과 끝: '교과 01 – 06' */
const gradeRange = (g: Grade) => {
  const ids = subjectsWithCount.filter((s) => s.grade === g).map((s) => s.id);
  return `교과 ${ids[0]} – ${ids.at(-1)}`;
};

/** 홈에서 /works#s07로 오면 그 교과의 학년으로 연다 */
const gradeFromHash = (hash: string): Grade => subjectsWithCount.find((s) => `#s${s.id}` === hash)?.grade ?? 2;

export default function Works() {
  const { hash } = useLocation();
  const [grade, setGrade] = useState<Grade>(() => gradeFromHash(hash));
  const scene = useRef<WorksScene | null>(null);
  const hero = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLDivElement>(null);

  const create = (canvas: HTMLCanvasElement) =>
    createWorksScene(
      canvas,
      subjectsWithCount.map((s) => ({ n: s.students, band: s.band, grade: s.grade })),
      grade,
    );

  const pickGrade = (g: Grade) => {
    setGrade(g);
    scene.current?.setGrade(g);
    // 아래로 내려와 있었다면 히어로가 끝나는 자리를 탭이 붙는 높이(top-nav-height)에 맞춘다
    const h = hero.current,
      t = tabs.current;
    if (!h || !t) return;
    const top = window.scrollY + h.getBoundingClientRect().bottom - parseFloat(getComputedStyle(t).top);
    if (window.scrollY > top) window.scrollTo({ top });
  };

  return (
    <>
      {/* 작품 페이지는 테마 전환 없이 히어로는 블랙, 아래(학년 탭~교과)는 크림으로 고정한다 */}
      {/* 내비 물방울(Nav.tsx BUMP_H 8px)은 솟을 때 elastic으로 약 10.8px까지 튄다. 그 자리까지 히어로가 비쳐 보이게 12px 밀어 올리고, 그만큼 높이를 더한다 */}
      <header ref={hero} data-theme="black" className="relative -mt-3 h-61 overflow-hidden bg-paper text-ink">
        {" "}
        <OrbitCanvas create={create} sceneRef={scene} className="absolute inset-0 block size-full" />
        <span className="crop-marks" />
        <div className="pointer-events-none absolute top-10 left-page-x">
          <h1 className="mb-2 text-works-title">작품</h1>
          <p className="font-mono text-data-note text-ink-dim">
            교과 {subjectsWithCount.length} · 작품 {works.length}
          </p>
        </div>
      </header>

      <div data-theme="cream" className="bg-paper text-ink">
        <div
          ref={tabs}
          role="group"
          aria-label="학년"
          className="sticky top-[calc(var(--spacing-nav-height)-(--spacing(2)))] z-20 grid grid-cols-2 border-b border-line bg-paper"
        >
          {GRADES.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={g === grade}
              onClick={() => pickGrade(g)}
              className="relative flex min-h-16 items-center justify-center gap-2 text-grade-tab text-ink-dim not-first:before:absolute not-first:before:inset-y-4.5 not-first:before:left-0 not-first:before:w-px not-first:before:bg-line aria-pressed:font-semibold aria-pressed:text-ink after:absolute after:-bottom-px after:left-1/2 after:hidden after:h-0.75 after:w-16 after:-translate-x-1/2 after:bg-ink aria-pressed:after:block"
            >
              {g}학년
              <small className="font-mono text-data-note text-ink-dim">{gradeRange(g)}</small>
            </button>
          ))}
        </div>

        <main>
          {subjectsWithCount
            .filter((s) => s.grade === grade)
            .map((s) => (
              <SubjectSection key={s.id} subject={s} works={worksIn(s.id)} />
            ))}
        </main>
      </div>
    </>
  );
}
