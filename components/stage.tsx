"use client";

import { useEffect, useRef, useState } from "react";

import { DOT_COUNT, RING } from "@/lib/stage/constants";
import { cn } from "@/lib/utils";

type Loader =
  | { state: "loading"; progress: number }
  | { state: "leaving" }
  | { state: "gone" };

// Clockwise from 12 o'clock, in the same order the dots later leave the ring.
const RING_DOTS = Array.from({ length: RING.dots }, (_, i) => {
  const angle = (i / RING.dots) * Math.PI * 2 - Math.PI / 2;
  return {
    cx: Math.round(RING.radius * Math.cos(angle) * 100) / 100,
    cy: Math.round(RING.radius * Math.sin(angle) * 100) / 100,
  };
});

const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.7 0 0 0 -0.6'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>",
)}")`;

// The point cloud behind the page. three loads on demand, so it stays out of
// the initial bundle.
const Stage = () => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [loader, setLoader] = useState<Loader>({
    state: "loading",
    progress: 0,
  });

  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // The page text waits for "ready", so every path must end here.
    const reveal = (next: Loader) => {
      document.documentElement.dataset.phase = "ready";
      setLoader(next);
    };
    const fail = (error: unknown) => {
      console.warn("The point cloud could not start.", error);
      reveal({ state: "gone" });
    };

    let stage: { dispose(): void } | undefined;
    let cancelled = false;
    import("@/lib/stage/engine")
      .then(({ createStage }) => {
        if (cancelled) return;
        stage = createStage(container, {
          reducedMotion,
          onProgress: (progress) => setLoader({ state: "loading", progress }),
          onReady: () => reveal({ state: reducedMotion ? "gone" : "leaving" }),
          onFail: fail,
        });
      })
      .catch(fail);

    return () => {
      cancelled = true;
      stage?.dispose();
    };
  }, []);

  const progress = loader.state === "loading" ? loader.progress : 1;
  const percent = Math.round(progress * 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-0">
      <div ref={canvasRef} className="absolute inset-0" />
      <div
        aria-hidden
        className="absolute inset-0 opacity-5 invert"
        style={{ backgroundImage: GRAIN }}
      />
      {loader.state !== "gone" && (
        <div
          role="progressbar"
          aria-label="Loading the dots"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          onTransitionEnd={(event) => {
            if (event.target === event.currentTarget) {
              setLoader({ state: "gone" });
            }
          }}
          className={cn(
            "text-foreground absolute inset-0 transition-opacity delay-150 duration-500 motion-reduce:transition-none",
            loader.state === "leaving" && "opacity-0",
          )}
        >
          <svg
            aria-hidden
            viewBox="-110 -110 220 220"
            className="absolute top-1/2 left-1/2 size-[220px] -translate-x-1/2 -translate-y-1/2 overflow-visible"
          >
            {RING_DOTS.map(({ cx, cy }, i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={1.6}
                data-on={i / RING.dots < progress || undefined}
                className="fill-foreground/18 data-on:fill-foreground transition-[fill,r] duration-250 data-on:[r:2.2px] motion-reduce:transition-none"
              />
            ))}
          </svg>
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[60%] font-mono text-[34px] tracking-[0.02em] tabular-nums">
            {String(percent).padStart(3, "0")}
          </span>
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-[26px] font-mono text-[11px] tracking-[0.12em] uppercase opacity-50">
            {DOT_COUNT.toLocaleString("en-US")} dots
          </span>
        </div>
      )}
    </div>
  );
};
export default Stage;
