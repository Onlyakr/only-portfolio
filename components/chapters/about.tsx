import Link from "next/link";
import { ArrowDownRight } from "lucide-react";

import HoverButton from "@/components/hover-button";
import { SocialIcon } from "@/components/social-icon";
import { Button } from "@/components/ui/button";
import { intro, socialLinks } from "@/lib/data";

const About = () => (
  <div className="flex flex-col gap-6">
    <p className="text-[clamp(24px,2.6vw,36px)] leading-[1.15] font-normal tracking-[-0.02em]">
      Full-stack developer interested in applying AI to how I work and
      integrating it into the systems I build.
    </p>
    <p className="text-muted-foreground">{intro.about}</p>
    <p className="flex items-center gap-2 font-medium">
      <ArrowDownRight
        aria-hidden
        className="animate-nudge size-5 shrink-0 motion-reduce:animate-none"
      />
      {intro.seeking}
    </p>
    <div className="mt-2 flex items-center gap-4">
      <HoverButton href="/resume.pdf" target="_blank">
        Resume
      </HoverButton>
      <ul className="text-muted-foreground flex items-center gap-1">
        {socialLinks.map((link) => (
          <li key={link.name}>
            <Button variant="ghost" size="icon" asChild>
              <Link
                href={link.href}
                target="_blank"
                aria-label={link.name}
                className="hover:text-foreground"
              >
                <SocialIcon
                  icon={link.icon}
                  className="size-5 group-hover/button:-rotate-6"
                />
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  </div>
);
export default About;
