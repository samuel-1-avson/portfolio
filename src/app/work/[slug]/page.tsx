import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";
import AskButton from "@/components/assistant/AskButton";
import PageTransition from "@/components/motion/PageTransition";
import Simulation from "@/components/simulations/LazySimulation";
import SystemSculpture from "@/components/three/SystemSculpture";
import { ArrowRight, Container, Disclosure, ExternalLink } from "@/components/ui/primitives";
import { ArchitectureDiagram, FlowSteps } from "@/components/work/ArchitectureDiagram";
import {
  caseStudyProjects,
  formatDate,
  formatPeriod,
  getLastActivity,
  getProject,
  getRepoSnapshot,
  projects,
  SITE_URL,
  statusLabels,
  type Note,
} from "@/content";
import { getSimulation } from "@/content/simulations";
import { getSpatialModel } from "@/content/spatial";

type Params = { slug: string };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  const title = project.caseStudy ? `${project.name} — case study` : project.name;
  return {
    title,
    description: project.tagline,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: { type: "article", url: `/work/${project.slug}`, title, description: project.tagline },
    twitter: { card: "summary_large_image", title, description: project.tagline },
  };
}

function Section({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="grid gap-5 lg:grid-cols-12 lg:gap-10">
      <h2 id={id} className="text-2xl font-semibold tracking-tight lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
        {title}
      </h2>
      <div className="min-w-0 lg:col-span-8">{children}</div>
    </section>
  );
}

/** Titles tell the story; the reasoning behind each one opens in place. */
function Notes({ items }: { items: Note[] }) {
  return (
    <div className="border-b border-line">
      {items.map((item) => (
        <Disclosure key={item.title} title={item.title}>
          <p className="prose-body">{item.detail}</p>
        </Disclosure>
      ))}
    </div>
  );
}

function Lines({ items }: { items: string[] }) {
  return (
    <ul className="border-b border-line">
      {items.map((item) => (
        <li key={item} className="border-t border-line py-4">
          {item}
        </li>
      ))}
    </ul>
  );
}

