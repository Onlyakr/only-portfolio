"use client";

import { useEffect, useState } from "react";

import { SignedMark } from "@/components/signature";
import ThemeToggle from "@/components/theme-toggle";
import { person, sections } from "@/lib/data";
import { cn } from "@/lib/utils";

/** The section crossing the middle of the window. */
const useCurrentSection = () => {
  const [current, setCurrent] = useState("hero");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find(({ isIntersecting }) => isIntersecting);
        if (entry) setCurrent(entry.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    document
      .querySelectorAll("main > section")
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return current;
};

// A bar across the top on small windows, and a rail down the left side on wide ones.
const SiteHeader = () => {
  const current = useCurrentSection();
  // The hero is already signed, so the small signature waits until it is out of sight.
  const isSigned = current !== "hero";

  return (
    <header className="fixed inset-x-0 top-0 z-20 grid h-(--bar) grid-cols-[1fr_auto_auto] items-center gap-[clamp(0.5rem,4.5vw,1.125rem)] bg-paper px-(--gutter) side:inset-y-0 side:right-auto side:flex side:h-auto side:w-(--rail) side:flex-col side:items-start side:gap-0 side:py-8.5 side:pr-0">
      <div className="grid items-center side:leading-[1.4]">
        <a
          href="#hero"
          aria-label={`${person.name}, back to top`}
          className={cn(
            "col-start-1 row-start-1 py-2 text-[clamp(0.8125rem,4vw,1rem)] font-semibold sm:text-base side:py-0",
            isSigned && "max-side:opacity-0",
          )}
        >
          Akrawin<span className="max-sm:hidden"> Datchanee</span>
        </a>
        <span className="text-soft max-side:hidden">{person.role}</span>
        <SignedMark
          className={cn(
            "pointer-events-none col-start-1 row-start-1 w-12 min-[22rem]:w-15.5 sm:w-24 side:hidden",
            isSigned ? "signing" : "opacity-0",
          )}
        />
      </div>

      <nav aria-label="Sections" className="side:mt-[6svh]">
        <ul className="flex gap-[clamp(0.5rem,3vw,0.75rem)] sm:gap-5.5 side:flex-col side:gap-0.5">
          {sections.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={current === id ? "true" : undefined}
                className="group relative block py-2.5 text-[clamp(0.8125rem,4vw,0.9375rem)] text-soft hover:text-ink aria-[current]:font-semibold aria-[current]:text-ink sm:text-base side:py-1.5 side:text-base"
              >
                <span
                  aria-hidden
                  className="absolute bottom-1 left-0 h-[3px] w-full origin-left scale-x-0 bg-current transition-transform duration-200 ease-out group-aria-[current]:scale-x-100 side:inset-y-0 side:my-auto side:w-5"
                />
                {/* The hidden bold copy holds the width, so nothing shifts when the weight changes. */}
                <span className="grid side:transition-transform side:duration-200 side:ease-out side:group-aria-[current]:translate-x-7.5">
                  <span className="col-start-1 row-start-1">{label}</span>
                  <span
                    aria-hidden
                    className="invisible col-start-1 row-start-1 font-semibold"
                  >
                    {label}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="-ml-1 max-side:hidden side:mt-auto side:mb-6.5">
        <SignedMark
          className={cn("w-33", isSigned ? "signing" : "opacity-0")}
        />
      </div>
      <ThemeToggle />
    </header>
  );
};
export default SiteHeader;
