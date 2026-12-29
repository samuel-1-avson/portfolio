"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import { ArrowRight, ArrowUpRight } from "@/components/ui/primitives";
import type { SystemSlug } from "@/content/spatial";
import SystemSculpture from "./SystemSculpture";

type ShowcaseItem = {
  slug: SystemSlug;
  name: string;
  tagline: string;
  title: string;
  statusLabel: string;
};

/** Pick a project on one side, turn its model over on the other. */
export default function SpatialShowcase({ items }: { items: ShowcaseItem[] }) {
  const [index, setIndex] = useState(0);
  const active = items[index];

  return (
    <div className="grid items-start gap-6 md:grid-cols-2 lg:grid-cols-[0.82fr_1fr] lg:gap-14">
      <ol className="project-switcher order-2 md:order-1" aria-label="Featured projects">
        {items.map((item, position) => {
          const open = index === position;
          return (
            <li key={item.slug} data-open={open || undefined} className="showcase-item border-t border-line last:border-b">
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`showcase-${item.slug}`}
                  onClick={() => setIndex(position)}
                  className="showcase-button flex min-h-14 w-full items-center justify-between gap-4 text-left lg:min-h-[4.25rem]"
                >
                  <ViewTransition name={open ? `title-${item.slug}` : undefined} share="text-morph" default="none">
                    <span className="showcase-name text-[1.35rem] font-semibold tracking-tight lg:text-[1.7rem]">{item.name}</span>
                  </ViewTransition>
                  <span className="shrink-0 text-sm text-subtle">{item.statusLabel}</span>
                </button>
              </h3>
              <div id={`showcase-${item.slug}`} className="showcase-panel" inert={!open}>
                <div className="min-h-0 overflow-hidden">
                  <p className="max-w-[44ch] text-muted">{item.tagline}</p>
                  <Link href={`/work/${item.slug}`} transitionTypes={["nav-forward"]} className="group mt-1 mb-4 inline-flex min-h-11 items-center gap-2 font-medium">
                    <span className="link">
                      Case study<span className="sr-only">: {item.name}</span>
                    </span>
                    <ArrowRight />
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <noscript>
        <ul className="border-t border-line" aria-label="Featured case studies">
          {items.map((item) => (
            <li key={item.slug} className="border-b border-line">
              <Link href={`/work/${item.slug}`} className="group flex min-h-14 items-center justify-between">
                {item.name} <ArrowUpRight />
              </Link>
            </li>
          ))}
        </ul>
      </noscript>

      <ViewTransition name={`model-${active.slug}`} share="morph" default="none">
        <figure className="unfold inverted order-1 min-w-0 md:order-2 md:self-start">
          <SystemSculpture slug={active.slug} title={active.title} className="stage-home" />
          <figcaption className="flex justify-between gap-4 px-4 pb-4 text-xs text-subtle sm:px-5 sm:pb-5">
            <span>{active.title}</span>
            <span>Illustrative model</span>
          </figcaption>
        </figure>
      </ViewTransition>
    </div>
  );
}
