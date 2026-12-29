// Shared plumbing for every canvas on the site: size, theme colours, pausing,
// visibility and pointer input. The scenes only describe what to draw.
import { Color, type PerspectiveCamera, type Scene, WebGLRenderer } from "three";

const MAX_RATIO = 2;
const SAMPLE_FRAMES = 50;
const SLOW_FRAME = 1 / 40;

export type StageHandle = {
  setMotion: (enabled: boolean) => void;
  dispose: () => void;
};

export type Stage = StageHandle & {
  /** Draws one frame without advancing time. */
  redraw: () => void;
  /** True while frames are being produced. */
  isRunning: () => boolean;
};

type StageOptions = {
  canvas: HTMLCanvasElement;
  host: HTMLElement;
  context?: WebGL2RenderingContext;
  scene: Scene;
  camera: PerspectiveCamera;
  startTime: number;
  motion: boolean;
  onFrame: (dt: number, time: number) => void;
  onResize: (width: number, height: number, ratio: number) => void;
  onTheme: (ink: Color, paper: Color, dark: boolean) => void;
  onHide?: () => void;
  onDispose: () => void;
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function smoothstep(from: number, to: number, value: number) {
  const x = clamp((value - from) / (to - from), 0, 1);
  return x * x * (3 - 2 * x);
}

/** Frame-rate independent approach towards a target. */
export function damp(current: number, target: number, speed: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-dt * speed));
}

export function createStage(options: StageOptions): Stage {
  const { canvas, host, scene, camera } = options;
  const renderer = new WebGLRenderer({ canvas, context: options.context, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);

  const ink = new Color();
  const paper = new Color();
  let motion = options.motion;
  let visible = false;
  let disposed = false;
  let frame = 0;
  let time = options.startTime;
  let last = 0;
  let ratioCap = MAX_RATIO;
  let sampled = 0;
  let sampleTime = 0;

  const render = () => renderer.render(scene, camera);
  const redraw = () => {
    options.onFrame(0, time);
    render();
  };

  const syncTheme = () => {
    const style = getComputedStyle(host);
    ink.setStyle(style.color);
    paper.setStyle(style.getPropertyValue("--bg").trim() || "#ffffff");
    options.onTheme(ink, paper, ink.r > paper.r);
  };

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, ratioCap);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    options.onResize(width, height, ratio);
    camera.updateProjectionMatrix();
  };

  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  // A device that cannot keep up gets fewer pixels instead of fewer frames.
  const adapt = (elapsed: number) => {
    if (elapsed > 0.25) return;
    sampled += 1;
    sampleTime += elapsed;
    if (sampled < SAMPLE_FRAMES) return;
    if (sampleTime / sampled > SLOW_FRAME && ratioCap > 1) {
      ratioCap = Math.max(1, Math.min(ratioCap, window.devicePixelRatio || 1) * 0.72);
      resize();
    }
    sampled = 0;
    sampleTime = 0;
  };

  const tick = (now: number) => {
    frame = 0;
    if (disposed || !visible || !motion || document.hidden) return;
    const elapsed = (now - last) / 1000;
    const dt = clamp(elapsed, 0.001, 0.05);
    last = now;
    time += dt;
    adapt(elapsed);
    options.onFrame(dt, time);
    render();
    frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (frame || disposed || !visible || !motion || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const onVisibility = () => (document.hidden ? stop() : start());
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else {
      options.onHide?.();
      stop();
    }
  });
  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (!frame) redraw();
  });
  const themeObserver = new MutationObserver(() => {
    syncTheme();
    if (!frame) redraw();
  });

  syncTheme();
  resize();
  redraw();
  intersection.observe(host);
  resizeObserver.observe(host);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", onVisibility);

  return {
    redraw,
    isRunning: () => motion && visible && !document.hidden && !disposed,
    setMotion(enabled) {
      motion = enabled;
      if (enabled) start();
      else stop();
    },
    dispose() {
      disposed = true;
      stop();
      intersection.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      options.onDispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type Pointer = {
  /** Cursor over the canvas, -1 to 1, eased. Zero while it is elsewhere. */
  x: number;
  y: number;
  /** 0 to 1, eased: how present the cursor is. */
  presence: number;
  /** Rotation added by dragging, with inertia. */
  yaw: number;
  pitch: number;
  update: (dt: number) => void;
  reset: () => void;
  dispose: () => void;
};

/** Hover, drag-to-turn with inertia, and press. Vertical swipes still scroll the page. */
export function trackPointer(host: HTMLElement, options: { enabled: () => boolean; onPress?: (x: number, y: number) => void }): Pointer {
  let inside = false;
  let targetX = 0;
  let targetY = 0;
  let dragId: number | null = null;
  let lastX = 0;
  let lastY = 0;
  let yawTarget = 0;
  let pitchTarget = 0;
  let spin = 0;

  const locate = (event: PointerEvent) => {
    const box = host.getBoundingClientRect();
    targetX = ((event.clientX - box.left) / box.width) * 2 - 1;
    targetY = 1 - ((event.clientY - box.top) / box.height) * 2;
  };

  const onMove = (event: PointerEvent) => {
    if (!event.isPrimary || !options.enabled()) return;
    if (event.pointerId === dragId) {
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      yawTarget += dx * 0.009;
      // The further it is tipped, the harder it gets to tip further.
      pitchTarget += dy * 0.007 * (1 - Math.min(0.92, Math.abs(pitchTarget)));
      spin = dx * 0.0022;
    }
    if (event.pointerType === "touch") return;
    locate(event);
    inside = true;
  };

  const onDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || !options.enabled()) return;
    dragId = event.pointerId;
    host.setPointerCapture(event.pointerId);
    lastX = event.clientX;
    lastY = event.clientY;
    spin = 0;
    const box = host.getBoundingClientRect();
    options.onPress?.(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
  };

  const onLeave = () => { inside = false; };
  const onRelease = (event: PointerEvent) => {
    if (event.pointerId === dragId) dragId = null;
  };

  host.addEventListener("pointermove", onMove, { passive: true });
  host.addEventListener("pointerdown", onDown);
  host.addEventListener("pointerleave", onLeave);
  host.addEventListener("lostpointercapture", onRelease);

  const pointer: Pointer = {
    x: 0,
    y: 0,
    presence: 0,
    yaw: 0,
    pitch: 0,
    update(dt) {
      if (dragId === null) {
        yawTarget += spin * dt * 60;
        spin *= Math.pow(0.93, dt * 60);
        // Let go and it settles back to the angle it looks best from.
        pitchTarget = damp(pitchTarget, 0, 0.9, dt);
      }
      pointer.yaw = damp(pointer.yaw, yawTarget, 9, dt);
      pointer.pitch = damp(pointer.pitch, pitchTarget, 9, dt);
      pointer.x = damp(pointer.x, inside ? targetX : 0, 5, dt);
      pointer.y = damp(pointer.y, inside ? targetY : 0, 5, dt);
      pointer.presence = damp(pointer.presence, inside ? 1 : 0, 4, dt);
    },
    reset() {
      inside = false;
      spin = 0;
    },
    dispose() {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("lostpointercapture", onRelease);
    },
  };
  return pointer;
}
