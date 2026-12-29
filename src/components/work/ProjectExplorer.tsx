"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import type { ProjectCategory } from "@/content/types";
import { ProjectRow, type ProjectSummary } from "./ProjectList";

/** `text` is everything the search box looks through, in lower case. */
export type ProjectEntry = ProjectSummary & { text: string };

type Props = {
  projects: ProjectEntry[];
  categories: { id: ProjectCategory; label: string; count: number }[];
};

function matches(project: ProjectEntry, query: string) {
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((term) => project.text.includes(term));
}

/** Category filter and search over all projects. The server renders the full list first. */
export default function ProjectExplorer({ projects, categories }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const fromUrl = params.get("category");
  const active = categories.some((category) => category.id === fromUrl) ? (fromUrl as ProjectCategory) : null;
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim());
  const [showArchive, setShowArchive] = useState(false);

  const filtered = useMemo(
    () => projects.filter((project) => (!active || project.categories.includes(active)) && matches(project, deferredQuery)),
    [projects, active, deferredQuery],
  );
  const filtering = Boolean(active || deferredQuery);
  const visible = filtering || showArchive ? filtered : filtered.filter((project) => project.tier !== "archive");
  const hidden = filtered.length - visible.length;

  const select = (category: ProjectCategory | null) => {
    const next = new URLSearchParams(params.toString());
    if (category) next.set("category", category);
    else next.delete("category");
    const search = next.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-4 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by category" className="-mx-3 flex flex-wrap">
          {[{ id: null, label: "All" }, ...categories].map((category) => (
            <button
              key={category.label}
              type="button"
              onClick={() => select(active === category.id ? null : category.id)}
              aria-pressed={active === category.id}
              className="field-mode min-h-11 px-3 text-[0.95rem]"
            >
              <span>{category.label}</span>
            </button>
          ))}
        </div>
        <div className="w-full shrink-0 lg:w-60">
          <label htmlFor="project-search" className="sr-only">
            Search projects
          </label>
          <input
            id="project-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className="min-h-11 w-full border-b border-line bg-transparent text-[0.95rem] transition-colors placeholder:text-subtle focus:border-line-strong focus:outline-none"
          />
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "project" : "projects"} shown
      </p>

      {visible.length > 0 && (
        <ul id="project-rows" className="border-b border-line">
          {visible.map((project) => (
            <ProjectRow key={project.slug} project={project} morph={project.tier !== "featured"} />
          ))}
        </ul>
      )}

      {filtered.length === 0 && (
        <p className="border-y border-line py-16 text-center text-muted">
          No projects match.{" "}
          <button type="button" className="link text-fg" onClick={() => { setQuery(""); select(null); }}>
            Clear filters
          </button>
        </p>
      )}

      {!filtering && (hidden > 0 || showArchive) && (
        <button type="button" onClick={() => setShowArchive((open) => !open)} aria-expanded={showArchive} aria-controls="project-rows" className="reveal mt-3 min-h-11 text-[0.95rem]">
          <span className="link">{showArchive ? "Hide earlier work" : `Show ${hidden} earlier projects`}</span>
        </button>
      )}
    </div>
  );
}
