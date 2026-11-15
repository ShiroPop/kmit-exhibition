import { recordLabel, recordNo } from "../../content/derived";
import { site, siteTitle } from "../../content/site";

/** 왼쪽 위 제목 블록 */
export function HomeHead() {
  return (
    <div className="absolute top-22 left-page-x grid grid-cols-[10px_auto] gap-x-4 max-tab:top-5.5 max-tab:grid-cols-[6px_auto] max-tab:gap-x-2.5">
      <div className="row-span-4 mt-7 h-15.5 bg-ink max-tab:mt-6 max-tab:h-11.5" />
      <h1 className="col-start-2 mb-2.5 text-display-section leading-9 max-tab:mb-2">
        세상을 향하는 <br />
        우리의 <span>궤도</span>
      </h1>
      <p
        // Todo: leading-[1.55] — body-s 토큰 행간은 1.8 / max-tab:text-[0.6875rem] — 모바일 body-s 크기는 디자인 시스템에 없음
        className="col-start-2 text-body-s leading-[1.55] max-tab:text-[0.6875rem]"
      >
        {site.school} {site.department} 졸업전시 {recordLabel(recordNo)}
      </p>
    </div>
  );
}

/** 축척, 세로 글, 쪽 번호 등 데스크톱에만 있는 도면 주석 */
export function HomeMarginalia() {
  return (
    <div className="max-tab:hidden">
      <div className="absolute right-24 bottom-16.5 flex flex-col items-end gap-2.5 font-mono text-mono-micro text-ink-dim">
        <div className="flex items-end" aria-hidden="true">
          {[0, 1, 2, 3].map((k) => (
            <i key={k} className="block h-1 w-6.5 bg-ink even:-translate-y-1" />
          ))}
        </div>
        <span className="flex w-26 justify-between">
          <span>0</span>
          <span>1년</span>
          <span>3년</span>
        </span>
      </div>
      <p className="absolute right-24 bottom-3 text-body-s">01</p>
    </div>
  );
}
