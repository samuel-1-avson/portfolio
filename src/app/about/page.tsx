import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import PageTransition from "@/components/motion/PageTransition";
import { Container, Disclosure, ExternalLink } from "@/components/ui/primitives";
import { education, experience, formatDate, getProject, milestones, profile, recognition, skillGroups, type Milestone } from "@/content";

export const metadata: Metadata = {
  title: "About",
  description: "Background, experience, skills, education and recognition of Samuel Maxwell Obeng Avornyoh, software and AI engineer.",
  alternates: { canonical: "/about" },
};

const RECENT = 6;

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid gap-5 lg:grid-cols-12 lg:gap-10">
      <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
        {title}
      </h2>
      <div className="min-w-0 border-b border-line lg:col-span-8">{children}</div>
    </section>
  );
}

function Milestones({ items }: { items: Milestone[] }) {
  return (
    <ol>
      {items.map((item) => (
        <li key={`${item.date}-${item.title}`} className="grid gap-x-6 border-t border-line py-4 sm:grid-cols-[7rem_1fr]">
          <time dateTime={item.date} className="text-subtle">
            {formatDate(item.date)}
          </time>
          {item.href ? (
            <Link href={item.href} transitionTypes={["nav-forward"]} className="w-fit font-medium underline-offset-4 hover:underline">
              {item.title}
            </Link>
          ) : (
            <span className="font-medium">{item.title}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

export default function AboutPage() {
  const verifiedRecognition = recognition.filter((item) => item.verified);

  return (
    <PageTransition>
      <Container className="pt-14 pb-24 sm:pt-20 sm:pb-32">
        <h1 className="max-w-[14ch] text-display font-semibold">I build the parts that have to be right.</h1>
        <div className="mt-10 max-w-[58ch] space-y-5 text-lede text-muted">
          {profile.bio.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-7 font-medium">
          <li>
            <Link href="/resume" className="inline-flex min-h-11 items-center">
              <span className="link">Résumé</span>
            </Link>
          </li>
          {profile.socials.map((social) => (
            <li key={social.href}>
              <ExternalLink href={social.href} className="min-h-11">
                {social.label}
              </ExternalLink>
            </li>
          ))}
        </ul>

        <div className="mt-20 space-y-20 sm:mt-28 sm:space-y-24">
          <Block id="experience" title="Experience">
            {experience.map((item) => (
              <Disclosure
                key={item.id}
                title={item.role}
                note={
                  <>
                    {item.organization}
                    <span className="block text-subtle">{item.periodLabel}</span>
                  </>
                }
              >
                <ul className="max-w-[62ch] space-y-3 text-muted">
                  {item.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
                {item.relatedProjects && item.relatedProjects.length > 0 && (
                  <p className="mt-5 flex flex-wrap gap-x-5">
                    {item.relatedProjects.map((slug) => {
                      const project = getProject(slug);
                      return project ? (
                        <Link key={slug} href={`/work/${slug}`} transitionTypes={["nav-forward"]} className="inline-flex min-h-9 items-center">
                          <span className="link">{project.name}</span>
                        </Link>
                      ) : null;
                    })}
                  </p>
                )}
              </Disclosure>
            ))}
          </Block>

          <Block id="skills" title="Skills">
            <dl>
              {skillGroups.map((group) => (
                <div key={group.name} className="grid gap-x-6 gap-y-1 border-t border-line py-4 sm:grid-cols-[13rem_1fr]">
                  <dt className="font-medium">{group.name}</dt>
                  <dd className="text-muted">{group.skills.join(", ")}</dd>
                </div>
              ))}
              <div className="grid gap-x-6 gap-y-1 border-t border-line py-4 sm:grid-cols-[13rem_1fr]">
                <dt className="font-medium">Spoken</dt>
                <dd className="text-muted">{profile.languages.join(", ")}</dd>
              </div>
            </dl>
          </Block>

          <Block id="education" title="Education">
            {education.map((item) => (
              <Disclosure
                key={item.degree}
                title={item.degree}
                note={
                  <>
                    {item.institution}
                    <span className="block text-subtle">
                      {formatDate(item.completed)}
                      {item.standing ? `, ${item.standing}` : ""}
                    </span>
                  </>
                }
              >
                <p className="max-w-[62ch] text-muted">{item.coursework.join(", ")}.</p>
              </Disclosure>
            ))}
          </Block>

          {verifiedRecognition.length > 0 && (
            <Block id="recognition" title="Recognition">
              {verifiedRecognition.map((item) => (
                <div key={item.title} className="border-t border-line py-5">
                  <h3 className="text-lg font-medium">{item.title.replace("Winner — ", "Winner, ")}</h3>
                  <p className="mt-1 text-muted">
                    {item.issuer}. {item.detail}
                  </p>
                  <p className="mt-2 flex flex-wrap gap-x-6">
                    {item.links.map((link) => (
                      <ExternalLink key={link.href} href={link.href} className="min-h-11">
                        {link.label}
                      </ExternalLink>
                    ))}
                  </p>
                </div>
              ))}
            </Block>
          )}

          <Block id="timeline" title="Timeline">
            <Milestones items={milestones.slice(0, RECENT)} />
            {milestones.length > RECENT && (
              <Disclosure title="Earlier">
                <Milestones items={milestones.slice(RECENT)} />
              </Disclosure>
            )}
          </Block>
        </div>
      </Container>
    </PageTransition>
  );
}
