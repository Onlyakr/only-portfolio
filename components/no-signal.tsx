"use client";

import { useEffect, useRef, useState } from "react";

const IDLE = 60_000; // long enough to read any section without touching anything
const COLORS = ["#f2e600", "#00e5e8", "#14d92c", "#f03bea", "#ff4a3d", "#fff"];
const SPEED = { x: 210, y: 165 }; // px per second
const INPUTS = [
  "pointermove",
  "pointerdown",
  "keydown",
  "wheel",
  "scroll",
  "touchstart",
] as const;

/** A lost TV signal, bouncing until someone comes back. It never shows under reduced motion. */
const NoSignal = () => {
  const [isIdle, setIsIdle] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // Input inside the live preview does not reach this page, so it looks idle while it is in use.
        const isInPreview = document.activeElement?.tagName === "IFRAME";
        if (reducedMotion.matches || document.hidden || isInPreview) wait();
        else setIsIdle(true);
      }, IDLE);
    };
    const wake = () => {
      setIsIdle(false);
      wait();
    };
    INPUTS.forEach((type) => addEventListener(type, wake, { passive: true }));
    wait();
    return () => {
      clearTimeout(timer);
      INPUTS.forEach((type) => removeEventListener(type, wake));
    };
  }, []);

  useEffect(() => {
    const element = box.current;
    if (!isIdle || !element) return;

    const position = { x: innerWidth * 0.2, y: innerHeight * 0.3 };
    const speed = { ...SPEED };
    let color = 0;
    let last = performance.now();
    let frame = requestAnimationFrame(function move(now) {
      const seconds = Math.min(0.05, (now - last) / 1000);
      last = now;
      const limit = {
        x: innerWidth - element.offsetWidth,
        y: innerHeight - element.offsetHeight,
      };
      for (const axis of ["x", "y"] as const) {
        const next = position[axis] + speed[axis] * seconds;
        position[axis] = Math.max(0, Math.min(limit[axis], next));
        if (next !== position[axis]) {
          speed[axis] *= -1;
          color = (color + 1) % COLORS.length;
        }
      }
      element.style.background = COLORS[color];
      element.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
      frame = requestAnimationFrame(move);
    });
    return () => cancelAnimationFrame(frame);
  }, [isIdle]);

  if (!isIdle) return null;
  return (
    <div aria-hidden className="fixed inset-0 z-50 cursor-none bg-black">
      <div
        ref={box}
        className="flex aspect-video w-[min(25rem,66vw)] flex-col items-center justify-center gap-1.5 text-black"
      >
        <b className="text-[clamp(1.625rem,3.2vw,2.625rem)] leading-none font-semibold tracking-tight">
          No signal
        </b>
        <span className="text-[0.9375rem]">Akrawin is still available</span>
      </div>
    </div>
  );
};
export default NoSignal;
