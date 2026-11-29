import { NavLink } from "react-router";
import { useTheme } from "../../hooks/useTheme";
import { Moon, Sun } from "lucide-react";

const items = [
  { to: "/", label: "HOME", end: true },
  { to: "/intro", label: "INTRO" },
  { to: "/works", label: "WORKS" },
  { to: "/archive", label: "ARCHIVE" },
];

/** 주 메뉴. 두 테마 모두 어두운 면(night) 위에 둔다. */
export function Nav() {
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
        <button
          type="button"
          role="switch"
          aria-checked={theme === "black"}
          aria-label="블랙 테마"
          onClick={() => setTheme(theme === "cream" ? "black" : "cream")}
          className="group relative flex size-12 items-center justify-center overflow-hidden"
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
