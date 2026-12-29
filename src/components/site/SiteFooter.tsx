import HorizonField from "@/components/field/HorizonField";
import { ArrowUpRight, Container } from "@/components/ui/primitives";
import { profile } from "@/content";

export default function SiteFooter() {
  return (
    <footer id="contact" className="site-footer inverted no-print scroll-mt-16 overflow-hidden" aria-labelledby="contact-heading">
      <Container className="flex flex-col gap-10 pt-20 sm:pt-28 lg:flex-row lg:items-end lg:justify-between">
        <h2 id="contact-heading" className="footer-title font-semibold">
          Let’s talk.
        </h2>
        <div className="lg:pb-3 lg:text-right">
          <a href={`mailto:${profile.email}`} className="group inline-flex min-h-11 items-center gap-2.5 text-[clamp(1.15rem,0.9rem+1.1vw,1.6rem)] tracking-tight">
            <span className="link">{profile.email}</span>
            <ArrowUpRight className="!size-4" />
          </a>
          <p className="mt-1 text-muted">{profile.availability}</p>
        </div>
      </Container>

      <HorizonField />

      <Container className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 pb-6 text-sm text-muted">
        <p>
          © {new Date().getFullYear()} {profile.shortName}
        </p>
        <ul className="-mr-3 flex max-sm:-ml-3">
          {profile.socials.map((social) => (
            <li key={social.href}>
              <a href={social.href} target="_blank" rel="noopener noreferrer" className="footer-link">
                {social.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
          <li>
            <a href="/resume.pdf" className="footer-link" download>
              CV
            </a>
          </li>
        </ul>
      </Container>
    </footer>
  );
}
