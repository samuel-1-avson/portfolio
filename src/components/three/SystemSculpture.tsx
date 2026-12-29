"use client";

import { useEffect } from "react";
import type { SystemSlug } from "@/content/spatial";
import Poster from "./Poster";
import type { SculptureHandle } from "./system-scenes";
import { useVisualScene } from "./useVisualScene";

async function loadSculpture() {
  const { createSystemSculpture } = await import("./system-scenes");
  return (canvas: HTMLCanvasElement, host: HTMLDivElement, context: WebGL2RenderingContext, slug: SystemSlug): SculptureHandle =>
    createSystemSculpture(canvas, host, { slug, motion: true, context });
}

type Props = { slug: SystemSlug; title: string; priority?: boolean; className?: string };

/**
 * One system model. The poster and the live canvas share a frame, so loading
 * cannot move the page. Changing `slug` takes one model apart and builds the next.
 */
export default function SystemSculpture({ slug, title, priority, className = "" }: Props) {
  const { hostRef, canvasRef, handleRef, selectionRef, ready, live } = useVisualScene<SystemSlug, SculptureHandle>(slug, loadSculpture, true);

  useEffect(() => {
    selectionRef.current = slug;
    handleRef.current?.setSystem(slug);
  }, [slug, handleRef, selectionRef]);

  return (
    <div
      ref={hostRef}
      data-ready={ready || undefined}
      data-live={live || undefined}
      className={`field ${className}`}
      role="img"
      aria-label={`Illustrative model: ${title}`}
    >
      <Poster name={slug} inverted priority={priority} />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
