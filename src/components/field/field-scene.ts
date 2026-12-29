// The 3D "ink field": ~22,000 points rendered as crisp monochrome halftone dots
// that morph smoothly on the GPU between three architectural 3D forms:
// 01 Topology (undulating contour terrain), 02 Torus (parametric twisted ribbon),
// and 03 Quorum (geodesic consensus sphere with astrolabe rings).
// Paired with whisper-thin architectural wireframes. Imported lazily on client.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineBasicMaterial,
  LineSegments,
  PerspectiveCamera,
  Plane,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

export type FieldVariant = "hero" | "footer";
export type FieldMode = "topology" | "torus" | "sphere";

export type FieldHandle = {
  dispose: () => void;
  setMotion: (enabled: boolean) => void;
  setMode: (mode: FieldMode) => void;
};

const MODE_INDEX: Record<FieldMode, number> = {
  topology: 0,
  torus: 1,
  sphere: 2,
};

type Preset = {
  camera: [number, number, number];
  target: [number, number, number];
  fov: number;
  width: number;
  depth: number;
  start: number;
  near: number;
  far: number;
  dot: number;
  opacity: number;
  amplitude: number;
};

const PRESETS: Record<FieldVariant, Preset> = {
  hero: {
    camera: [0, 4.6, 10.6],
    target: [0, -0.45, -8.5],
    fov: 35,
    width: 66,
    depth: 38,
    start: 5.5,
    near: 2.2,
    far: 42,
    dot: 0.104,
    opacity: 0.96,
    amplitude: 1.08,
  },
  footer: {
    camera: [-3, 3.4, 9],
    target: [2.5, 0.2, -8],
    fov: 42,
    width: 52,
    depth: 34,
    start: 5,
    near: 2.5,
    far: 36,
    dot: 0.094,
    opacity: 0.88,
    amplitude: 0.96,
  },
};

const RIPPLES = 4;

