// What the dots do while a chapter is on screen.
export type Formation = {
  // Bust centre as a fraction of the view width: -0.5 is the left edge, 0.5 the right.
  shift: number;
  // 0 is the assembled bust, 1 is every dot dispersed into the room.
  scatter: number;
  // Brightness multiplier, 0 to 1.
  dim: number;
};

export type Chapter = {
  id: string;
  label: string;
  formation: Formation;
};

// One row per chapter, in scroll order. The page renders a section per row,
// the index nav lists them, and the stage moves the dots between formations.
export const chapters = [
  { id: "intro", label: "Intro", formation: { shift: 0, scatter: 0, dim: 1 } },
  {
    id: "about",
    label: "About",
    formation: { shift: 0.24, scatter: 0, dim: 0.9 },
  },
  {
    id: "experience",
    label: "Experience",
    formation: { shift: -0.24, scatter: 0, dim: 0.9 },
  },
  {
    id: "projects",
    label: "Projects",
    formation: { shift: 0, scatter: 1, dim: 0.55 },
  },
  {
    id: "stack",
    label: "Stack",
    formation: { shift: 0.24, scatter: 0, dim: 0.9 },
  },
  {
    id: "contact",
    label: "Contact",
    formation: { shift: -0.24, scatter: 0, dim: 0.8 },
  },
] as const satisfies readonly Chapter[];

export type ChapterId = (typeof chapters)[number]["id"];

export const chapterNumber = (index: number) =>
  String(index + 1).padStart(2, "0");

// The content takes the side the bust leaves free.
export const contentSide = (formation: Formation) =>
  formation.shift > 0 ? "left" : formation.shift < 0 ? "right" : "full";

// Continuous chapter index read from the DOM: 0 while the first
// `[data-chapter]` section holds the screen, 1.5 halfway into the third.
// A chapter hands over while the next section's top edge travels from 80% to
// 20% of the viewport height, so a formation holds for most of its section.
export const readChapterProgress = () => {
  const sections = document.querySelectorAll<HTMLElement>("[data-chapter]");
  const height = window.innerHeight;
  let progress = 0;
  for (let i = 1; i < sections.length; i++) {
    const top = sections[i].getBoundingClientRect().top;
    progress += Math.min(1, Math.max(0, (height * 0.8 - top) / (height * 0.6)));
  }
  return progress;
};

export const formationAt = (progress: number): Formation => {
  const last = chapters.length - 1;
  const clamped = Math.min(last, Math.max(0, progress));
  const from = chapters[Math.floor(clamped)].formation;
  const to = chapters[Math.min(last, Math.floor(clamped) + 1)].formation;
  const t = clamped - Math.floor(clamped);
  return {
    shift: from.shift + (to.shift - from.shift) * t,
    scatter: from.scatter + (to.scatter - from.scatter) * t,
    dim: from.dim + (to.dim - from.dim) * t,
  };
};
