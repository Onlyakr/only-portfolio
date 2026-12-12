import { chapterNumber, chapters } from "@/lib/chapters";

const Home = () => {
  return (
    <>
      {chapters.map((chapter, index) => (
        <section
          key={chapter.id}
          id={chapter.id}
          data-chapter={chapter.id}
          className="flex min-h-svh items-center px-6"
        >
          <p className="text-muted-foreground font-mono text-xs uppercase">
            {chapterNumber(index)} / {chapter.label}
          </p>
        </section>
      ))}
    </>
  );
};
export default Home;
