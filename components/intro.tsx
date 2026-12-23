"use client";

import { useEffect, useRef } from "react";

import { SignedMark } from "@/components/signature";
import { diveThrough } from "@/lib/signature-dive";

const INPUTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

/**
 * Blank paper, signed in the middle, then a dive through the A into the page.
 * `data-intro` on <html> shows the paper before the first paint (see intro-script.ts), and CSS does the signing.
 */
const Intro = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const paper = ref.current;
    const signature = paper?.querySelector("svg");
    if (!paper || !signature || root.dataset.intro !== "play") return;

    const inputs = new AbortController();
    const removePaper = () => delete root.dataset.intro;
    const finish = () => {
      removePaper();
      inputs.abort();
    };
    // This script came so late that the page has already shown itself.
    if (getComputedStyle(paper).visibility === "hidden") return finish();

    let cancelDive = () => {};
    const strokes = signature.getAnimations({ subtree: true });
    Promise.all(strokes.map(({ finished }) => finished)).then(
      () => {
        if (inputs.signal.aborted) return;
        cancelDive = diveThrough(signature, finish);
        removePaper();
      },
      // The strokes were removed, so there is nothing left to wait for.
      () => {},
    );

    const skip = () => {
      cancelDive();
      finish();
    };
    INPUTS.forEach((type) =>
      addEventListener(type, skip, { passive: true, signal: inputs.signal }),
    );
    // Not `skip`: Strict Mode runs this effect twice in dev, and the second run still has to play.
    return () => {
      cancelDive();
      inputs.abort();
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className="intro fixed inset-0 z-50 place-items-center bg-paper"
    >
      <SignedMark className="aspect-2400/890 w-[min(82vw,120svh,60rem)]" />
    </div>
  );
};
export default Intro;
