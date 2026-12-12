import Image from "next/image";

import { educations, experiences } from "@/lib/data";

const groupLabel =
  "text-muted-foreground font-mono text-[11px] tracking-[0.12em] uppercase";

const Experience = () => (
  <div className="flex flex-col gap-12">
    <div className="flex flex-col gap-8">
      <h3 className={groupLabel}>Work</h3>
      {experiences.map((experience) => (
        <article key={experience.company} className="flex flex-col gap-4">
          <div className="flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white p-1.5">
              <Image
                src={experience.logo}
                alt=""
                width={30}
                height={34}
                className="object-contain"
              />
            </div>
            <div className="flex flex-col gap-1">
              <h4 className="text-lg leading-snug font-medium">
                {experience.role}
              </h4>
              <p className="text-muted-foreground">{experience.company}</p>
              <p className="text-muted-foreground font-mono text-xs">
                {experience.location} · {experience.period}
              </p>
            </div>
          </div>
          <ul className="text-secondary-foreground/90 flex flex-col gap-2 text-[15px] leading-relaxed">
            {experience.highlights.map((highlight) => (
              <li key={highlight} className="flex gap-3">
                <span
                  aria-hidden
                  className="bg-muted-foreground/60 mt-2.5 size-1 shrink-0"
                />
                {highlight}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>

    <div className="flex flex-col gap-8">
      <h3 className={groupLabel}>Education</h3>
      {educations.map((education) => (
        <article key={education.name} className="flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white p-1.5">
            <Image
              src={education.image}
              alt=""
              width={32}
              height={32}
              className="object-contain"
            />
          </div>
          <div className="flex flex-col gap-1">
            <h4 className="text-lg leading-snug font-medium">
              {education.name}
            </h4>
            <p className="text-muted-foreground">{education.institution}</p>
            <p className="text-muted-foreground font-mono text-xs">
              {education.year} · GPA {education.gpa}
            </p>
          </div>
        </article>
      ))}
    </div>
  </div>
);
export default Experience;
