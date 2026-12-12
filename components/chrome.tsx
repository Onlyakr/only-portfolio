import Link from "next/link";

// The page frame floats over the dots, so only its controls take the pointer.
const Chrome = () => (
  <header className="px-gutter pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center pt-5">
    <Link
      href="/"
      data-reveal
      className="pointer-events-auto font-serif text-[26px] leading-none underline-offset-4 [--reveal-opacity:0.9] hover:underline hover:[--reveal-opacity:1] focus-visible:underline focus-visible:[--reveal-opacity:1]"
    >
      Akrawin.
    </Link>
  </header>
);
export default Chrome;
