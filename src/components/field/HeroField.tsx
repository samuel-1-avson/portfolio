"use client";

import { useEffect, useState } from "react";
import Poster from "@/components/three/Poster";
import { useVisualScene } from "@/components/three/useVisualScene";
import type { FieldHandle, FieldMode } from "./field-scene";

const FORMS: { id: FieldMode; label: string; description: string }[] = [
  { id: "knot", label: "Knot", description: "A knotted ring drawn in dots" },
  { id: "orbit", label: "Orbit", description: "A sphere with two crossing rings, drawn in dots" },
  { id: "terrain", label: "Terrain", description: "A rolling landscape drawn in dots" },
];
const FIRST = FORMS[0].id;
const HOLD_MS = 11_000;

async function loadField() {
  const { createField } = await import("./field-scene");
  return (canvas: HTMLCanvasElement, host: HTMLDivElement, context: WebGL2RenderingContext, mode: FieldMode): FieldHandle =>
    createField(canvas, host, { motion: true, initialMode: mode, context });
}

export default function HeroField({ className = "" }: { className?: string }) {
  const [mode, setMode] = useState<FieldMode>(FIRST);
  const [chosen, setChosen] = useState(false);
  const { hostRef, canvasRef, handleRef, selectionRef, ready, live } = useVisualScene<FieldMode, FieldHandle>(mode, loadField);
  const active = FORMS.find((form) => form.id === mode) ?? FORMS[0];

  // The form changes by itself until the visitor picks one or takes hold of it.
  useEffect(() => {
    if (!live || chosen) return;
    const timer = setTimeout(() => {
      if (document.hidden) return;
      const next = FORMS[(FORMS.findIndex((form) => form.id === mode) + 1) % FORMS.length].id;
      selectionRef.current = next;
      handleRef.current?.setMode(next);
      setMode(next);
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [live, chosen, mode, handleRef, selectionRef]);

  return (
    <figure className={className}>
      <div
        ref={hostRef}
        data-ready={ready || undefined}
        data-live={live || undefined}
        className="field field-hero recede"
        role="img"
        aria-label={active.description}
        onPointerDown={() => setChosen(true)}
      >
        {/* The largest element on the home page, so it must not wait behind scripts. */}
        <Poster name={`field-${ready ? FIRST : mode}`} priority />
        <canvas ref={canvasRef} aria-hidden="true" />
      </div>
      <figcaption role="group" aria-label="Shape" className="field-mode-picker mt-1 flex justify-center">
        {FORMS.map((form) => (
          <button
            key={form.id}
            type="button"
            aria-pressed={mode === form.id}
            onClick={() => {
              setChosen(true);
              setMode(form.id);
              selectionRef.current = form.id;
              handleRef.current?.setMode(form.id);
            }}
            className="field-mode min-h-11 px-4 text-sm"
          >
            <span>{form.label}</span>
          </button>
        ))}
      </figcaption>
    </figure>
  );
}
