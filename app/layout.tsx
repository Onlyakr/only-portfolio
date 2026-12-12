import "./globals.css";

import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

import Chrome from "@/components/chrome";
import Stage from "@/components/stage";
import { ChatProvider, ChatWidget } from "@/components/chat-widget";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://akrawin.com"),
  title: "Akrawin Datchanee | Full-Stack Developer",
  description:
    "Full-stack developer building web apps with Next.js, NestJS, and TypeScript, with a focus on AI-assisted development.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      // The site is dark only; rendering the class keeps it dark without JavaScript.
      className={`dark ${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable}`}
      data-phase="loading"
      suppressHydrationWarning
    >
      <body className="min-h-svh antialiased">
        {/* Without JavaScript the stage never flips the phase, so show everything. */}
        <noscript>
          <style>{`[data-reveal]{opacity:var(--reveal-opacity,1);translate:none}`}</style>
        </noscript>
        <ThemeProvider
          attribute="class"
          forcedTheme="dark"
          disableTransitionOnChange
        >
          <ChatProvider>
            <Stage />
            <main className="relative z-10">{children}</main>
            <Chrome />
            <ChatWidget />
          </ChatProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
