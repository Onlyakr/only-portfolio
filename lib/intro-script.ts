// Runs in <head>, before the first paint, so the page never shows and then gets covered.
// It plays once per visit, and only for someone who lands on the hero and allows motion.
export const introScript = `try{if(!location.hash&&!sessionStorage.getItem("intro")&&!matchMedia("(prefers-reduced-motion:reduce)").matches){document.documentElement.dataset.intro="play";sessionStorage.setItem("intro","done")}}catch{}`;
