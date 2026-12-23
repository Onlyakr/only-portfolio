import BuildWord from "@/components/build-word";
import CopyEmail from "@/components/copy-email";
import ProjectViews from "@/components/project-views";
import Intro from "@/components/intro";
import { Lead, Rows, Section } from "@/components/section";
import { SignedMark } from "@/components/signature";
import { experience, links, person, project, resumeHref } from "@/lib/data";

// At display size the hook of the f runs into the dot of the i, so the pair gets its own space.
const F = () => <span className="tracking-[0.045em]">f</span>;

const Home = () => (
  <main id="content">
    <Intro />
    <Section id="hero" className="justify-between gap-6">
      <h1 className="font-serif text-display text-balance">
        I <F />
        ind the problem, design the <F />
        ix and <BuildWord />
        &nbsp;it.
      </h1>
      <SignedMark className="m-auto aspect-2400/890 w-[min(100%,86svh)] side:mr-[2%] side:w-[min(62%,64svh)]" />
      <div className="grid gap-3.5 sm:grid-cols-[1.5fr_1fr] sm:items-end sm:gap-10 side:grid-cols-[1.7fr_1fr] side:gap-[clamp(1.75rem,5vw,5.625rem)]">
        <p className="text-lead">
          I&apos;m Akrawin, a {person.role}.{" "}
          <span className="text-soft">
            I&apos;m also interested in AI, and I&apos;m learning how to build
            it into web apps.
          </span>
        </p>
        <p>
          Open to Full-stack and Software Developer roles.{" "}
          <a
            href={resumeHref}
            target="_blank"
            rel="noreferrer"
            className="link"
          >
            Read my resume
          </a>
        </p>
      </div>
    </Section>

    <Section id="experience" label="Experience" note={experience.period}>
      <h3 className="font-serif text-title">{experience.company}</h3>
      <Lead point={experience.role}>{experience.summary}</Lead>
      <Rows>
        {experience.work.map(({ did, result }) => (
          <li
            key={did}
            className="grid gap-x-8 py-2.75 sm:grid-cols-[1fr_1.5fr] sm:py-[clamp(0.5625rem,1.5svh,1rem)]"
          >
            <strong className="font-semibold">{did}</strong>
            <span className="text-soft">{result}</span>
          </li>
        ))}
      </Rows>
      <p className="pt-3 text-soft">{experience.tools}</p>
    </Section>

    <Section id="projects" label="Projects" note={project.period}>
      <h3 className="font-serif text-title">{project.name}</h3>
      <Lead point={project.what}>{project.mine}</Lead>
      <ProjectViews />
    </Section>

    <Section id="contact" label="Contact">
      <div>
        <CopyEmail email={person.email} />
        <Lead point="Email is the best way to reach me.">
          Press the address to copy it.
        </Lead>
      </div>
      <Rows>
        {links.map(({ label, detail, href }) => (
          <li key={label}>
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="group flex items-baseline justify-between gap-6 py-3 sm:py-[clamp(0.625rem,1.6svh,1.125rem)]"
            >
              <span className="text-lead">{label}</span>
              <span className="text-soft group-hover:text-ink">{detail}</span>
            </a>
          </li>
        ))}
      </Rows>
      <p className="pt-3 text-soft">{person.education}</p>
    </Section>
  </main>
);
export default Home;
