import Chapter from "@/components/chapter";
import About from "@/components/chapters/about";
import Contact from "@/components/chapters/contact";
import Experience from "@/components/chapters/experience";
import Intro from "@/components/chapters/intro";
import Projects from "@/components/chapters/projects";
import Stack from "@/components/chapters/stack";
import { type ChapterId, chapters } from "@/lib/chapters";

// Keyed by the chapter table, so a new chapter fails typecheck until it has a body.
const body: Record<Exclude<ChapterId, "intro">, React.ReactNode> = {
  about: <About />,
  experience: <Experience />,
  projects: <Projects />,
  stack: <Stack />,
  contact: <Contact />,
};

const Home = () => {
  return (
    <>
      {chapters.map((chapter, index) =>
        chapter.id === "intro" ? (
          <Intro key={chapter.id} chapter={chapter} />
        ) : (
          <Chapter key={chapter.id} chapter={chapter} index={index}>
            {body[chapter.id]}
          </Chapter>
        ),
      )}
    </>
  );
};
export default Home;