const VERTEX = /* glsl */ `
uniform float uTime;
uniform vec2 uPointer;
uniform vec3 uPointer3D;
uniform float uPointerStrength;
uniform vec3 uRipples[${RIPPLES}];
uniform float uScale;
uniform float uMaxSize;
uniform float uDot;
uniform float uNear;
uniform float uFar;
uniform float uHalfWidth;
uniform float uAmp;
uniform float uFromMode;
uniform float uToMode;
uniform float uMorph;
uniform vec2 uOrbit;

attribute vec3 aTorus;
attribute vec3 aSphere;
attribute float aSeed;
attribute float aRing;

varying float vAlpha;
varying float vContour;

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float swell(vec2 p, float t) {
  float h = sin(p.x * 0.36 + t * 0.54) * 0.48;
  h += sin(p.y * 0.5 - t * 0.43 + p.x * 0.12) * 0.38;
  h += sin((p.x * 0.78 + p.y * 0.62) * 0.32 + t * 0.31) * 0.42;
  h += cos(length(p - vec2(-8.0, -15.0)) * 0.58 - t * 0.68) * 0.22;
  return h;
}

vec3 evalTopology(vec3 basePos, out float crest, out float contour, out float edgeFade) {
  vec3 p = basePos;
  vec2 xz = p.xz;
  float h = swell(xz, uTime) * uAmp;

  // Fluid hydraulic pointer lift + concentric micro-rings.
  float d = distance(xz, uPointer);
  float bump = exp(-d * d * 0.14) * uPointerStrength;
  float lift = bump * 1.45 + sin(d * 2.5 - uTime * 3.4) * exp(-d * 0.4) * 0.24 * uPointerStrength;

  // Click shockwaves travel outward across the field.
  float shock = 0.0;
  for (int i = 0; i < ${RIPPLES}; i++) {
    float age = uTime - uRipples[i].z;
    if (age > 0.0 && age < 5.2) {
      float gap = distance(xz, uRipples[i].xy) - age * 4.6;
      float ring = exp(-gap * gap * 0.85) * (1.0 - age / 5.2);
      lift += ring * 0.92;
      shock += ring;
    }
  }

  p.y = h + lift;
  float elev = h + lift * 1.15;
  crest = smoothstep(-1.15, 1.35, elev);
  // Crisp topographic iso-contour ridge highlight.
  float band = abs(fract(elev * 1.35 + 0.5) * 2.0 - 1.0);
  contour = smoothstep(0.84, 0.99, band) * 0.42 + min(shock * 0.75, 0.6);
  edgeFade = 1.0 - smoothstep(uHalfWidth * 0.72, uHalfWidth, abs(basePos.x));
  return p;
}

vec3 evalTorus(vec3 torusPos, out float crest, out float contour) {
  vec3 p = torusPos;
  // Harmonic breathing ripple running around the twisted parametric ribbon.
  float angle = atan(p.z, p.x);
  float breath = sin(angle * 3.0 - uTime * 1.15 + aSeed * 1.4) * 0.14;
  p *= (1.0 + breath * 0.45);
  p.y += sin(angle * 2.0 + uTime * 0.85) * 0.12;

  // Shockwave pulse expanding from center on click.
  float shock = 0.0;
  for (int i = 0; i < ${RIPPLES}; i++) {
    float age = uTime - uRipples[i].z;
    if (age > 0.0 && age < 3.6) {
      float gap = length(p) - age * 2.3;
      float ring = exp(-gap * gap * 2.2) * (1.0 - age / 3.6);
      p += normalize(p + vec3(0.0001)) * ring * 0.42;
      shock += ring;
    }
  }

  // Interactive orbital rotation + continuous slow sculptural drift.
  p.yz = rot2(0.78 + uOrbit.y) * p.yz;
  p.xz = rot2(uTime * 0.24 + uOrbit.x) * p.xz;

  // Pointer repulsion in 3D space.
  float pd = distance(p, uPointer3D);
  float push = exp(-pd * pd * 0.35) * uPointerStrength;
  p += normalize(p - uPointer3D + vec3(0.0001)) * push * 0.36;

  crest = smoothstep(-2.4, 2.6, p.z + p.y * 0.45) * 0.85 + 0.15;
  contour = min(shock * 0.9 + push * 0.45, 0.8);
  return p;
}

vec3 evalSphere(vec3 spherePos, out float crest, out float contour) {
  vec3 p = spherePos;

  // Orbital rings spin counter to the geodesic core.
  if (aRing > 0.5) {
    float dir = aRing > 1.5 ? -1.0 : 1.0;
    p.xz = rot2(uTime * 0.34 * dir) * p.xz;
    if (aRing > 1.5) {
      p.yz = rot2(0.95) * p.yz;
      p.xy = rot2(-0.55) * p.xy;
    } else {
      p.yz = rot2(0.42) * p.yz;
    }
  } else {
    // Quorum consensus wave sweeping across latitudes of the sphere.
    float latWave = sin(p.y * 2.8 - uTime * 1.9);
    float pulse = smoothstep(0.65, 1.0, latWave) * 0.14;
    p *= (1.0 + pulse);
    p.xz = rot2(uTime * 0.2) * p.xz;
  }

  float shock = 0.0;
  for (int i = 0; i < ${RIPPLES}; i++) {
    float age = uTime - uRipples[i].z;
    if (age > 0.0 && age < 3.4) {
      float gap = (p.y + 3.2) - age * 2.6;
      float ring = exp(-gap * gap * 1.6) * (1.0 - age / 3.4);
      p *= (1.0 + ring * 0.16);
      shock += ring;
    }
  }

  p.yz = rot2(uOrbit.y) * p.yz;
  p.xz = rot2(uOrbit.x) * p.xz;

  float pd = distance(p, uPointer3D);
  float push = exp(-pd * pd * 0.32) * uPointerStrength;
  p += normalize(p - uPointer3D + vec3(0.0001)) * push * 0.3;

  crest = smoothstep(-2.6, 2.6, p.z + (aRing > 0.5 ? 0.5 : 0.0));
  float quorumBand = smoothstep(0.82, 0.99, sin(p.y * 2.8 - uTime * 1.9));
  contour = min(quorumBand * 0.45 + shock * 0.85 + push * 0.4, 0.85);
  return p;
}

vec3 sampleMode(float mode, out float crest, out float contour, out float edgeFade) {
  // One return path: early returns make the Direct3D compiler warn about
  // uninitialised results on Windows.
  vec3 p = position;
  crest = 0.0;
  contour = 0.0;
  edgeFade = 1.0;
  if (mode < 0.5) p = evalTopology(position, crest, contour, edgeFade);
  else if (mode < 1.5) p = evalTorus(aTorus, crest, contour);
  else p = evalSphere(aSphere, crest, contour);
  return p;
}

void main() {
  float cA, kA, eA;
  float cB, kB, eB;
  vec3 pA = sampleMode(uFromMode, cA, kA, eA);
  vec3 pB = pA;
  cB = cA;
  kB = kA;
  eB = eA;
  if (uFromMode != uToMode) pB = sampleMode(uToMode, cB, kB, eB);

  // Staggered per-particle morph timing with a subtle helical swirl arc mid-flight.
  float localT = clamp((uMorph * 1.32) - aSeed * 0.32, 0.0, 1.0);
  float smoothT = localT * localT * (3.0 - 2.0 * localT);

  vec3 pos = mix(pA, pB, smoothT);
  float swirl = sin(smoothT * 3.14159265);
  if (swirl > 0.001) {
    vec3 arc = normalize(vec3(pos.z + 0.1, (aSeed - 0.5) * 2.4, -pos.x + 0.1));
    pos += arc * swirl * 1.35;
  }

  float crest = mix(cA, cB, smoothT);
  float contour = mix(kA, kB, smoothT);
  float edgeFade = mix(eA, eB, smoothT);

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float depth = max(0.5, -mv.z);
  float isSculpture = mix(uFromMode > 0.5 ? 1.0 : 0.0, uToMode > 0.5 ? 1.0 : 0.0, smoothT);

  // Halftone shading: crests and iso-contour ridges draw with sharper, larger dots.
  float sizeScale = mix(uDot, uDot * 0.62, isSculpture);
  float size = sizeScale * mix(0.42, 1.44, crest) * (1.0 + contour * 0.42) * (0.86 + aSeed * 0.28);
  gl_PointSize = clamp(size * uScale / depth, 1.0, uMaxSize);

  float topoFade = (1.0 - smoothstep(uFar * 0.4, uFar, depth)) * smoothstep(uNear, uNear + 2.4, depth) * edgeFade;
  float sculptFade = (1.0 - smoothstep(12.0, 26.0, depth)) * mix(0.28, 1.0, crest);
  float fade = mix(topoFade, sculptFade, isSculpture);

  vContour = contour;
  vAlpha = clamp(fade * mix(0.46, 1.0, crest) * (1.0 + contour * 0.25), 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
varying float vContour;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float edge = mix(0.35, 0.3, min(vContour, 1.0));
  float alpha = (1.0 - smoothstep(edge, 0.5, d)) * vAlpha * uOpacity;
  if (alpha < 0.012) discard;
  gl_FragColor = vec4(uColor, alpha);
}
`;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function buildWireGuides(): { group: Group; torusRings: LineSegments; sphereRings: LineSegments; matTorus: LineBasicMaterial; matSphere: LineBasicMaterial } {
  const group = new Group();

  // Parametric meridian rings for Torus mode.
  const torusVerts: number[] = [];
  const ringSteps = 96;
  const radii = [2.95, 3.65];
  for (const r of radii) {
    for (let i = 0; i < ringSteps; i += 1) {
      const a0 = (i / ringSteps) * Math.PI * 2;
      const a1 = ((i + 1) / ringSteps) * Math.PI * 2;
      torusVerts.push(Math.cos(a0) * r * 1.15, Math.sin(a0 * 2) * 0.22, Math.sin(a0) * r);
      torusVerts.push(Math.cos(a1) * r * 1.15, Math.sin(a1 * 2) * 0.22, Math.sin(a1) * r);
    }
  }
  const torusGeo = new BufferGeometry();
  torusGeo.setAttribute("position", new BufferAttribute(new Float32Array(torusVerts), 3));
  const matTorus = new LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false });
  const torusRings = new LineSegments(torusGeo, matTorus);

  // Geodesic astrolabe circles for Sphere mode.
  const sphereVerts: number[] = [];
  const addCircle = (radius: number, tiltX: number, tiltZ: number) => {
    const cx = Math.cos(tiltX);
    const sx = Math.sin(tiltX);
    const cz = Math.cos(tiltZ);
    const sz = Math.sin(tiltZ);
    for (let i = 0; i < ringSteps; i += 1) {
      const pts = [i, i + 1].map((idx) => {
        const a = (idx / ringSteps) * Math.PI * 2;
        const x0 = Math.cos(a) * radius;
        const z0 = Math.sin(a) * radius;
        // Rotate around X then Z
        const y1 = -z0 * sx;
        const z1 = z0 * cx;
        const x2 = x0 * cz - y1 * sz;
        const y2 = x0 * sz + y1 * cz;
        return [x2, y2, z1];
      });
      sphereVerts.push(pts[0][0], pts[0][1], pts[0][2], pts[1][0], pts[1][1], pts[1][2]);
    }
  };
  addCircle(2.42, 0.0, 0.0);
  addCircle(2.42, Math.PI / 2, 0.0);
  addCircle(3.05, 0.42, 0.0);
  addCircle(3.32, 0.95, -0.55);

  const sphereGeo = new BufferGeometry();
  sphereGeo.setAttribute("position", new BufferAttribute(new Float32Array(sphereVerts), 3));
  const matSphere = new LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false });
  const sphereRings = new LineSegments(sphereGeo, matSphere);

  group.add(torusRings, sphereRings);
  return { group, torusRings, sphereRings, matTorus, matSphere };
}

