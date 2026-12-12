import type { Chapter } from "@/lib/chapters";
import { intro } from "@/lib/data";

// The opening frame: the bust fills the middle, so the name and tagline flank
// it and the hint sits under its shoulders.
const Intro = ({ chapter }: { chapter: Chapter }) => (
  <section id={chapter.id} data-chapter={chapter.id} className="relative h-svh">
    <div className="px-gutter absolute inset-0 flex items-center justify-between gap-6 text-[clamp(17px,1.6vw,24px)] tracking-[-0.01em] max-[700px]:items-start max-[700px]:pt-[72px] max-[700px]:text-base">
      <h1 data-reveal>{intro.name}</h1>
      <p
        data-reveal
        className="text-muted-foreground text-right [--reveal-delay:0.12s]"
      >
        Full-stack developer
      </p>
    </div>
    {/* The bust's shoulders pass behind the hint, so it carries its own backdrop. */}
    <p
      data-reveal
      className="absolute inset-x-0 bottom-[22px] flex justify-center [--reveal-delay:0.5s] max-[700px]:bottom-[60px]"
    >
      <span className="bg-background/70 text-foreground/70 rounded-full px-4 py-2 font-mono text-[11px] tracking-[0.12em] whitespace-nowrap uppercase backdrop-blur-sm">
        Move the light
      </span>
    </p>
  </section>
);
export default Intro;
