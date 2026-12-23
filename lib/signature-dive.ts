import { signaturePaths } from "./signature";

// The widest circle that fits the opening inside the A, in signature units. The camera goes through it.
const EYE = { x: 1333, y: 603, radius: 55 };
const VIEW = { x: 300, y: 270, width: 2400 };
const DURATION = 800;

// The outline of that opening is the second contour of the first path.
const openingPath = `M${signaturePaths[0].split("M")[2]}`;

/**
 * Covers the window with paper, signed exactly where `signature` is, then flies through the A into the page.
 * It draws on a canvas, because scaling the SVG itself blurs or drops frames at this size.
 * `onEnd` runs when it is through. The returned function cancels it, and then `onEnd` does not run.
 */
export const diveThrough = (signature: SVGSVGElement, onEnd: () => void) => {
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

  const box = signature.getBoundingClientRect();
  const startScale = box.width / VIEW.width;
  // Close enough for the opening to reach past the corners of the window.
  const endScale = Math.hypot(width, height) / 2 / EYE.radius;
  const start = {
    x: box.left + (EYE.x - VIEW.x) * startScale,
    y: box.top + (EYE.y - VIEW.y) * startScale,
  };
  const ink = getComputedStyle(signature).color;
  const paper = getComputedStyle(document.body).backgroundColor;
  const paths = signaturePaths.map((d) => new Path2D(d));
  const opening = new Path2D(openingPath);

  const draw = (t: number) => {
    // It only speeds up: the pen lifts, and the camera falls in.
    const progress = t ** 2;
    // A constant ratio per step reads as a steady speed; a constant difference does not.
    const scale = ratio * startScale * (endScale / startScale) ** progress;
    const x = start.x + (width / 2 - start.x) * progress;
    const y = start.y + (height / 2 - start.y) * progress;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = "copy";
    context.fillStyle = paper;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.setTransform(
      scale,
      0,
      0,
      scale,
      ratio * x - EYE.x * scale,
      ratio * y - EYE.y * scale,
    );
    // The paper inside the A clears first, and the page shows through.
    context.globalCompositeOperation = "destination-out";
    context.globalAlpha = Math.min(1, t / 0.4);
    context.fill(opening);

    context.globalCompositeOperation = "source-over";
    context.globalAlpha = 1;
    context.fillStyle = ink;
    for (const path of paths) context.fill(path, "evenodd");
  };

  let started: number | undefined;
  const step = (now: number) => {
    started ??= now;
    const t = (now - started) / DURATION;
    if (t < 1) {
      draw(t);
      frame = requestAnimationFrame(step);
    } else {
      canvas.remove();
      onEnd();
    }
  };

  // The first frame matches the signed paper, so taking over from it does not show.
  draw(0);
  document.body.append(canvas);
  let frame = requestAnimationFrame(step);

  return () => {
    cancelAnimationFrame(frame);
    canvas.remove();
  };
};
