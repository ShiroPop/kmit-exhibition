import { NavLink } from "react-router";
import { useTheme } from "../../hooks/useTheme";

const items = [
  { to: "/", label: "HOME", end: true },
  { to: "/intro", label: "INTRO" },
  { to: "/works", label: "WORKS" },
  { to: "/archive", label: "ARCHIVE" },
];

/** 주 메뉴. 두 테마 모두 어두운 면(night) 위에 둔다. */
export function Nav() {
  const btn =
    "min-h-8 border border-night-ink px-3 text-nav-item text-night-ink aria-pressed:bg-night-ink aria-pressed:text-night";

  const [theme, setTheme] = useTheme();

  return (
    <nav
      aria-label="주 메뉴"
      className="sticky top-0 z-30 flex justify-between h-nav-height items-center gap-10 border-b border-night-ink/25 bg-night px-page-x text-night-ink max-tab:gap-5"
    >
      <ul className="flex gap-9 max-tab:gap-4.5">
        {items.map((it) => (
          <li key={it.to}>
            <NavLink
              to={it.to}
              end={it.end}
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center text-nav-item no-underline ${isActive ? "nav-arc text-nav-current" : ""}`
              }
            >
              {it.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-4">
        <div className="flex gap-2 max-tab:hidden">
          <button type="button" className={btn} aria-pressed={theme === "cream"} onClick={() => setTheme("cream")}>
            크림
          </button>
          <button type="button" className={btn} aria-pressed={theme === "black"} onClick={() => setTheme("black")}>
            블랙
          </button>
        </div>
        <span className="text-nav-item">
          KMIT
        </span>
      </div>
    </nav>
  );
}
