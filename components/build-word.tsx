"use client";

import { useRef } from "react";

// How each letter lies on the floor: how far it slides, in em, and how far it tips, in degrees.
const LETTERS = [
  { letter: "b", slide: -0.3, tilt: -38 },
  { letter: "u", slide: -0.12, tilt: 64 },
  { letter: "i", slide: 0.16, tilt: -82 },
  { letter: "l", slide: 0.36, tilt: 28 },
  { letter: "d", slide: 0.56, tilt: -56 },
];

// Milliseconds. The letters lie still until REST, then go back up one STEP apart.
const FALL = 380;
const BOUNCE = 180;
const REST = 1050;
const STEP = 190;
const RISE = 420;
const TOTAL = REST + STEP * (LETTERS.length - 1) + RISE;

/** Press the word and it falls apart, lies on the floor, and is built again. */
const BuildWord = () => {
  const button = useRef<HTMLButtonElement>(null);

  const rebuild = () => {
    const letters = [...(button.current?.children ?? [])];
    const isMoving = letters.some((letter) => letter.getAnimations().length);
    if (isMoving || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;

    letters.forEach((letter, index) => {
      const { slide, tilt } = LETTERS[index];
      const falls = index * 35;
      const lands = falls + FALL;
      const rises = REST + index * STEP;
      const floor = `translate(${slide}em, 0.98em) rotate(${tilt}deg)`;
      const at = (ms: number) => ms / TOTAL;

      letter.animate(
        [
          { transform: "none", offset: 0 },
          {
            transform: "none",
            offset: at(falls),
            easing: "cubic-bezier(.55,0,.9,.5)",
          },
          {
            transform: floor,
            offset: at(lands),
            easing: "cubic-bezier(.2,.6,.4,1)",
          },
          {
            transform: `translate(${slide}em, 0.84em) rotate(${tilt * 0.8}deg)`,
            offset: at(lands + BOUNCE / 2),
            easing: "cubic-bezier(.6,0,.8,.4)",
          },
          { transform: floor, offset: at(lands + BOUNCE) },
          {
            transform: floor,
            offset: at(rises),
            easing: "cubic-bezier(.3,0,.1,1)",
          },
          {
            transform: "translateY(-0.07em)",
            offset: at(rises + RISE * 0.72),
          },
          { transform: "none", offset: at(rises + RISE) },
          { transform: "none", offset: 1 },
        ],
        { duration: TOTAL },
      );
    });
  };

  return (
    <button
      ref={button}
      type="button"
      aria-label="build"
      onClick={rebuild}
      className="relative z-10 inline-block cursor-pointer whitespace-nowrap"
    >
      {LETTERS.map(({ letter }) => (
        <span key={letter} aria-hidden className="inline-block">
          {letter}
        </span>
      ))}
    </button>
  );
};
export default BuildWord;
