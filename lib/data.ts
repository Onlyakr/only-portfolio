// Every word about me on the site. The resume keeps its own copy in resume/resume.tex.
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
    "I rebuilt a system for booking company cars, after learning how the existing one worked and why.",
  work: [
    {
      did: "Rebuilt the system",
      result:
        "Moved the API from Express to NestJS and reworked the Next.js frontend.",
    },
    {
      did: "Made it faster",
      result: "Cut p95 response time for reads by 81% in load tests.",
    },
    {
      did: "Built an AI assistant",
      result: "Finds a free car and books it through chat.",
    },
    {
      did: "Added access control",
      result: "Sign-in and roles, with data kept separate for each company.",
    },
  ],
  tools: "Next.js, NestJS, Prisma, SQL Server, FastAPI, LangChain",
};

export const project = {
  name: "Tarsomnia",
  period: "Personal project, 2026",
  what: "A Mac app that keeps your Mac awake while AI agents work.",
  mine: "I made the app and its website with Swift, TypeScript and Three.js.",
  href: "https://tarsomnia.akrawin.com",
};

export const sections = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "contact", label: "Contact" },
] as const;
