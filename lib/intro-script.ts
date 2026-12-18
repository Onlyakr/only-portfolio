// Runs in <head>, before the first paint, so the signature never shows and then jumps.
// It plays once per visit, and only for someone who lands on the hero and allows motion.
// Keep this out of "use client" files: the layout would get a reference to load instead of the text.
export const introScript = `try{if(!location.hash&&!sessionStorage.getItem("intro")&&!matchMedia("(prefers-reduced-motion:reduce)").matches)document.documentElement.dataset.intro="play"}catch{}`;
