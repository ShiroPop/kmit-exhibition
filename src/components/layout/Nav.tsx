import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useTheme } from "../../hooks/useTheme";
import { Moon, Sun } from "lucide-react";

const items = [
  { to: "/", label: "HOME", end: true },
  { to: "/intro", label: "INTRO" },
  { to: "/works", label: "WORKS" },
  { to: "/archive", label: "ARCHIVE" },
];

/* 선택 메뉴 아래에서 솟는 물방울 모양.
 * 높이 8 = 간격 단계 space-1(8px), 반폭 36 = 메뉴 사이 간격(gap-9, 36px) */
const BUMP_H = 8;
const BUMP_HALF = 36;
/* 1px 선이 흐려지지 않게 픽셀 가운데(0.5)에 긋는다 */
const BASE = 0.5;
/* svg는 nav 맨 아래 1px 줄(h-px)에 있다. svg 기준으로 nav 위쪽 끝은 BOTTOM - nav 높이 */
const BOTTOM = 1;

/** 가운데 x, 높이 h인 솟음. 3차 베지어 두 개로 종 모양을 만든다 */
function bumpCurve(x: number, h: number) {
  const top = BASE - h;
  const half = BUMP_HALF / 2;
  return [
    `C${x - half} ${BASE} ${x - half} ${top} ${x} ${top}`,
    `C${x + half} ${top} ${x + half} ${BASE} ${x + BUMP_HALF} ${BASE}`,
  ].join(" ");
}

/** 바닥선: 왼쪽 끝 → 솟음 → 오른쪽 끝 */
function linePath(x: number, h: number, width: number) {
  return `M0 ${BASE} H${x - BUMP_HALF} ${bumpCurve(x, h)} H${width}`;
}

/** nav 바탕: 바닥선 위쪽만 칠한다. 솟음 안쪽은 비워서 아래 내용이 비쳐 보이게 한다 */
function fillPath(x: number, h: number, width: number, height: number) {
  return `${linePath(x, h, width)} V${BOTTOM - height} H0 Z`;
}

/** 주 메뉴. 두 테마 모두 어두운 면(night) 위에 둔다. */
export function Nav() {
  const [theme, setTheme] = useTheme();
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const linePathRef = useRef<SVGPathElement>(null);
  const fillPathRef = useRef<SVGPathElement>(null);
  const bump = useRef({ x: Number.NaN, h: BUMP_H }); // 솟음의 가운데 x와 높이. x가 NaN이면 아직 안 그림
  const drop = useRef<ReturnType<typeof gsap.timeline> | null>(null); // 진행 중인 솟음 애니메이션

  /** 선택된 메뉴(NavLink가 aria-current="page"를 붙인다)의 가운데 x. 없으면 왼쪽 밖으로 숨긴다 */
  const activeX = () => {
    const nav = navRef.current;
    const link = nav?.querySelector('[aria-current="page"]');
    if (!nav || !link) return -BUMP_HALF;
    const n = nav.getBoundingClientRect();
    const r = link.getBoundingClientRect();
    return r.left + r.width / 2 - n.left;
  };

  const draw = () => {
    const nav = navRef.current;
    if (!nav) return;
    const { x, h } = bump.current;
    linePathRef.current?.setAttribute("d", linePath(x, h, nav.clientWidth));
    fillPathRef.current?.setAttribute("d", fillPath(x, h, nav.clientWidth, nav.clientHeight));
  };

  // 메뉴가 바뀌면 이전 자리는 가라앉고, 새 메뉴 아래에서 물방울이 튀듯 또옥 솟는다
  useGSAP(
    () => {
      const x = activeX();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      drop.current?.kill(); // 빠르게 여러 번 눌러도 이전 애니메이션이 겹치지 않게
      // 첫 화면과 '동작 줄이기' 설정에서는 움직이지 않고 바로 놓는다
      if (Number.isNaN(bump.current.x) || reduce) {
        bump.current.x = x;
        bump.current.h = BUMP_H;
        draw();
        return;
      }
      drop.current = gsap
        .timeline({ onUpdate: draw })
        // 전체 1초(테마 버튼 애니메이션과 같은 길이) 중 가라앉기는 짧게 0.2초, 솟기에 0.8초
        .to(bump.current, { h: 0, duration: 0.2, ease: "power2.in" })
        .set(bump.current, { x })
        // elastic 기본값(1, 0.3): 목표 높이를 넘었다가 몇 번 튀며 멈춘다
        .to(bump.current, { h: BUMP_H, duration: 0.8, ease: "elastic.out(1, 0.3)" });
    },
    { dependencies: [pathname] },
  );

  // 화면 폭이 바뀌거나 웹폰트가 늦게 들어와 메뉴 폭이 바뀌면 솟음 자리를 다시 잡는다
  useEffect(() => {
    const nav = navRef.current;
    const list = nav?.querySelector("ul");
    if (!nav || !list) return;
    const ro = new ResizeObserver(() => {
      // 애니메이션이 끝나기 전이면 끊지 않고 선 길이만 다시 그린다.
      // Home은 스크롤바가 생겨 nav 폭이 바뀌지만, 메뉴는 왼쪽 기준이라 자리가 그대로다.
      // isActive()는 첫 프레임 전(0초)에 false라서, 막 시작한 애니메이션도 잡도록 progress로 본다.
      if (drop.current && drop.current.progress() < 1) {
        draw();
        return;
      }
      bump.current.x = activeX();
      bump.current.h = BUMP_H;
      draw();
    });
    ro.observe(nav);
    ro.observe(list);
    return () => ro.disconnect();
  }, []);

  return (
    <nav
      ref={navRef}
      aria-label="주 메뉴"
      className="sticky top-0 z-30 flex justify-between h-nav-height items-center gap-10 border-night-ink max-tab:bg-night px-page-x text-night-ink max-tab:gap-4 max-tab:border-b"
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-px w-full overflow-visible max-tab:hidden"
      >
        <path ref={fillPathRef} className="fill-night" />
        <path ref={linePathRef} className="fill-none stroke-night-ink" style={{ strokeWidth: "var(--stroke-hair)" }} />
      </svg>
      <ul className="flex gap-9 max-tab:min-w-0 max-tab:gap-4 max-tab:overflow-x-auto">
        {items.map((it) => (
          <li key={it.to}>
            <NavLink
              to={it.to}
              end={it.end}
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center text-nav-item no-underline ${isActive ? "text-nav-current" : ""}`
              }
            >
              {it.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-4">
        <button
          type="button"
          role="switch"
          aria-checked={theme === "black"}
          aria-label="블랙 테마"
          onClick={() => setTheme(theme === "cream" ? "black" : "cream")}
          className="group relative flex size-12 items-center justify-center overflow-hidden max-tab:size-8"
        >
          <span
            className={`absolute flex size-7.5 origin-[50%_200%] items-center justify-center ${theme === "cream" ? "animate-[rise-animation_1s_forwards]" : "animate-[set-animation_1s_forwards]"}`}
          >
            <Sun className="transition duration-500 group-hover:scale-120 group-hover:text-nav-current" />
          </span>
          <span
            className={`absolute flex size-7.5 origin-[50%_200%] items-center justify-center ${theme === "black" ? "animate-[rise-animation_1s_forwards]" : "animate-[set-animation_1s_forwards]"}`}
          >
            <Moon className="transition duration-500 group-hover:scale-120 group-hover:text-nav-current" />
          </span>
        </button>
        <span className="text-nav-item max-tab:hidden">KMIT</span>
      </div>
    </nav>
  );
}
