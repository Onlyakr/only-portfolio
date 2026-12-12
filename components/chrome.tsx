import Link from "next/link";

import ChapterNav from "@/components/chapter-nav";
import { ChatToggle } from "@/components/chat-widget";

// The page frame floats over the dots, so only its controls take the pointer.
const Chrome = () => (
  <header className="px-gutter pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 pt-4">
    <Link
      href="/"
      data-reveal
      className="pointer-events-auto font-serif text-[26px] leading-none underline-offset-4 [--reveal-opacity:0.9] hover:underline hover:[--reveal-opacity:1] focus-visible:underline focus-visible:[--reveal-opacity:1]"
    >
      Akrawin.
    </Link>
    <div data-reveal className="flex items-center md:gap-3">
      <ChapterNav />
      <div className="pointer-events-auto">
        <ChatToggle />
      </div>
    </div>
  </header>
);
export default Chrome;
