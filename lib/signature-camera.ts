import { signaturePaths } from "./signature";

// The middle of the triangle inside the A, in signature units. The camera starts here.
const EYE = { x: 1345, y: 585 };
const VIEW = { x: 300, y: 270, width: 2400 };
const DURATION = 900;
const START_ZOOM = 40;

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

/**
 * Pulls back from inside the A until the ink lands exactly on `target`.
 * It draws on a canvas, because scaling the SVG itself blurs or drops frames at 40 times its size.
 * Returns a function that ends it early. `onEnd` runs once, however it ends.
 */
export const pullBack = (target: SVGSVGElement, onEnd: () => void) => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    onEnd();
    return () => {};
  }

  const ratio = Math.min(devicePixelRatio, 2);
  const { innerWidth: width, innerHeight: height } = window;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.ariaHidden = "true";
  canvas.className = "pointer-events-none fixed inset-0 z-50 size-full";
  document.body.append(canvas);

  const box = target.getBoundingClientRect();
  const unit = box.width / VIEW.width;
  const landing = {
    x: box.left + (EYE.x - VIEW.x) * unit,
    y: box.top + (EYE.y - VIEW.y) * unit,
  };
  const ink = getComputedStyle(target).color;
  const paths = signaturePaths.map((d) => new Path2D(d));

  let frame = 0;
  let started: number | undefined;
  let ended = false;

  const end = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    canvas.remove();
    onEnd();
  };

  const draw = (now: number) => {
    started ??= now;
    const t = Math.min(1, (now - started) / DURATION);
    const progress = easeInOut(t);
    // A constant ratio per step reads as a steady speed; a constant difference does not.
    const zoom = START_ZOOM ** (1 - progress);
    const scale = ratio * unit * zoom;
    const x = width / 2 + (landing.x - width / 2) * progress;
    const y = height / 2 + (landing.y - height / 2) * progress;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(
      scale,
      0,
      0,
      scale,
      ratio * x - EYE.x * scale,
      ratio * y - EYE.y * scale,
    );
    context.fillStyle = ink;
    for (const path of paths) context.fill(path, "evenodd");

    if (t < 1) frame = requestAnimationFrame(draw);
    else end();
  };

  frame = requestAnimationFrame(draw);
  return end;
};
