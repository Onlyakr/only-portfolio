"use client";

import { useTheme } from "next-themes";

// An eye: open by day, shut by night. CSS picks the state, so the server does not need to know the theme.
const ThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      aria-label="Switch between light and dark"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="-m-2 grid size-11 cursor-pointer place-items-center transition-transform duration-100 active:scale-90"
    >
      <svg
        aria-hidden
        viewBox="0 0 28 28"
        className="size-7 fill-none stroke-current stroke-[1.8] [stroke-linecap:round]"
      >
        <g className="origin-center transition-[scale,opacity] duration-150 ease-out dark:scale-y-5 dark:opacity-0">
          <path d="M3 14C7 7.5 21 7.5 25 14C21 20.5 7 20.5 3 14Z" />
          <circle
            cx="14"
            cy="14"
            r="3.1"
            className="fill-current stroke-none"
          />
        </g>
        <path
          d="M3 13C7 19.5 21 19.5 25 13"
          className="opacity-0 transition-opacity delay-75 duration-75 dark:opacity-100"
        />
      </svg>
    </button>
  );
};
export default ThemeToggle;
