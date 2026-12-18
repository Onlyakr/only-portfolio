// Every word about me on the site. The resume keeps its own copy in resume/resume.html.
export const person = {
  name: "Akrawin Datchanee",
  role: "Full-stack Developer",
  email: "onlyakr2477@gmail.com",
  education: "Computer Engineering at KMITL, graduating in 2027",
};

export const resumeHref = "/resume.pdf";

export const links = [
  {
    label: "LinkedIn",
    detail: "akrawin-datchanee",
    href: "https://www.linkedin.com/in/akrawin-datchanee-8b6022384/",
  },
  { label: "GitHub", detail: "Onlyakr", href: "https://github.com/Onlyakr" },
  { label: "Resume", detail: "PDF", href: resumeHref },
];

export const experience = {
  company: "SCG Thung Song",
  period: "Apr to Nov 2026",
  role: "Full-stack Developer Intern.",
  summary:
    "I worked on a system for booking company cars, from gathering requirements to handing it over.",
  work: [
    {
      did: "Rebuilt the backend",
      result:
        "Moved from Express to NestJS, so it is easier to maintain and extend.",
    },
    {
      did: "Reworked the frontend",
      result: "Smaller responses and steadier pages in Next.js.",
    },
    {
      did: "Built an AI assistant",
      result: "Finds a free car and books it through chat.",
    },
    {
      did: "Added access control",
      result: "Sign-in and roles, with data kept separate for each company.",
    },
    {
      did: "Tested it under load",
      result: "Found and fixed errors before the handover.",
    },
  ],
  tools: "Next.js, NestJS, Prisma, SQL Server, FastAPI, LangChain",
};

export const project = {
  name: "Tarsomnia",
  period: "Personal project, 2026",
  what: "A Mac app that keeps your Mac awake while AI agents work.",
  mine: "I made the app and its website with Swift, TypeScript and Three.js.",
  href: "https://tarsomnia.vercel.app",
};

export const sections = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "contact", label: "Contact" },
] as const;
