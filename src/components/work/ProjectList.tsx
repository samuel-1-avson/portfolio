import Link from "next/link";
import { ViewTransition } from "react";
import Poster from "@/components/three/Poster";
import { ArrowRight } from "@/components/ui/primitives";
import { categoryLabels, statusLabels } from "@/content/labels";
import type { Project } from "@/content/types";

/** What a one-line row needs. Kept small because the index sends it to the browser. */
export type ProjectSummary = Pick<Project, "slug" | "name" | "tier" | "status" | "categories">;

/** A featured project: its model, its name and one sentence. */
export function FeaturedCard({ project, wide = false }: { project: Project; wide?: boolean }) {
  return (
    <li className={wide ? "md:col-span-2" : undefined}>
      <Link href={`/work/${project.slug}`} transitionTypes={["nav-forward"]} className="card group block">
        <ViewTransition name={`model-${project.slug}`} share="morph" default="none">
          <div className={`unfold inverted field ${wide ? "aspect-[4/3] sm:aspect-[2.1]" : "aspect-[4/3]"}`}>
            <div className="card-art absolute inset-0">
              <Poster name={project.slug} inverted priority={wide} />
            </div>
          </div>
        </ViewTransition>
        <div className="mt-5 flex items-baseline justify-between gap-4">
          <h2 className="text-[clamp(1.45rem,1.2rem+0.9vw,2rem)] font-semibold leading-tight tracking-tight">
            <ViewTransition name={`title-${project.slug}`} share="text-morph" default="none">
              <span className="inline-block">{project.name}</span>
            </ViewTransition>
          </h2>
          <span className="shrink-0 text-sm text-subtle">{statusLabels[project.status]}</span>
        </div>
        <p className="mt-1.5 max-w-[52ch] text-muted">{project.tagline}</p>
      </Link>
    </li>
  );
}

/** One line per project. `morph` is off where the same project is also on the page as a card. */
export function ProjectRow({ project, morph = true }: { project: ProjectSummary; morph?: boolean }) {
  return (
    <li className="reveal border-t border-line">
      <Link
        href={`/work/${project.slug}`}
        transitionTypes={["nav-forward"]}
        className="project-row group grid min-h-16 grid-cols-[1fr_auto] items-center gap-x-6 py-4 sm:grid-cols-[1.5fr_1fr_auto]"
      >
        <h3 className="text-lg font-medium leading-snug tracking-tight sm:text-xl">
          <ViewTransition name={morph ? `title-${project.slug}` : undefined} share="text-morph" default="none">
            <span className="project-name inline-block">{project.name}</span>
          </ViewTransition>
        </h3>
        <p className="hidden text-[0.95rem] text-subtle sm:block">{project.categories.slice(0, 2).map((category) => categoryLabels[category]).join(", ")}</p>
        <p className="flex items-center justify-end gap-4 text-[0.95rem] text-muted sm:min-w-40">
          {statusLabels[project.status]}
          <ArrowRight className="text-fg max-sm:hidden" />
        </p>
      </Link>
    </li>
  );
}