export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const study = project.caseStudy;
  const snapshot = getRepoSnapshot(project);
  const lastActivity = getLastActivity(project);
  const position = caseStudyProjects.findIndex((item) => item.slug === project.slug);
  const next = position >= 0 ? caseStudyProjects[(position + 1) % caseStudyProjects.length] : caseStudyProjects[0];
  const source = project.links.find((link) => link.kind === "source");
  const simulation = getSimulation(project.slug);
  const model = getSpatialModel(project.slug);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": source ? "SoftwareSourceCode" : "CreativeWork",
    name: project.name,
    description: project.summary,
    url: `${SITE_URL}/work/${project.slug}`,
    author: { "@type": "Person", "@id": `${SITE_URL}/#person`, name: "Samuel Maxwell Obeng Avornyoh" },
    dateModified: lastActivity,
    keywords: project.stack.join(", "),
    ...(source ? { codeRepository: source.href, programmingLanguage: project.stack.slice(0, 3) } : {}),
  };

  return (
    <PageTransition>
      <article>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
        <Container className="pt-6 pb-24 sm:pt-10 sm:pb-32">
          <Link href="/work" transitionTypes={["nav-back"]} className="no-print group inline-flex min-h-11 items-center gap-2 text-muted transition-colors hover:text-fg">
            <ArrowRight className="arrow-back" /> Work
          </Link>

          <header className="mt-6 sm:mt-8">
            <h1 className="max-w-5xl text-display font-semibold">
              <ViewTransition name={`title-${project.slug}`} share="text-morph" default="none">
                <span className="inline-block">{project.name}</span>
              </ViewTransition>
            </h1>
            <p className="mt-5 max-w-[46ch] text-lede text-muted">{project.tagline}</p>
          </header>

          {model && (
            <ViewTransition name={`model-${project.slug}`} share="morph" default="none">
              <figure className="inverted no-print mt-10 sm:mt-12">
                <SystemSculpture priority slug={model.slug} title={model.title} className="aspect-square sm:aspect-[1.7] lg:aspect-[2.1]" />
                <figcaption className="flex justify-between gap-6 px-4 pb-4 text-xs text-subtle sm:px-5 sm:pb-5">
                  <span>{model.detail}</span>
                  <span className="shrink-0">Illustrative model</span>
                </figcaption>
              </figure>
            </ViewTransition>
          )}

          <dl className="mt-10 grid gap-x-10 gap-y-7 border-b border-line pb-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-sm text-subtle">Status</dt>
              <dd className="mt-1.5 font-medium">{statusLabels[project.status]}</dd>
              <dd className="mt-1 text-[0.95rem] text-muted">{project.statusNote}</dd>
            </div>
            <div>
              <dt className="text-sm text-subtle">Role</dt>
              <dd className="mt-1.5 font-medium">{project.role}</dd>
              {project.contribution && <dd className="mt-1 text-[0.95rem] text-muted">{project.contribution}</dd>}
            </div>
            <div>
              <dt className="text-sm text-subtle">Timeline</dt>
              <dd className="mt-1.5 font-medium">{formatPeriod(project.started, project.ended)}</dd>
              <dd className="mt-1 text-[0.95rem] text-muted">
                Last active <time dateTime={lastActivity}>{formatDate(lastActivity)}</time>
                {snapshot && snapshot.stars > 0 ? `, ${snapshot.stars} ★` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-subtle">Stack</dt>
              <dd className="mt-1.5 text-[0.95rem] leading-relaxed">{project.stack.join(", ")}</dd>
            </div>
          </dl>

          <div className="mt-10 grid gap-6 lg:grid-cols-12 lg:gap-10">
            <p className="text-lede lg:col-span-8">{project.summary}</p>
            <ul className="flex flex-wrap items-start gap-x-6 lg:col-span-4 lg:flex-col lg:items-end">
              {project.links.map((link) => (
                <li key={link.href}>
                  <ExternalLink href={link.href} className="min-h-11 font-medium">
                    {link.label}
                  </ExternalLink>
                </li>
              ))}
              {project.repository?.visibility === "private" && <li className="inline-flex min-h-11 items-center text-subtle">Private source</li>}
              <li className="no-print">
                <AskButton className="group inline-flex min-h-11 items-center gap-2 font-medium" prompt={`Tell me about ${project.name}: what it does, how it's built and its current status.`}>
                  <span className="link">Ask the assistant</span>
                </AskButton>
              </li>
            </ul>
          </div>

          {simulation && (
            <section id="simulation" aria-labelledby="simulation-title" className="no-print mt-20 sm:mt-28">
              <h2 id="simulation-title" className="mb-7 text-title font-semibold">
                {simulation.title}
              </h2>
              <Simulation slug={project.slug} name={project.name} spec={simulation} />
            </section>
          )}

          <div className="mt-20 space-y-20 sm:mt-28 sm:space-y-24">
            {study ? (
              <>
                <Section title="Problem" id="problem">
                  <p className="max-w-[60ch] text-lede">{study.problem}</p>
                  <div className="mt-8 border-b border-line">
                    <Disclosure title="Why I built it">
                      <p className="prose-body">{study.motivation}</p>
                    </Disclosure>
                  </div>
                </Section>

                <Section title="Approach" id="approach">
                  <p className="max-w-[60ch] text-lede">{study.solution}</p>
                </Section>

                <Section title="Architecture" id="architecture">
                  <p className="prose-body mb-8">{study.architecture.summary}</p>
                  <ArchitectureDiagram name={project.name} architecture={study.architecture} />
                  <div className="mt-10 border-b border-line">
                    <Disclosure title="How a request flows">
                      <FlowSteps steps={study.architecture.flow} />
                    </Disclosure>
                  </div>
                </Section>

                <Section title="Features" id="features">
                  <Lines items={project.highlights} />
                </Section>

                <Section title="Decisions" id="decisions">
                  <Notes items={study.decisions} />
                </Section>

                <Section title="Challenges" id="challenges">
                  <Notes items={study.challenges} />
                </Section>

                <Section title="Where it stands" id="status">
                  <div className="grid gap-10 sm:grid-cols-2">
                    <div>
                      <h3 className="mb-3 text-sm text-subtle">Done and verified</h3>
                      <Lines items={study.progress} />
                    </div>
                    <div className="text-muted">
                      <h3 className="mb-3 text-sm text-subtle">Next</h3>
                      <Lines items={study.next} />
                    </div>
                  </div>
                </Section>
              </>
            ) : (
              <Section title="What it does" id="features">
                <Lines items={project.highlights} />
              </Section>
            )}
          </div>

          {next && next.slug !== project.slug && (
            <nav aria-label="Next case study" className="no-print mt-28 border-t border-line pt-8 sm:mt-36">
              <Link href={`/work/${next.slug}`} transitionTypes={["nav-forward"]} className="group flex items-end justify-between gap-6">
                <span>
                  <span className="text-muted">Next</span>
                  <span className="mt-1 block text-title font-semibold">
                    <ViewTransition name={`title-${next.slug}`} share="text-morph" default="none">
                      <span className="inline-block">{next.name}</span>
                    </ViewTransition>
                  </span>
                </span>
                <ArrowRight className="mb-2 !size-8" />
              </Link>
            </nav>
          )}
        </Container>
      </article>
    </PageTransition>
  );
}
