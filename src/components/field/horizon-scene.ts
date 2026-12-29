// The footer landscape: rows of dots running out to a horizon. Ridges hide what is
// behind them, and the ground rises under the cursor. Imported lazily on the client.
import { BufferAttribute, BufferGeometry, Mesh, PerspectiveCamera, Plane, PlaneGeometry, Points, Raycaster, Scene, ShaderMaterial, Vector2, Vector3 } from "three";
import { createStage, damp, type StageHandle } from "@/components/three/stage";

const FOV = 24;
const WIDTH = 34;
const NEAR = 3.2;
const FAR = -17;
const START_TIME = 9;

const HEIGHT = /* glsl */ `
uniform float uTime;
uniform vec3 uPointer; // x, z, strength

float height(vec2 p) {
  float far = 1.0 - smoothstep(${FAR.toFixed(1)}, ${NEAR.toFixed(1)}, p.y);
  float h = sin(p.x * 0.44 + uTime * 0.2) * 0.4;
  h += sin(p.x * 0.27 - p.y * 0.62 + uTime * 0.27) * 0.42;
  h += sin(p.y * 0.98 + p.x * 0.36 - uTime * 0.33) * 0.2;
  h += sin(p.x * 1.15 - p.y * 0.4 + uTime * 0.18) * 0.09;
  h *= 0.35 + far * 1.35;
  vec2 d = p - uPointer.xy;
  return h + exp(-dot(d, d) * 0.42) * uPointer.z;
}
`;

const DOTS_VERTEX = /* glsl */ `
${HEIGHT}
uniform float uScale;
uniform float uGap;
uniform float uDark;
varying float vAlpha;
varying float vSize;

void main() {
  vec2 p = position.xz;
  float h = height(p);
  const float e = 0.08;
  vec3 n = normalize(vec3(h - height(p + vec2(e, 0.0)), e, h - height(p + vec2(0.0, e))));
  vec4 view = modelViewMatrix * vec4(p.x, h, p.y, 1.0);
  gl_Position = projectionMatrix * view;

  float lit = smoothstep(0.35, 0.98, 0.5 + 0.5 * dot(n, normalize(vec3(-0.75, 0.42, 0.35))));
  float ink = mix(1.0 - lit, lit, uDark);
  float gap = uGap * uScale / -view.z;
  // Ground seen edge-on packs its rows together, so its dots shrink with the angle.
  float open = clamp(dot(n, normalize(cameraPosition - vec3(p.x, h, p.y))) * 2.1, 0.0, 1.0);
  float pixels = gap * mix(0.13, 0.78, ink * ink) * mix(0.35, 1.0, open);
  vSize = max(pixels, 1.4);
  // Far rows would merge into a grey band, so they thin out into the distance.
  float distant = smoothstep(${FAR.toFixed(1)}, ${(FAR + 11).toFixed(1)}, p.y);
  // The nearest rows dissolve before the edge of the picture.
  float close = smoothstep(-1.0, -0.42, gl_Position.y / gl_Position.w);
  vAlpha = min(1.0, (pixels * pixels) / 1.96) * distant * close;
  gl_PointSize = vSize + 1.0;
}
`;

