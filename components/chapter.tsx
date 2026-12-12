import {
  type Chapter as ChapterRow,
  chapterNumber,
  contentSide,
} from "@/lib/chapters";
import { cn } from "@/lib/utils";

type Side = ReturnType<typeof contentSide>;

// The content takes the half of the page the bust leaves free. Below md the
// bust sits behind every chapter, so all of them run full width.
const column: Record<Side, string> = {
  left: "md:w-[46%] md:pl-gutter",
  right: "md:ml-auto md:w-[46%] md:pr-gutter",
  full: "mx-auto max-w-5xl md:px-gutter",
};

const measure: Record<Side, string> = {
  left: "max-w-[30rem]",
  right: "max-w-[30rem] md:ml-auto",
  full: "",
};

const Chapter = ({
  chapter,
  index,
  children,
}: {
  chapter: ChapterRow;
  index: number;
  children: React.ReactNode;
}) => {
  const side = contentSide(chapter.formation);

  return (
    <section
      id={chapter.id}
      data-chapter={chapter.id}
      className="flex min-h-svh items-center px-5 py-24 md:px-0"
    >
      <div className={cn("w-full", column[side])}>
        <div className={measure[side]}>
          <h2 className="mb-8 font-mono text-[11px] tracking-[0.12em] uppercase opacity-50">
            {chapterNumber(index)} / {chapter.label}
          </h2>
          {children}
        </div>
      </div>
    </section>
  );
};
export default Chapter;
