"use client";

import { useEffect, useRef, useState } from "react";
import type { SimulationSpec } from "@/content/simulations";

type Props = { slug: string; name: string; spec: SimulationSpec; compact?: boolean };
type Player = (typeof import("./Simulation"))["default"];

export default function LazySimulation({ compact = false, ...props }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [Player, setPlayer] = useState<Player | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let cancelled = false;
    const load = () => {
      void import("./Simulation").then(({ default: Simulation }) => {
        if (!cancelled) setPlayer(() => Simulation);
      }).catch(() => {
        // Keep the initial step and the case-study text if the chunk fails.
      });
    };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer?.disconnect();
      load();
    }, { rootMargin: "300px 0px" });
    if (observer) observer.observe(node);
    else load();
    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, []);

  const { spec } = props;
  return (
    <div ref={ref}>
      {Player ? <Player {...props} compact={compact} /> : compact ? (
        <div className="frame-ticks border border-line bg-bg p-3 sm:p-4" aria-hidden="true">
          <div className="draft-grid grid aspect-[480/300] place-items-center"><p className="label">{spec.title}</p></div>
          <p className="mt-2 text-right font-mono text-[0.68rem] uppercase tracking-[0.08em] text-subtle">Simulation</p>
        </div>
      ) : (
        <figure className="frame-ticks no-js-hide border border-line-strong">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_17rem]">
            <div className="draft-grid flex items-center p-4 sm:p-8" aria-hidden="true">
              <div className="mx-auto aspect-[480/300] w-full max-w-[44rem]" />
            </div>
            <div className="min-h-[17rem] border-t border-line p-5 lg:border-l lg:border-t-0">
              <p className="label">Step 01 / {String(spec.steps.length).padStart(2, "0")}</p>
              <p className="mt-3 font-semibold">{spec.steps[0].title}</p>
              <p className="mt-2 text-[0.92rem] text-muted">{spec.steps[0].detail}</p>
            </div>
          </div>
          <figcaption className="border-t border-line px-5 py-3 text-xs text-subtle">{spec.disclaimer}</figcaption>
        </figure>
      )}
      {!compact && (
        <noscript>
          <ol className="space-y-4 border-y border-line py-5">
            {spec.steps.map((step) => <li key={step.title}><strong>{step.title}.</strong> {step.detail}</li>)}
          </ol>
          <p className="mt-3 text-sm text-subtle">{spec.disclaimer}</p>
        </noscript>
      )}
    </div>
  );
}
