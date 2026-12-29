"use client";

import Image from "next/image";
import { useState } from "react";
import { useVisualScene } from "@/components/three/useVisualScene";
import type { FieldHandle, FieldMode } from "./field-scene";

const modes = [
  { id: "torus", label: "Torus", description: "Twisted ring", hint: "Drag to turn" },
  { id: "sphere", label: "Orbit", description: "Sphere with crossing rings", hint: "Drag to turn" },
  { id: "topology", label: "Terrain", description: "Halftone topography", hint: "Tap for a ripple" },
] as const;

async function loadField() {
  const { createField } = await import("./field-scene");
  return (canvas: HTMLCanvasElement, host: HTMLDivElement, context: WebGL2RenderingContext, mode: FieldMode): FieldHandle =>
    createField(canvas, host, { variant: "hero", motion: true, initialMode: mode, context });
}

function HeroField({ className }: { className: string }) {
  const [mode, setMode] = useState<FieldMode>("torus");
  const { hostRef, canvasRef, handleRef, selectionRef, live } = useVisualScene<FieldMode, FieldHandle>(mode, loadField);
  const index = modes.findIndex((item) => item.id === mode);
  const active = modes[index];

  return (
    <figure aria-label="Field studies" className={`frame-ticks border border-line ${className}`}>
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
        <span className="label text-fg">Field studies</span>
        <span className="label">0{index + 1} / 03</span>
      </div>
      <div
        ref={hostRef}
        data-ready={live ? "true" : undefined}
        data-mode={mode}
        className="field field-hero draft-grid"
        role="img"
        aria-label={active.description}
      >
        {/* The largest element on the home page, so it must not wait behind scripts. */}
        <Image src={`/art/field-${mode}.webp`} alt="" fill unoptimized loading="eager" fetchPriority="high" className="artwork-poster" />
        <canvas ref={canvasRef} aria-hidden="true" />
      </div>
      <figcaption className="flex min-h-12 items-center justify-between gap-3 border-t border-line pr-3 sm:pr-5">
        <div role="group" aria-label="Field geometry" className="field-mode-picker flex">
          {modes.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={mode === item.id}
              onClick={() => {
                selectionRef.current = item.id;
                setMode(item.id);
                handleRef.current?.setMode(item.id);
              }}
              className="field-mode min-h-11 px-3 font-mono text-xs text-muted sm:px-4"
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="hidden text-right font-mono text-[0.65rem] uppercase tracking-wider text-subtle min-[375px]:inline">
          {live ? active.hint : active.description}
        </span>
      </figcaption>
    </figure>
  );
}

export default function FieldBackdrop({ variant, className = "" }: { variant: "hero" | "footer"; className?: string }) {
  return variant === "hero" ? (
    <HeroField className={className} />
  ) : (
    <div aria-hidden="true" className={`field-footer pointer-events-none ${className}`}>
      <Image src="/art/field-topology.webp" alt="" fill unoptimized className="artwork-poster object-cover" />
    </div>
  );
}
