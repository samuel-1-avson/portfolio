import Image from "next/image";
import type { RefObject } from "react";
import type { SystemSlug } from "@/content/spatial";

/** The poster and live model share the same frame, so loading cannot move the page. */
export default function SystemSculpture({
  slug,
  title,
  live,
  hostRef,
  canvasRef,
}: {
  slug: SystemSlug;
  title: string;
  live: boolean;
  hostRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  return (
    <div
      ref={hostRef}
      data-ready={live ? "true" : undefined}
      className="stage-3d draft-grid"
      role="img"
      aria-label={`Illustrative model: ${title}`}
    >
      <Image src={`/art/${slug}.webp`} alt="" fill unoptimized className="artwork-poster" />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
