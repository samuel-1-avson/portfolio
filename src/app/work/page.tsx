import type { Metadata } from "next";
import { Suspense } from "react";
import PageTransition from "@/components/motion/PageTransition";
import { Container } from "@/components/ui/primitives";
import ProjectExplorer, { type ProjectEntry } from "@/components/work/ProjectExplorer";
import { FeaturedCard, ProjectRow } from "@/components/work/ProjectList";
import { featuredProjects, getCategoryCounts, projects, projectsByRecency } from "@/content";

export const metadata: Metadata = {
  title: "Work",
  description: "Case studies and projects: crypto payments, a Solana proxy marketplace, encrypted secrets backup, a consensus package registry, AI tools and embedded-systems software.",
  alternates: { canonical: "/work" },
};

const tierOrder = { featured: 0, standard: 1, archive: 2 } as const;

export default function WorkPage() {
  const ordered = [...projectsByRecency].sort((left, right) => tierOrder[left.tier] - tierOrder[right.tier]);
  const entries = ordered.map(({ slug, name, tier, status, categories, tagline, summary, stack }): ProjectEntry => ({
    slug,
    name,
    tier,
    status,
    categories,
    text: [name, tagline, summary, ...stack, ...categories].join(" ").toLowerCase(),
  }));
  const current = ordered.filter((project) => project.tier !== "archive");

  return (
    <PageTransition>
      <Container className="pt-14 pb-24 sm:pt-20 sm:pb-32">
        <h1 className="text-display font-semibold">Work</h1>
        <p className="mt-5 max-w-[44ch] text-lede text-muted">{projects.length} projects, each labelled with where it really stands.</p>

        <ol className="mt-12 grid gap-x-8 gap-y-14 sm:mt-16 md:grid-cols-2" aria-label="Case studies">
          {featuredProjects.map((project, index) => (
            <FeaturedCard key={project.slug} project={project} wide={index === 0} />
          ))}
        </ol>

        <section id="project-index" aria-labelledby="all-title" className="mt-24 sm:mt-32">
          <h2 id="all-title" className="text-title font-semibold">
            Everything
          </h2>
          <Suspense
            fallback={
              <ul className="mt-8 border-b border-line">
                {current.map((project) => (
                  <ProjectRow key={project.slug} project={project} morph={project.tier !== "featured"} />
                ))}
              </ul>
            }
          >
            <ProjectExplorer projects={entries} categories={getCategoryCounts()} />
          </Suspense>
        </section>
      </Container>
    </PageTransition>
  );
}
