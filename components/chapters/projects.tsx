import Image from "next/image";
import Link from "next/link";

import { SocialIcon } from "@/components/social-icon";
import { Button } from "@/components/ui/button";
import { projects } from "@/lib/data";

// The dots scatter through this chapter, so each card frosts what sits behind it.
const Projects = () => (
  <ul className="grid gap-5 md:grid-cols-2">
    {projects.map((project) => (
      <li
        key={project.name}
        className="bg-background/60 flex flex-col gap-4 rounded-lg border p-5 backdrop-blur-md md:p-6"
      >
        <div className="bg-muted relative aspect-video overflow-hidden rounded-md border">
          <Image
            src={project.image}
            alt={`${project.name} screenshot`}
            fill
            sizes="(min-width: 768px) 480px, 100vw"
            className="object-cover object-top"
          />
        </div>

        <div className="flex flex-1 flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-lg font-medium">{project.name}</h3>
            <span className="text-muted-foreground font-mono text-xs">
              {project.role}
            </span>
          </div>
          <p className="text-muted-foreground font-mono text-xs">
            {project.period}
          </p>
          <p className="text-secondary-foreground/90 text-sm leading-relaxed">
            {project.description}
          </p>
        </div>

        <ul className="flex flex-wrap gap-1.5">
          {project.technologies.map((technology) => (
            <li
              key={technology}
              className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs font-medium"
            >
              {technology}
            </li>
          ))}
        </ul>

        <div>
          <Button size="sm" asChild>
            <Link href={project.link.github} target="_blank">
              <SocialIcon
                icon="github"
                className="group-hover/button:-rotate-6"
              />
              Source
            </Link>
          </Button>
        </div>
      </li>
    ))}
  </ul>
);
export default Projects;
