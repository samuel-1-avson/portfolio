"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, ButtonLink } from "@/components/ui/primitives";
import type { SystemSlug } from "@/content/spatial";
import SystemSculpture from "./SystemSculpture";
import type { SculptureHandle } from "./system-scenes";
import { useVisualScene } from "./useVisualScene";

type ShowcaseItem = {
  slug: SystemSlug;
  name: string;
  tagline: string;
  title: string;
  detail: string;
  statusLabel: string;
};

async function loadSculpture() {
  const { createSystemSculpture } = await import("./system-scenes");
  return (canvas: HTMLCanvasElement, host: HTMLDivElement, context: WebGL2RenderingContext, slug: SystemSlug): SculptureHandle =>
    createSystemSculpture(canvas, host, { slug, motion: true, context });
}

export default function SpatialShowcase({ items }: { items: ShowcaseItem[] }) {
  const [index, setIndex] = useState(0);
  const active = items[index];
  const { hostRef, canvasRef, handleRef, selectionRef, live } = useVisualScene<SystemSlug, SculptureHandle>(active.slug, loadSculpture);

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-[0.72fr_1fr] lg:mt-11 lg:grid-cols-[0.7fr_1fr] lg:gap-12">
      <div className="flex flex-col">
        <ol className="project-switcher border-t border-line" aria-label="Choose a featured project">
          {items.map((item, position) => (
            <li key={item.slug} className="border-b border-line">
              <button
                type="button"
                aria-pressed={index === position}
                aria-controls="featured-model"
                onClick={() => {
                  setIndex(position);
                  selectionRef.current = item.slug;
                  handleRef.current?.setSystem(item.slug);
                }}
                className="work-selector group flex min-h-12 w-full items-center gap-3 px-3 text-left sm:px-4 md:min-h-16"
              >
                <span aria-hidden="true" className="selector-index font-mono text-xs">0{position + 1}</span>
                <span className="min-w-0 flex-1 font-medium tracking-tight sm:text-lg">{item.name}</span>
                <span className="selector-status text-right font-mono text-[0.65rem] uppercase tracking-wider">{item.statusLabel}</span>
                <ArrowRight className="selector-arrow size-3.5 shrink-0" />
              </button>
            </li>
          ))}
        </ol>
        <noscript>
          <ul className="border-t border-line" aria-label="Featured case studies">
            {items.map((item) => (
              <li key={item.slug} className="border-b border-line">
                <Link href={`/work/${item.slug}`} className="group flex min-h-11 items-center justify-between px-3">
                  {item.name} <ArrowUpRight />
                </Link>
              </li>
            ))}
          </ul>
        </noscript>
      </div>

      <figure id="featured-model" className="frame-ticks inverted min-w-0 border border-line">
        <div className="flex min-h-11 items-center justify-between gap-2 border-b border-line px-4 sm:px-5">
          <span className="label text-fg">{active.title}</span>
          <span className="label">{live ? "Drag to turn" : "Model study"}</span>
        </div>
        <SystemSculpture slug={active.slug} title={active.title} live={live} hostRef={hostRef} canvasRef={canvasRef} />
        <figcaption className="border-t border-line px-4 py-4 sm:px-5 sm:py-5">
          <div key={active.slug} className="sim-step-in">
            <p className="text-sm leading-relaxed text-muted">{active.tagline}</p>
            <p className="mt-1 text-xs text-subtle">{active.detail} Illustrative model.</p>
            <ButtonLink href={`/work/${active.slug}`} variant="ghost" className="mt-2 !px-0">
              Read the {active.name} case study <ArrowUpRight />
            </ButtonLink>
          </div>
        </figcaption>
      </figure>
    </div>
  );
}
