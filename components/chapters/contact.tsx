import Link from "next/link";

import ContactForm from "@/components/contact-form";
import { SocialIcon } from "@/components/social-icon";
import { socialLinks } from "@/lib/data";

const Contact = () => (
  <div className="flex flex-col gap-16">
    <div className="bg-background/60 rounded-lg border p-5 backdrop-blur-md md:p-6">
      <ContactForm />
    </div>

    <footer className="flex items-center justify-between gap-4 border-t pt-6">
      <p className="text-muted-foreground font-mono text-xs">
        © {new Date().getFullYear()} akrawin.com
      </p>
      <ul className="text-muted-foreground flex items-center gap-4">
        {socialLinks.map((link) => (
          <li key={link.name}>
            <Link
              href={link.href}
              target="_blank"
              aria-label={link.name}
              className="hover:text-foreground transition-colors"
            >
              <SocialIcon icon={link.icon} className="size-4" />
            </Link>
          </li>
        ))}
      </ul>
    </footer>
  </div>
);
export default Contact;