export function createField(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  options: { variant: FieldVariant; motion: boolean; initialMode?: FieldMode; context?: WebGL2RenderingContext },
): FieldHandle {
  const preset = PRESETS[options.variant];
  const renderer = new WebGLRenderer({ canvas, context: options.context, alpha: true, antialias: false, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(preset.fov, 1, 0.1, 140);
  const topoCamBase = new Vector3(...preset.camera);
  const topoTargetBase = new Vector3(...preset.target);
  const sculptCamBase = new Vector3(0, 0.3, 12);
  const sculptTargetBase = new Vector3(0, 0, 0);

  const currentTarget = topoTargetBase.clone();
  camera.position.copy(topoCamBase);
  camera.lookAt(currentTarget);

  // Staggered grid of points. Density scales gracefully for mobile GPUs.
  const spacing = host.clientWidth < 720 ? 0.38 : 0.295;
  const cols = Math.floor(preset.width / spacing);
  const rows = Math.floor(preset.depth / spacing);
  const count = cols * rows;

  const positions = new Float32Array(count * 3);
  const torusPositions = new Float32Array(count * 3);
  const spherePositions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const rings = new Float32Array(count);

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const sphereCoreCount = Math.floor(count * 0.78);
  const ring1Count = Math.floor(count * 0.12);

  let index = 0;
  for (let row = 0; row < rows; row += 1) {
    const offset = row % 2 === 0 ? 0 : spacing / 2;
    const vNorm = row / Math.max(1, rows - 1);
    for (let col = 0; col < cols; col += 1) {
      const uNorm = col / Math.max(1, cols - 1);
      const seed = Math.abs(Math.sin(index * 12.9898 + 0.17) * 43758.5453) % 1;
      seeds[index] = seed;

      // 1. Topology field coordinates
      positions[index * 3] = (uNorm - 0.5) * preset.width + offset;
      positions[index * 3 + 1] = 0;
      positions[index * 3 + 2] = preset.start - vNorm * preset.depth;

      // 2. Sculptural Twisted Parametric Torus Knot / Moebius shell
      const u = uNorm * Math.PI * 2;
      const v = vNorm * Math.PI * 2;
      const twist = u * 1.5;
      const majorR = 2.55 + Math.cos(u * 3) * 0.26;
      const tubeA = 0.92 * Math.cos(v + twist);
      const tubeB = 0.52 * Math.sin(v + twist);
      const r = majorR + tubeA;
      torusPositions[index * 3] = r * Math.cos(u) * 1.24;
      torusPositions[index * 3 + 1] = tubeB * 1.65 + Math.sin(u * 3) * 0.32;
      torusPositions[index * 3 + 2] = r * Math.sin(u);

      // 3. Fibonacci Geodesic Consensus Sphere + 2 Astrolabe Rings
      if (index < sphereCoreCount) {
        const t = (index + 0.5) / sphereCoreCount;
        const y = 1 - 2 * t;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * index;
        const radius = 2.25;
        spherePositions[index * 3] = Math.cos(theta) * rad * radius;
        spherePositions[index * 3 + 1] = y * radius;
        spherePositions[index * 3 + 2] = Math.sin(theta) * rad * radius;
        rings[index] = 0;
      } else if (index < sphereCoreCount + ring1Count) {
        const ringIdx = index - sphereCoreCount;
        const a = (ringIdx / ring1Count) * Math.PI * 2;
        const spread = (seed - 0.5) * 0.22;
        const radius = 3.05 + spread;
        spherePositions[index * 3] = Math.cos(a) * radius;
        spherePositions[index * 3 + 1] = (seed - 0.5) * 0.08;
        spherePositions[index * 3 + 2] = Math.sin(a) * radius;
        rings[index] = 1;
      } else {
        const ringIdx = index - sphereCoreCount - ring1Count;
        const total = Math.max(1, count - sphereCoreCount - ring1Count);
        const a = (ringIdx / total) * Math.PI * 2;
        const spread = (seed - 0.5) * 0.24;
        const radius = 3.32 + spread;
        spherePositions[index * 3] = Math.cos(a) * radius;
        spherePositions[index * 3 + 1] = (seed - 0.5) * 0.08;
        spherePositions[index * 3 + 2] = Math.sin(a) * radius;
        rings[index] = 2;
      }

      index += 1;
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aTorus", new BufferAttribute(torusPositions, 3));
  geometry.setAttribute("aSphere", new BufferAttribute(spherePositions, 3));
  geometry.setAttribute("aSeed", new BufferAttribute(seeds, 1));
  geometry.setAttribute("aRing", new BufferAttribute(rings, 1));

  const startMode = options.variant === "hero" ? (options.initialMode ?? "topology") : "topology";
  const ripples = Array.from({ length: RIPPLES }, () => new Vector3(0, 0, -100));
  const uniforms = {
    uTime: { value: 0 },
    uPointer: { value: new Vector2(0, -8) },
    uPointer3D: { value: new Vector3(0, 0, 0) },
    uPointerStrength: { value: 0 },
    uRipples: { value: ripples },
    uScale: { value: 1 },
    uMaxSize: { value: 9 },
    uDot: { value: preset.dot },
    uNear: { value: preset.near },
    uFar: { value: preset.far },
    uHalfWidth: { value: preset.width / 2 },
    uAmp: { value: preset.amplitude },
    uColor: { value: new Color(0, 0, 0) },
    uOpacity: { value: preset.opacity },
    uFromMode: { value: MODE_INDEX[startMode] },
    uToMode: { value: MODE_INDEX[startMode] },
    uMorph: { value: 1 },
    uOrbit: { value: new Vector2(0, 0) },
  };

  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  const points = new Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  const wireGuides = options.variant === "hero" ? buildWireGuides() : null;
  if (wireGuides) scene.add(wireGuides.group);

  // --- state ---
  let motion = options.motion;
  let visible = false;
  let frame = 0;
  let disposed = false;
  let time = 14.5;
  let last = performance.now();
  let rippleIndex = 0;
  let nextIdleRipple = time + 2.4;

  let activeMode: FieldMode = startMode;
  let morphProgress = 1;
  let queuedMode: FieldMode | null = null;

  const pointerNdc = new Vector2(0, 0);
  const pointerTarget = new Vector2(0, -8);
  const pointer3DTarget = new Vector3(0, 0, 0);
  let pointerInside = false;

  // Interactive orbital drag for sculpture modes
  let dragPointer: number | null = null;
  let dragStartX = 0;
  let dragStartY = 0;
  const orbitTarget = new Vector2(0, 0);
  const orbitCurrent = new Vector2(0, 0);
  const orbitVel = new Vector2(0, 0);

  let rect = host.getBoundingClientRect();
  const raycaster = new Raycaster();
  const surface = new Plane(new Vector3(0, 1, 0), -0.3);
  const viewPlane = new Plane(new Vector3(0, 0, 1), 0);
  const hit = new Vector3();
  const tmpCam = new Vector3();
  const tmpTarget = new Vector3();

  const syncColor = () => {
    const style = getComputedStyle(host).color;
    uniforms.uColor.value.setStyle(style);
    if (wireGuides) {
      wireGuides.matTorus.color.setStyle(style);
      wireGuides.matSphere.color.setStyle(style);
    }
  };

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const tall = clamp((2.4 - camera.aspect) / 1.6, 0, 1);
    topoTargetBase.set(preset.target[0], preset.target[1] - tall * 3.1, preset.target[2]);
    // Pull camera back gently on narrow screens so 3D sculptures fit edge-to-edge.
    const narrow = clamp((1.55 - camera.aspect) / 0.8, 0, 1);
    sculptCamBase.set(0, 0.25, 12 + narrow * 4.4);

    uniforms.uScale.value = (height * ratio) / (2 * Math.tan((preset.fov * Math.PI) / 360));
    uniforms.uMaxSize.value = 9.5 * ratio;
    rect = host.getBoundingClientRect();
  };

  const projectTopology = (clientX: number, clientY: number) => {
    pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1),
    );
    raycaster.setFromCamera(pointerNdc, camera);
    return raycaster.ray.intersectPlane(surface, hit);
  };

  const projectSculpture = (clientX: number, clientY: number) => {
    pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1),
    );
    raycaster.setFromCamera(pointerNdc, camera);
    return raycaster.ray.intersectPlane(viewPlane, hit);
  };

  const addRipple = (x: number, z: number) => {
    ripples[rippleIndex].set(x, z, time);
    rippleIndex = (rippleIndex + 1) % RIPPLES;
  };

  const render = () => renderer.render(scene, camera);

  const updateCameraAndGuides = (dt: number) => {
    const isFromSculpt = uniforms.uFromMode.value > 0.5 ? 1 : 0;
    const isToSculpt = uniforms.uToMode.value > 0.5 ? 1 : 0;
    const smoothM = morphProgress * morphProgress * (3 - 2 * morphProgress);
    const sculptWeight = isFromSculpt + (isToSculpt - isFromSculpt) * smoothM;

    const swayX = pointerInside ? pointerNdc.x : 0;
    const swayY = pointerInside ? pointerNdc.y : 0;

    tmpCam.lerpVectors(topoCamBase, sculptCamBase, sculptWeight);
    tmpTarget.lerpVectors(topoTargetBase, sculptTargetBase, sculptWeight);

    const desiredX = tmpCam.x + swayX * (1.35 - sculptWeight * 0.55);
    const desiredY = tmpCam.y + swayY * 0.35 * sculptWeight;
    const desiredZ = tmpCam.z;

    const k = 1 - Math.exp(-dt * 4.5);
    camera.position.x += (desiredX - camera.position.x) * k;
    camera.position.y += (desiredY - camera.position.y) * k;
    camera.position.z += (desiredZ - camera.position.z) * k;
    currentTarget.lerp(tmpTarget, k);
    camera.lookAt(currentTarget);

    if (wireGuides) {
      const torusTarget = activeMode === "torus" ? smoothM : uniforms.uFromMode.value === 1 ? 1 - smoothM : 0;
      const sphereTarget = activeMode === "sphere" ? smoothM : uniforms.uFromMode.value === 2 ? 1 - smoothM : 0;
      wireGuides.matTorus.opacity = torusTarget * 0.16;
      wireGuides.matSphere.opacity = sphereTarget * 0.2;
      wireGuides.torusRings.rotation.y = time * 0.24 + orbitCurrent.x;
      wireGuides.torusRings.rotation.x = 0.78 + orbitCurrent.y;
      wireGuides.sphereRings.rotation.y = time * 0.16 + orbitCurrent.x;
      wireGuides.sphereRings.rotation.x = orbitCurrent.y;
    }
  };

  function applyMode(mode: FieldMode, animate: boolean) {
    uniforms.uFromMode.value = animate ? uniforms.uToMode.value : MODE_INDEX[mode];
    uniforms.uToMode.value = MODE_INDEX[mode];
    activeMode = mode;
    morphProgress = animate ? 0 : 1;
    uniforms.uMorph.value = morphProgress;
    if (!animate) {
      updateCameraAndGuides(10);
      render();
    }
  }

  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  const tick = (now: number) => {
    frame = 0;
    if (disposed || !visible || !motion || document.hidden) return;
    const delta = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    time += delta;
    uniforms.uTime.value = time;

    if (morphProgress < 1) {
      morphProgress = Math.min(1, morphProgress + delta / 0.95);
      uniforms.uMorph.value = morphProgress;
      if (morphProgress === 1) {
        uniforms.uFromMode.value = uniforms.uToMode.value;
        if (queuedMode) applyMode(queuedMode, true);
        queuedMode = null;
      }
    }

    if (dragPointer === null) {
      orbitTarget.addScaledVector(orbitVel, delta * 60);
      orbitVel.multiplyScalar(Math.pow(0.92, delta * 60));
    }
    orbitTarget.y = clamp(orbitTarget.y, -1.1, 1.1);
    orbitCurrent.lerp(orbitTarget, 1 - Math.exp(-delta * 8));
    uniforms.uOrbit.value.copy(orbitCurrent);

    uniforms.uPointer.value.lerp(pointerTarget, 1 - Math.exp(-delta * 7));
    uniforms.uPointer3D.value.lerp(pointer3DTarget, 1 - Math.exp(-delta * 7));
    uniforms.uPointerStrength.value += ((pointerInside ? 1 : 0) - uniforms.uPointerStrength.value) * (1 - Math.exp(-delta * 5));

    updateCameraAndGuides(delta);

    if (activeMode === "topology" && time > nextIdleRipple) {
      const seed = Math.abs(Math.sin(time * 7.31));
      addRipple((seed - 0.5) * preset.width * 0.48, -3.5 - ((seed * 97) % 1) * preset.depth * 0.35);
      nextIdleRipple = time + 4.8 + ((seed * 13) % 1) * 3.6;
    }

    render();
    frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (frame || disposed || !visible || !motion || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!visible || !motion || !event.isPrimary) return;
    rect = host.getBoundingClientRect();
    if (event.pointerId === dragPointer && activeMode !== "topology") {
      const dx = event.clientX - dragStartX;
      const dy = event.clientY - dragStartY;
      dragStartX = event.clientX;
      dragStartY = event.clientY;
      orbitTarget.x += dx * 0.008;
      orbitTarget.y = clamp(orbitTarget.y + dy * 0.006, -1.1, 1.1);
      orbitVel.set(dx * 0.0018, dy * 0.0012);
      return;
    }
    pointerInside = event.pointerType !== "touch";
    if (activeMode === "topology") {
      const point = projectTopology(event.clientX, event.clientY);
      if (point) pointerTarget.set(point.x, point.z);
    } else {
      const point = projectSculpture(event.clientX, event.clientY);
      if (point) pointer3DTarget.copy(point);
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!motion || !event.isPrimary || event.button !== 0) return;
    rect = host.getBoundingClientRect();
    if (activeMode !== "topology") {
      dragPointer = event.pointerId;
      host.setPointerCapture(event.pointerId);
      dragStartX = event.clientX;
      dragStartY = event.clientY;
      orbitVel.set(0, 0);
    }
    const point = activeMode === "topology" ? projectTopology(event.clientX, event.clientY) : projectSculpture(event.clientX, event.clientY);
    if (point) addRipple(point.x, point.z);
    else addRipple(0, -6);
  };

  const onPointerExit = () => { pointerInside = false; };
  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId === dragPointer) dragPointer = null;
  };

  const onVisibility = () => document.hidden ? stop() : start();

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else {
      pointerInside = false;
      stop();
    }
  });
  intersection.observe(host);

  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (!frame) {
      updateCameraAndGuides(10);
      render();
    }
  });
  resizeObserver.observe(host);

  const themeObserver = new MutationObserver(() => {
    syncColor();
    if (!frame) render();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  host.addEventListener("pointermove", onPointerMove, { passive: true });
  host.addEventListener("pointerdown", onPointerDown);
  host.addEventListener("pointerleave", onPointerExit);
  host.addEventListener("lostpointercapture", onPointerUp);
  document.addEventListener("visibilitychange", onVisibility);

  syncColor();
  resize();
  uniforms.uTime.value = time;
  updateCameraAndGuides(1);
  render();

  return {
    setMode(mode) {
      if (mode === activeMode) { queuedMode = null; return; }
      if (motion && visible && morphProgress < 1) {
        queuedMode = mode;
        return;
      }
      queuedMode = null;
      applyMode(mode, motion && visible);
      start();
    },
    setMotion(enabled) {
      motion = enabled;
      if (enabled) start();
      else {
        stop();
        uniforms.uPointerStrength.value = 0;
        pointerInside = false;
        orbitVel.set(0, 0);
        applyMode(queuedMode ?? activeMode, false);
        queuedMode = null;
      }
    },
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      intersection.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointerleave", onPointerExit);
      host.removeEventListener("lostpointercapture", onPointerUp);
      document.removeEventListener("visibilitychange", onVisibility);
      geometry.dispose();
      material.dispose();
      if (wireGuides) {
        wireGuides.torusRings.geometry.dispose();
        wireGuides.sphereRings.geometry.dispose();
        wireGuides.matTorus.dispose();
        wireGuides.matSphere.dispose();
      }
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
