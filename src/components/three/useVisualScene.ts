"use client";

import { useEffect, useRef, useState } from "react";
import { isMotionEnabled, useMotionEnabled } from "@/components/motion/motion";

type SceneHandle = { dispose: () => void; setMotion: (enabled: boolean) => void };
type SceneFactory<Selection, Handle> = (
  canvas: HTMLCanvasElement,
  host: HTMLDivElement,
  context: WebGL2RenderingContext,
  selection: Selection,
) => Handle;
type ConnectionAwareNavigator = Navigator & { connection?: { saveData?: boolean } };
const WAKE_EVENTS = ["pointermove", "pointerdown", "keydown", "scroll"] as const;

/** Leaves the poster in place until a visible, activated canvas has drawn. */
export function useVisualScene<Selection, Handle extends SceneHandle>(
  initial: Selection,
  load: () => Promise<SceneFactory<Selection, Handle>>,
  antialias = false,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<Handle | null>(null);
  const selectionRef = useRef(initial);
  const recheckRef = useRef<(() => void) | null>(null);
  const [ready, setReady] = useState(false);
  const motion = useMotionEnabled();

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || typeof IntersectionObserver === "undefined") return;
    if ((navigator as ConnectionAwareNavigator).connection?.saveData) return;

    let cancelled = false;
    let loading = false;
    let unavailable = false;
    let near = false;
    let awake = navigator.userActivation?.hasBeenActive ?? false;

    const check = async () => {
      if (cancelled || loading || unavailable || handleRef.current || !near || !awake || document.hidden || !isMotionEnabled()) return;
      loading = true;
      try {
        const create = await load();
        if (cancelled || !near || document.hidden || !isMotionEnabled()) return;
        const context = canvas.getContext("webgl2", { alpha: true, antialias, powerPreference: "low-power" });
        if (!context) {
          unavailable = true;
          return;
        }
        handleRef.current = create(canvas, host, context, selectionRef.current);
        setReady(true);
      } catch {
        unavailable = true;
        // A lost context or failed chunk leaves the original artwork usable.
      } finally {
        loading = false;
        if (unavailable || handleRef.current) observer.disconnect();
      }
    };

    const wake = () => {
      awake = true;
      for (const event of WAKE_EVENTS) window.removeEventListener(event, wake);
      void check();
    };
    const refresh = () => void check();
    const observer = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      refresh();
    }, { rootMargin: "120px 0px" });
    const lost = () => {
      unavailable = true;
      handleRef.current?.dispose();
      handleRef.current = null;
      setReady(false);
    };

    recheckRef.current = refresh;
    observer.observe(host);
    if (!awake) for (const event of WAKE_EVENTS) window.addEventListener(event, wake, { passive: true });
    document.addEventListener("visibilitychange", refresh);
    canvas.addEventListener("webglcontextlost", lost);

    return () => {
      cancelled = true;
      observer.disconnect();
      for (const event of WAKE_EVENTS) window.removeEventListener(event, wake);
      document.removeEventListener("visibilitychange", refresh);
      canvas.removeEventListener("webglcontextlost", lost);
      recheckRef.current = null;
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, [load, antialias]);

  useEffect(() => {
    handleRef.current?.setMotion(motion);
    if (motion) recheckRef.current?.();
  }, [motion]);

  // Pausing freezes the canvas on its last frame; only a missing canvas shows the poster.
  return { hostRef, canvasRef, handleRef, selectionRef, ready, live: ready && motion };
}