const DOTS_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
varying float vAlpha;
varying float vSize;
void main() {
  float d = length(gl_PointCoord - 0.5) * (vSize + 1.0);
  float alpha = (1.0 - smoothstep(vSize * 0.5 - 0.5, vSize * 0.5 + 0.5, d)) * vAlpha;
  if (alpha < 0.02) discard;
  gl_FragColor = vec4(uInk, alpha);
}
`;

const GROUND_VERTEX = /* glsl */ `
${HEIGHT}
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, height(position.xz) - 0.05, position.z, 1.0);
}
`;

const GROUND_FRAGMENT = /* glsl */ `void main() { gl_FragColor = vec4(0.0); }`;

export function createHorizon(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  options: { motion: boolean; context?: WebGL2RenderingContext },
): StageHandle {
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);

  const compact = host.clientWidth < 640;
  const columns = compact ? 150 : 236;
  const gap = (compact ? WIDTH * 0.5 : WIDTH) / columns;
  const rowGap = gap * 0.87;
  const rows = Math.floor((NEAR - FAR) / rowGap);
  const positions = new Float32Array(columns * rows * 3);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const i = (row * columns + column) * 3;
      positions[i] = (column - (columns - 1) / 2 + (row % 2) * 0.5) * gap;
      positions[i + 2] = NEAR - row * rowGap;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));

  const shared = { uTime: { value: START_TIME }, uPointer: { value: new Vector3(0, -3, 0) } };
  const uniforms = { ...shared, uScale: { value: 1 }, uGap: { value: gap }, uDark: { value: 1 }, uInk: { value: new Vector3(1, 1, 1) } };
  const material = new ShaderMaterial({ uniforms, vertexShader: DOTS_VERTEX, fragmentShader: DOTS_FRAGMENT, transparent: true, depthWrite: false });
  const dots = new Points(geometry, material);
  dots.frustumCulled = false;
  dots.renderOrder = 1;

  const groundGeometry = new PlaneGeometry(WIDTH + 2, NEAR - FAR, 150, 90).rotateX(-Math.PI / 2).translate(0, 0, (NEAR + FAR) / 2);
  const groundMaterial = new ShaderMaterial({ uniforms: shared, vertexShader: GROUND_VERTEX, fragmentShader: GROUND_FRAGMENT, colorWrite: false });
  const ground = new Mesh(groundGeometry, groundMaterial);
  ground.frustumCulled = false;
  scene.add(ground, dots);

  // Links sit above the landscape, so the cursor is followed across the whole footer.
  const surface = host.closest("footer") ?? host;
  const cursor = new Vector2();
  const sway = new Vector2();
  const ray = new Raycaster();
  const sea = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3(0, 0, -3);
  let present = false;

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !stage.isRunning()) return;
    const box = host.getBoundingClientRect();
    cursor.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(cursor, camera);
    present = ray.ray.intersectPlane(sea, hit) !== null && hit.z > FAR * 0.7;
  };
  const onLeave = () => { present = false; };
  surface.addEventListener("pointermove", onMove as EventListener, { passive: true });
  surface.addEventListener("pointerleave", onLeave);

  const stage = createStage({
    canvas,
    host,
    context: options.context,
    scene,
    camera,
    startTime: START_TIME,
    motion: options.motion,
    onTheme(ink, _paper, dark) {
      uniforms.uInk.value.set(ink.r, ink.g, ink.b);
      uniforms.uDark.value = dark ? 1 : 0;
    },
    onResize(_width, height, ratio) {
      uniforms.uScale.value = (height * ratio) / (2 * Math.tan((FOV * Math.PI) / 360));
    },
    onFrame(dt, time) {
      const pointer = shared.uPointer.value;
      shared.uTime.value = time;
      if (present) {
        // Appear where the cursor is rather than sliding in from the last place.
        const speed = pointer.z < 0.04 ? 60 : 5;
        pointer.x = damp(pointer.x, hit.x, speed, dt);
        pointer.y = damp(pointer.y, hit.z, speed, dt);
      }
      pointer.z = damp(pointer.z, present ? 0.85 : 0, present ? 3.5 : 2, dt);
      sway.x = damp(sway.x, present ? cursor.x : 0, 2.2, dt);
      camera.position.set(sway.x * 0.5, 2.5, 8.6);
      camera.lookAt(sway.x * 0.9, 0.35, -4);
    },
    onHide: onLeave,
    onDispose() {
      surface.removeEventListener("pointermove", onMove as EventListener);
      surface.removeEventListener("pointerleave", onLeave);
      geometry.dispose();
      material.dispose();
      groundGeometry.dispose();
      groundMaterial.dispose();
    },
  });

  return { setMotion: stage.setMotion, dispose: stage.dispose };
}
