"use client";

import Poster from "@/components/three/Poster";
import { useVisualScene } from "@/components/three/useVisualScene";
import type { StageHandle } from "@/components/three/stage";

async function loadHorizon() {
  const { createHorizon } = await import("./horizon-scene");
  return (canvas: HTMLCanvasElement, host: HTMLDivElement, context: WebGL2RenderingContext) => createHorizon(canvas, host, { motion: true, context });
}

/** Decorative landscape along the bottom of every page. */
export default function HorizonField() {
  const { hostRef, canvasRef, ready } = useVisualScene<null, StageHandle>(null, loadHorizon);
  return (
    <div ref={hostRef} data-ready={ready || undefined} aria-hidden="true" className="field field-horizon">
      <Poster name="horizon" cover />
      <canvas ref={canvasRef} />
    </div>
  );
}
