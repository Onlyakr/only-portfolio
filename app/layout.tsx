import "./globals.css";

import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Newsreader } from "next/font/google";
import { ThemeProvider } from "next-themes";

import NoSignal from "@/components/no-signal";
import SectionLock from "@/components/section-lock";
import { SignatureSprite } from "@/components/signature";
import SiteHeader from "@/components/site-header";
import { person } from "@/lib/data";
import { introScript } from "@/lib/intro-script";

const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });
const serif = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-newsreader",
});

const title = `${person.name}, ${person.role}`;
const description =
  "Full-stack Developer working with Next.js, NestJS and TypeScript, and learning how to build AI into web apps.";

export const metadata: Metadata = {
  metadataBase: new URL("https://akrawin.com"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website" },
};

export const viewport: Viewport = { colorScheme: "light dark" };

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html
    lang="en"
    className={`${sans.variable} ${serif.variable}`}
    data-scroll-behavior="smooth"
    suppressHydrationWarning
  >
    <head>
      <script dangerouslySetInnerHTML={{ __html: introScript }} />
    </head>
    <body>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={false}
      >
        <a
          href="#content"
          className="fixed top-3 left-3 z-30 -translate-y-20 bg-ink px-4 py-2 text-paper focus:translate-y-0"
        >
          Skip to content
        </a>
        <SignatureSprite />
        <SiteHeader />
        {children}
        <SectionLock />
        <NoSignal />
      </ThemeProvider>
    </body>
  </html>
);
export default RootLayout;
