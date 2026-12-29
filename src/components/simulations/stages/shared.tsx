import type { CSSProperties, ReactNode } from "react";

// Building blocks for the monochrome simulation drawings. Every stage is a
// 480×300 SVG driven only by the current step; CSS transitions do the tweening,
// so with reduced motion the drawing simply jumps between states.

export type StageProps = { step: number };

export function Stage({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 480 300" className="sim block h-auto w-full" focusable="false" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Opacity for an element that appears at some step, with an optional stagger. */
export function show(visible: boolean, delay = 0, hidden = 0): CSSProperties {
  return { opacity: visible ? 1 : hidden, transitionDelay: visible ? `${delay}ms` : "0ms" };
}

/** Solid ink when on, paper when off. */
export function ink(on: boolean, delay = 0): CSSProperties {
  return { fill: on ? "var(--fg)" : "var(--bg)", transitionDelay: on ? `${delay}ms` : "0ms" };
}

type Box = { x: number; y: number; w: number; h: number };

export function Panel({ x, y, w, h, dashed = false, strong = false, rx = 0 }: Box & { dashed?: boolean; strong?: boolean; rx?: number }) {
  return (
    <rect
      x={x + 0.5}
      y={y + 0.5}
      width={w}
      height={h}
      rx={rx}
      className="sim-t sim-line"
      strokeWidth={strong ? 2.25 : 1}
      strokeDasharray={dashed ? "3 3" : undefined}
    />
  );
}

type TextProps = { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end"; style?: CSSProperties; className?: string };

export function Heading({ x, y, children, anchor }: TextProps) {
  return (
    <text x={x} y={y} textAnchor={anchor} className="sim-h">
      {children}
    </text>
  );
}

export function Strong({ x, y, children, anchor, style, className = "" }: TextProps) {
  return (
    <text x={x} y={y} textAnchor={anchor} style={style} className={`sim-t sim-b ${className}`}>
      {children}
    </text>
  );
}

export function Note({ x, y, children, anchor, style, className = "" }: TextProps) {
  return (
    <text x={x} y={y} textAnchor={anchor} style={style} className={`sim-t ${className}`}>
      {children}
    </text>
  );
}

export type FlowState = "idle" | "flow" | "done" | "hidden";

/** A connector: faint dashes when idle, marching dashes while data moves, solid once done. */
export function Flow({ d, state }: { d: string; state: FlowState }) {
  return (
    <>
      <path
        d={d}
        className={`sim-t sim-wire ${state === "flow" ? "sim-flow" : ""}`}
        strokeDasharray={state === "done" ? undefined : "4 4"}
        style={{ opacity: state === "hidden" ? 0 : state === "idle" ? 0.28 : 1 }}
      />
      {state === "flow" && <circle r={2.65} className="sim-pulse" style={{ offsetPath: `path("${d}")` }} />}
    </>
  );
}

const ARROWS = {
  right: "M-5 -3.5L0 0L-5 3.5Z",
  left: "M5 -3.5L0 0L5 3.5Z",
  down: "M-3.5 -5L0 0L3.5 -5Z",
  up: "M-3.5 5L0 0L3.5 5Z",
} as const;

export function Arrow({ x, y, dir, style }: { x: number; y: number; dir: keyof typeof ARROWS; style?: CSSProperties }) {
  return <path d={ARROWS[dir]} transform={`translate(${x} ${y})`} className="sim-t sim-fg" style={style} />;
}

export function Check({ x, y, style, inverted = false }: { x: number; y: number; style?: CSSProperties; inverted?: boolean }) {
  return (
    <path
      d="M0 4.5L3 7.5L9 0.5"
      transform={`translate(${x} ${y})`}
      className="sim-t sim-wire"
      strokeWidth={1.6}
      style={{ ...style, stroke: inverted ? "var(--bg)" : undefined }}
    />
  );
}

/** Thin progress bar: an outlined track with an ink fill that grows from the left. */
export function Bar({ x, y, w, h = 5, progress, duration = 900, delay = 0 }: { x: number; y: number; w: number; h?: number; progress: number; duration?: number; delay?: number }) {
  return (
    <g>
      <rect x={x + 0.5} y={y + 0.5} width={w} height={h} className="sim-line" />
      <rect
        x={x}
        y={y}
        width={w}
        height={h + 1}
        className="sim-t sim-bar sim-fg"
        style={{ transform: `scaleX(${progress})`, transitionDuration: `${duration}ms`, transitionDelay: progress > 0 ? `${delay}ms` : "0ms" }}
      />
    </g>
  );
}
