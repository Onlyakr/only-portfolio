"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type Props = {
  isShown: boolean;
  frame: string;
};

/** Plays only while it can be seen, and never by itself under reduced motion. */
const PreviewVideo = ({ isShown, frame }: Props) => {
  const video = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  // What the visitor last asked for, which wins over playing on sight.
  const choice = useRef<"play" | "pause">(undefined);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const wanted = choice.current ?? (isCalm ? "pause" : "play");
        // Rejects when the browser blocks playback; the button then still reads "Play".
        if (entry.isIntersecting && wanted === "play")
          element.play().catch(() => {});
        else element.pause();
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    choice.current = isPlaying ? "pause" : "play";
    if (isPlaying) video.current?.pause();
    else video.current?.play().catch(() => {});
  };

  return (
    <div className={cn(frame, !isShown && "hidden")}>
      <video
        ref={video}
        src="/tarsomnia.mp4"
        poster="/tarsomnia-poster.webp"
        width={1600}
        height={1000}
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        aria-label="Flipping the switch on the website wakes the tarsier, and flipping it back lets it sleep"
        className="my-auto aspect-8/5 h-auto max-h-full w-auto max-w-full rounded-[clamp(0.5rem,1vw,0.875rem)] object-cover"
      />
      <button
        type="button"
        aria-label={isPlaying ? "Pause video" : "Play video"}
        onClick={toggle}
        className="absolute -right-1.5 -bottom-11.5 grid size-11 cursor-pointer place-items-center rounded-full bg-surface sm:-right-2.5 sm:-bottom-3"
      >
        <svg aria-hidden viewBox="0 0 18 18" className="size-4 fill-current">
          <path
            d={
              isPlaying
                ? "M4 3h3.6v12H4zM10.4 3H14v12h-3.6z"
                : "M4.5 2.5v13l11-6.5z"
            }
          />
        </svg>
      </button>
    </div>
  );
};
export default PreviewVideo;
