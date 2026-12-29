import Link from "next/link";
import Simulation from "@/components/simulations/LazySimulation";
import { ArrowRight, StatusLabel, TagList } from "@/components/ui/primitives";
import { categoryLabels, formatDate, getLastActivity, statusLabels, type Project } from "@/content";
import { getSimulation } from "@/content/simulations";

/** Large editorial row for featured work: the story on the left, a live simulation of how it works on the right. */
export function FeaturedProjectRow({ project, index }: { project: Project; index: number }) {
  const simulation = getSimulation(project.slug);
  return (
    <li className="reveal border-t border-line first:border-t-0">
      <Link href={`/work/${project.slug}`} className="group grid items-center gap-8 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
        <div className="lg:col-span-5">
          <div className="flex items-center gap-4">
            <span className="font-mono text-sm text-subtle">{String(index + 1).padStart(2, "0")}</span>
            <StatusLabel status={project.status} label={statusLabels[project.status]} note={project.statusNote} />
          </div>
          <h3 className="mt-5 text-[clamp(1.7rem,1.25rem+1.7vw,2.5rem)] font-semibold leading-tight tracking-[-0.025em]">
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-1 transition-[background-size] duration-500 ease-[var(--ease-out-expo)] group-hover:bg-[length:100%_2px]">
              {project.name}
            </span>
          </h3>
          <p className="mt-3 text-lg text-muted">{project.tagline}</p>
          <p className="mt-5 text-sm text-muted">{project.statusNote}</p>
          <p className="label mt-5">{project.categories.map((category) => categoryLabels[category]).join(" · ")}</p>
          <div className="mt-3">
            <TagList items={project.stack} max={5} label={`${project.name} technologies`} />
          </div>
          <span className="mt-7 inline-flex items-center gap-2 text-[0.95rem] font-medium">
            Read the case study <ArrowRight />
          </span>
        </div>
        {simulation && (
          <div className="lg:col-span-7">
            <Simulation slug={project.slug} name={project.name} spec={simulation} compact />
          </div>
        )}
      </Link>
    </li>
  );
}

/** Compact row used in lists of standard and archived work. */
export function ProjectRow({ project }: { project: Project }) {
  return (
    <li className="border-t border-line">
      <Link href={`/work/${project.slug}`} className="group grid gap-2 py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6">
        <div className="sm:col-span-5">
          <h3 className="font-semibold">
            <span className="group-hover:underline group-hover:underline-offset-4">{project.name}</span>
          </h3>
          <p className="mt-1 text-[0.95rem] text-muted">{project.tagline}</p>
        </div>
        <p className="label sm:col-span-3">{project.categories.slice(0, 2).map((category) => categoryLabels[category]).join(" · ")}</p>
        <div className="flex items-center justify-between gap-4 sm:col-span-4">
          <StatusLabel status={project.status} label={statusLabels[project.status]} note={project.statusNote} />
          <span className="flex items-center gap-2 font-mono text-xs text-subtle">
            {formatDate(getLastActivity(project).slice(0, 7))}
            <ArrowRight className="text-fg" />
          </span>
        </div>
      </Link>
    </li>
  );
}
