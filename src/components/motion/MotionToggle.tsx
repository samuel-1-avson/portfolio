"use client";

import { setMotionPaused, useMotionPaused } from "./motion";

/** Pauses or resumes every animation on the site (3D field, simulations, transitions). */
export default function MotionToggle({ className = "" }: { className?: string }) {
  const paused = useMotionPaused();
  return (
    <button
      type="button"
      onClick={() => setMotionPaused(!paused)}
      aria-pressed={paused}
      aria-label="Pause animations"
      title={paused ? "Resume animations" : "Pause animations"}
      className={`no-js-hide inline-flex size-11 items-center justify-center text-fg transition-opacity hover:opacity-60 ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-[1.05rem]" fill="currentColor">
        {paused ? <path d="M6 3.5v13l10-6.5z" /> : <path d="M5 3.5h3.5v13H5zM11.5 3.5H15v13h-3.5z" />}
      </svg>
    </button>
  );
}
