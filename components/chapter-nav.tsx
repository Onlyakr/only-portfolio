"use client";

import { useEffect, useState } from "react";

import { chapterNumber, chapters, readChapterProgress } from "@/lib/chapters";
import { cn } from "@/lib/utils";

const ChapterNav = () => {
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setActive(Math.round(readChapterProgress()));
      });
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <nav aria-label="Chapters">
      <ol className="flex items-center gap-1 font-mono text-[11px] tracking-[0.12em] uppercase md:gap-5">
        {chapters.map((chapter, index) => {
          const current = index === active;
          return (
            <li key={chapter.id}>
              <a
                href={`#${chapter.id}`}
                aria-current={current ? "location" : undefined}
                className={cn(
                  "pointer-events-auto flex gap-[1ch] py-1 underline-offset-4 transition-opacity duration-300 hover:opacity-100 focus-visible:underline focus-visible:opacity-100 motion-reduce:transition-none md:p-1",
                  current ? "opacity-100" : "opacity-45",
                )}
              >
                {chapterNumber(index)}
                {/* Below md only the active item has room for its label. */}
                <span className={cn(!current && "sr-only md:not-sr-only")}>
                  {chapter.label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
export default ChapterNav;
