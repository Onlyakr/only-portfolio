"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";

import appAsleep from "@/assets/tarsomnia/app-asleep.webp";
import appAwake from "@/assets/tarsomnia/app-awake.webp";
import phoneDay from "@/assets/tarsomnia/phone-day.webp";
import phoneEnd from "@/assets/tarsomnia/phone-end.webp";
import phoneNight from "@/assets/tarsomnia/phone-night.webp";
import PreviewVideo from "@/components/preview-video";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { project } from "@/lib/data";

type Picture = { image: StaticImageData; alt: string };

const pictures: Record<"app" | "phone", Picture[]> = {
  app: [
    {
      image: appAsleep,
      alt: "The Mac app switched off, with the tarsier asleep",
    },
    {
      image: appAwake,
      alt: "The Mac app switched on, with the tarsier wide awake",
    },
  ],
  phone: [
    { image: phoneDay, alt: "The website on a phone by day" },
    { image: phoneNight, alt: "The website on a phone by night" },
    { image: phoneEnd, alt: "The end of the website on a phone" },
  ],
};

const frame =
  "absolute inset-x-3 top-3 bottom-13 flex justify-center gap-[clamp(0.75rem,2.4vw,2.25rem)] data-[state=inactive]:hidden sm:inset-x-4 sm:inset-y-[clamp(1rem,3.6svh,2.5rem)]";

const ProjectViews = () => {
  const [view, setView] = useState("website");
  const [isLive, setIsLive] = useState(false);
  const [isNear, setIsNear] = useState(false);
  const surface = useRef<HTMLDivElement>(null);

  // The hidden pictures load once the section is reached, so a tab opens with its pictures ready.
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setIsNear(true);
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Tabs value={view} onValueChange={setView} className="contents">
      <div className="mt-auto flex items-baseline justify-between gap-5 pt-5 sm:mt-[clamp(0.875rem,2.4svh,1.625rem)] sm:pt-0">
        <TabsList aria-label={`${project.name} views`}>
          <TabsTrigger value="website">Website</TabsTrigger>
          <TabsTrigger value="app">Mac app</TabsTrigger>
          <TabsTrigger value="phone">Phone</TabsTrigger>
        </TabsList>
        <div className="flex gap-6">
          {/* A live 3D page is too heavy to start by itself, and too heavy for a phone at all. */}
          <button
            type="button"
            onClick={() => {
              setIsLive(view !== "website" || !isLive);
              setView("website");
            }}
            className="cursor-pointer link max-sm:hidden"
          >
            {isLive && view === "website" ? "Stop live site" : "Try it live"}
          </button>
          <a
            href={project.href}
            target="_blank"
            rel="noreferrer"
            className="link"
          >
            Open website
          </a>
        </div>
      </div>

      <div
        ref={surface}
        className="relative mt-3 h-[calc(55vw+4rem)] bg-surface sm:h-auto sm:min-h-85 sm:flex-1 side:min-h-55"
      >
        <TabsContent
          value="website"
          forceMount
          className="data-[state=inactive]:hidden"
        >
          {isLive ? (
            <iframe
              src={`${project.href}/?language=en`}
              title={`${project.name} website, live`}
              sandbox="allow-scripts allow-same-origin allow-popups allow-downloads"
              className="absolute inset-0 size-full"
            />
          ) : (
            <PreviewVideo className={frame} />
          )}
        </TabsContent>
        {Object.entries(pictures).map(([name, images]) => (
          <TabsContent key={name} value={name} forceMount className={frame}>
            {images.map(({ image, alt }) => (
              <Image
                key={alt}
                src={image}
                alt={alt}
                loading={isNear ? "eager" : "lazy"}
                sizes={
                  name === "app" ? "(min-width: 35rem) 30rem, 45vw" : "18rem"
                }
                className="h-full w-auto min-w-0 rounded-[clamp(0.5rem,1vw,0.875rem)] object-contain"
              />
            ))}
          </TabsContent>
        ))}
      </div>
    </Tabs>
  );
};
export default ProjectViews;
