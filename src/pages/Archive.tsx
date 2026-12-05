import { OrbitCanvas } from "../components/orbit/OrbitCanvas";
import { archive } from "../content/archive";
import { createArchiveScene } from "../orbit/scenes/archive";

const BUTTON = "mt-6 inline-flex min-h-11 items-center border px-4.5 text-cta no-underline";

const create = (canvas: HTMLCanvasElement) =>
  createArchiveScene(
    canvas,
    archive.map((y) => ({ graduates: y.graduates })),
  );

export default function Archive() {
  return (
    // 내비 물방울(Nav.tsx BUMP_H 8px) 자리에 배경이 비쳐 보이게 8px 밀어 올리고, 그만큼 높이를 더한다
    <main className="relative isolate -mt-2 flex min-h-[calc(100dvh-var(--spacing-nav-height)+(--spacing(2)))] items-center overflow-hidden px-page-x py-section-y">
      <OrbitCanvas create={create} className="absolute inset-0 -z-10 block size-full" />
      {/* 배경을 죽이는 반투명 필름. 종이 색이라 블랙에서는 검게, 크림에서는 밝게 덮는다. 진하기 50%는 눈으로 맞춘 값 */}
      <div className="absolute inset-0 -z-10 bg-paper/50" />
      <span className="crop-marks" />
      <h1 className="sr-only">아카이브</h1>

      <ol className="flex w-full flex-wrap justify-between gap-x-10 gap-y-16 max-tab:flex-col max-tab:items-center">
        {archive.map((y) => (
          // 홈의 지난 해 목록이 /archive#y2025로 연결된다
          <li key={y.year} id={`y${y.year}`} className="flex max-w-52 flex-col items-start">
            <h2 className="mb-4 text-year-number font-semibold">{y.year}</h2>
            <p className="text-stage-lede">{y.desc}</p>
            {y.url ? (
              <a
                href={y.url}
                target="_blank"
                rel="noreferrer"
                className={`${BUTTON} border-ink text-ink hover:bg-ink hover:text-paper`}
              >
                아카이브 바로가기
              </a>
            ) : (
              <span aria-disabled="true" className={`${BUTTON} border-line text-ink-dim`}>
                아카이브 바로가기
              </span>
            )}
          </li>
        ))}
      </ol>
    </main>
  );
}
