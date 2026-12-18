"use client";

import { useEffect } from "react";

const GESTURE_GAP = 130; // ms of quiet that ends a wheel gesture
const MIN_PUSH = 24; // px of wheel travel that counts as meaning to move

/**
 * Locks the page to one section at a time.
 *
 * `data-snap` on <html> picks the CSS scroll snapping: "mandatory" when every section fits the window,
 * "proximity" when one is taller, so its lower part can still be reached.
 *
 * With a wheel, CSS alone springs back after a small push. So one gesture moves one section here, and the
 * momentum that follows it is ignored until it ends or a clearly stronger push arrives.
 */
const SectionLock = () => {
  useEffect(() => {
    const root = document.documentElement;
    const sections = [
      ...document.querySelectorAll<HTMLElement>("main > section"),
    ];
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

    const measure = () => {
      const fits = sections.every((s) => s.offsetHeight <= innerHeight + 1);
      root.dataset.snap = fits ? "mandatory" : "proximity";
    };
    const resize = new ResizeObserver(measure);
    sections.forEach((section) => resize.observe(section));
    addEventListener("resize", measure);

    let moved = false;
    let movedAt = 0;
    let lastPush = 0;
    let travel = 0;
    let gestureEnd: ReturnType<typeof setTimeout>;

    const onWheel = (event: WheelEvent) => {
      if (
        event.ctrlKey ||
        event.shiftKey ||
        !event.cancelable ||
        reducedMotion.matches ||
        root.dataset.snap !== "mandatory"
      )
        return;
      event.preventDefault();

      clearTimeout(gestureEnd);
      gestureEnd = setTimeout(() => {
        moved = false;
        lastPush = travel = 0;
      }, GESTURE_GAP);

      const push = Math.abs(event.deltaY);
      const isNewPush =
        performance.now() - movedAt > 450 &&
        push > lastPush * 1.6 &&
        push > MIN_PUSH;
      lastPush = push;
      if (moved && !isNewPush) return;
      if (moved) {
        moved = false;
        travel = 0;
      }

      travel += event.deltaY;
      if (Math.abs(travel) < MIN_PUSH) return;

      const distance = (section: HTMLElement) =>
        Math.abs(section.getBoundingClientRect().top);
      const current = sections.reduce((nearest, section) =>
        distance(section) < distance(nearest) ? section : nearest,
      );
      sections[sections.indexOf(current) + Math.sign(travel)]?.scrollIntoView();
      moved = true;
      movedAt = performance.now();
      travel = 0;
    };
    addEventListener("wheel", onWheel, { passive: false });

    return () => {
      resize.disconnect();
      removeEventListener("resize", measure);
      removeEventListener("wheel", onWheel);
      clearTimeout(gestureEnd);
      delete root.dataset.snap;
    };
  }, []);

  return null;
};
export default SectionLock;
