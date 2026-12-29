"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useMotionEnabled } from "@/components/motion/motion";
import type { SimulationSpec } from "@/content/simulations";
import { stages } from "./stages";

const STEP_MS = 2400;
const LAST_STEP_MS = 3800;

type Props = {
  slug: string;
  name: string;
  spec: SimulationSpec;
  /** Decorative preview: no controls, hidden from assistive technology. */
  compact?: boolean;
};

function subscribeVisibility(update: () => void) {
  document.addEventListener("visibilitychange", update);
  return () => document.removeEventListener("visibilitychange", update);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/**
 * Plays a project's simulation while it is on screen. It loops through the
 * steps in src/content/simulations.ts; the drawing reacts to the current step.
 * Auto-play stops when the visitor pauses motion site-wide or prefers reduced
 * motion — the steps can still be walked through by hand.
 */
export default function Simulation({ slug, name, spec, compact = false }: Props) {
  const Stage = stages[slug];
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [inView, setInView] = useState(false);
  const [choice, setChoice] = useState<boolean | null>(null); // explicit play/pause from the visitor
  const motion = useMotionEnabled();
  const count = spec.steps.length;
  const tabVisible = useSyncExternalStore(subscribeVisibility, () => !document.hidden, () => false);
  const playing = motion && (choice ?? true);
  const running = playing && inView && tabVisible;
  const current = spec.steps[step];
  const stepMs = step === count - 1 ? LAST_STEP_MS : STEP_MS;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.25), { threshold: 0.25 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setStep((value) => (value + 1) % count), stepMs);
    return () => window.clearTimeout(timer);
  }, [running, step, count, stepMs]);

  if (!Stage) return null;

  if (compact) {
    return (
      <div ref={ref} aria-hidden="true" className={`frame-ticks border border-line bg-bg p-3 sm:p-4 ${running ? "" : "sim-paused"}`}>
        <div className="draft-grid"><Stage step={step} /></div>
        <p className="mt-2 flex items-baseline justify-between gap-3 font-mono text-[0.68rem] uppercase tracking-[0.08em] text-subtle">
          <span key={step} className="sim-step-in text-fg">
            {pad(step + 1)} — {current.title}
          </span>
          <span>Simulation</span>
        </p>
      </div>
    );
  }

  const go = (target: number) => {
    setChoice(false);
    setStep((target + count) % count);
  };

  return (
    <figure className="frame-ticks border border-line-strong">
      <div ref={ref} className={`grid lg:grid-cols-[minmax(0,1fr)_17rem] ${running ? "" : "sim-paused"}`}>
        <div className="draft-grid flex items-center p-4 sm:p-8" role="img" aria-label={`${name} — ${spec.title}. Step ${step + 1} of ${count}: ${current.title}. ${current.detail}`}>
          <div className="mx-auto w-full max-w-[44rem]">
            <Stage step={step} />
          </div>
        </div>

        <div className="flex flex-col border-t border-line p-5 lg:border-l lg:border-t-0">
          <p className="label">
            Step {pad(step + 1)} / {pad(count)}
          </p>
          <div aria-live={playing ? "off" : "polite"} aria-atomic="true" className="mt-3 min-h-[7.5rem] lg:min-h-[9.5rem]">
            <div key={step} className="sim-step-in">
              <p className="font-semibold">{current.title}</p>
              <p className="mt-2 text-[0.92rem] leading-relaxed text-muted">{current.detail}</p>
            </div>
          </div>

          <ol className="mt-5 flex gap-1 lg:mt-auto" aria-label="Simulation steps">
            {spec.steps.map((item, index) => (
              <li key={item.title} className="flex-1">
                <button
                  type="button"
                  onClick={() => go(index)}
                  aria-label={`Step ${index + 1}: ${item.title}`}
                  aria-current={index === step ? "step" : undefined}
                  className="group flex h-11 w-full items-center"
                >
                  <span aria-hidden="true" className={`relative block h-[3px] w-full ${index < step || (!running && index === step) ? "bg-fg" : "bg-line group-hover:bg-subtle"}`}>
                    {running && index === step && (
                      <span key={step} className="sim-timer absolute inset-0 bg-fg" style={{ "--step-ms": `${stepMs}ms` } as CSSProperties} />
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setChoice(!playing)}
              disabled={!motion}
              title={motion ? undefined : "Turn on site animations to autoplay"}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 border border-line-strong px-3 text-sm font-medium transition-colors enabled:hover:bg-fg enabled:hover:text-bg disabled:border-line disabled:text-subtle"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-3.5" fill="currentColor">
                {playing ? <path d="M5 3.5h3.5v13H5zM11.5 3.5H15v13h-3.5z" /> : <path d="M6 3.5v13l10-6.5z" />}
              </svg>
              {playing ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={() => go(step - 1)} aria-label="Previous step" className="inline-flex size-11 items-center justify-center border border-line-strong transition-colors hover:bg-fg hover:text-bg">
              <span aria-hidden="true">←</span>
            </button>
            <button type="button" onClick={() => go(step + 1)} aria-label="Next step" className="inline-flex size-11 items-center justify-center border border-line-strong transition-colors hover:bg-fg hover:text-bg">
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
      <figcaption className="border-t border-line px-5 py-3 text-xs leading-relaxed text-subtle">{spec.disclaimer}</figcaption>
    </figure>
  );
}
