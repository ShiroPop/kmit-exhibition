import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { OrbitCanvas } from "../components/orbit/OrbitCanvas";
import { HomeHead, HomeMarginalia } from "../components/home/HomeHead";
import { SubjectList } from "../components/home/SubjectList";
import { ArchiveChapter } from "../components/home/ArchiveChapter";
import { PlanView } from "../components/home/PlanView";
import { useScrollProgress } from "../hooks/useScrollProgress";
import { createHomeScene, type HomeScene } from "../orbit/scenes/home";
import { recentYears, recordLabel, subjectsWithCount } from "../content/derived";
import { site } from "../content/site";

const subjectItems = subjectsWithCount.map((s) => ({ id: s.id, name: s.name, students: s.students }));
const yearItems = recentYears.map((y) => ({ year: y.year, record: recordLabel(y.record) }));

export default function Home() {
  const scene = useRef<HomeScene | null>(null);
  const homeStage = useRef<HTMLDivElement>(null);
  const archiveStage = useRef<HTMLElement>(null);
  const subjectEls = useRef<(HTMLElement | null)[]>([]);
  const yearEls = useRef<(HTMLElement | null)[]>([]);
  const planEl = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(3);
  const [yActive, setYActive] = useState(0);
  const navigate = useNavigate();

  const progress = useRef(0); // 장면이 만들어지기 전에 온 진행도를 담아 둔다
  useScrollProgress((p) => {
    progress.current = p;
    scene.current?.setProgress(p);
  });

  const create = (canvas: HTMLCanvasElement) => {
    const created = createHomeScene(canvas, {
      subjects: subjectsWithCount.map((s) => ({
        n: s.students,
        band: s.band,
        title: s.name,
        sub: `교과 ${s.id} · 행성 ${s.students}`,
      })),
      years: recentYears.map((y) => ({
        title: String(y.year),
        sub: `관측 기록 ${recordLabel(y.record)}`,
        count: y.graduates,
      })),
      labels: { center: `중심 · ${site.school}`, ahead: "나아가는 방향", behind: "지나온 길" },
      subjectAnchor: (i) => subjectEls.current[i],
      yearAnchor: (n) => yearEls.current[n],
      planAnchor: () => planEl.current,
      stages: () => ({ home: homeStage.current, archive: archiveStage.current }),
      onActiveSubject: setActive,
      onActiveYear: setYActive,
      onSelectSubject: (i) => navigate(`/works#s${subjectsWithCount[i].id}`),
      onSelectYear: (n) => navigate(`/archive#y${recentYears[n].year}`),
    });
    created.setProgress(progress.current);
    return created;
  };

  return (
    <div className="overflow-x-clip">
      {/* 내비 물방울(Nav.tsx BUMP_H 8px) 자리에 캔버스가 비쳐 보이게 8px 위에서 시작한다 */}
      <div className="fixed inset-x-0 top-[calc(var(--spacing-nav-height)---spacing(2))] bottom-0">
        <OrbitCanvas create={create} sceneRef={scene} className="block size-full" />
      </div>

      <div className="pointer-events-none fixed inset-x-0 top-nav-height bottom-0">
        <div ref={homeStage} className="absolute inset-0">
          <HomeHead />
          <HomeMarginalia />
          <PlanView ref={planEl} />
          <SubjectList
            items={subjectItems}
            active={active}
            anchors={subjectEls}
            onPick={(i) => scene.current?.pickSubject(i)}
          />
          <p className="absolute bottom-5.5 left-1/2 -translate-x-1/2 font-mono text-data-note whitespace-nowrap text-ink-dim max-tab:bottom-6.5">
            아래로 내려가면 지나온 해로 거슬러 갑니다 ↓
          </p>
        </div>

        <section ref={archiveStage} aria-labelledby="h-archive" className="invisible absolute inset-0 opacity-0">
          <ArchiveChapter
            years={yearItems}
            active={yActive}
            anchors={yearEls}
            onPick={(n) => scene.current?.pickYear(n)}
          />
        </section>
      </div>

      <div aria-hidden="true" className="h-[300vh]" />
    </div>
  );
}
