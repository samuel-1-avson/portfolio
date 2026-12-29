// The hero sculpture: one lattice of dots that becomes a knot, an orbit or a
// terrain. The dots are a halftone screen laid on the surface. Their size is the
// shading, the cursor is the light, and an invisible solid hides whatever is
// behind it, so a flat black-and-white picture reads as a real object.
// Imported lazily on the client.
import {
  BufferAttribute,
  BufferGeometry,
  Euler,
  Group,
  Mesh,
  PerspectiveCamera,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
} from "three";
import { clamp, createStage, damp, smoothstep, trackPointer, type StageHandle } from "@/components/three/stage";

export type FieldMode = "knot" | "orbit" | "terrain";
export type FieldHandle = StageHandle & { setMode: (mode: FieldMode) => void };

const MODE: Record<FieldMode, number> = { knot: 0, orbit: 1, terrain: 2 };
const FOV = 30;
const DISTANCE = 13.4;
const START_TIME = 14.5;
const MORPH_SECONDS = 1.7;
const PULSES = 4;
const TERRAIN_RADIUS = 3.15;
const TUBE = 0.52;
const CORE = 1.92;

const SHAPES = /* glsl */ `
#define PULSES ${PULSES}
uniform float uTime;
uniform vec4 uPulses[PULSES];

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// A press sends a wave through the shape from the point that was touched.
float pulse(vec3 p) {
  float sum = 0.0;
  for (int i = 0; i < PULSES; i++) {
    float age = uTime - uPulses[i].w;
    if (age > 0.0 && age < 2.8) {
      float gap = distance(p, uPulses[i].xyz) - age * 2.9;
      sum += exp(-gap * gap * 7.0) * (1.0 - age / 2.8);
    }
  }
  return min(sum, 1.0);
}

float height(vec2 p) {
  float r = length(p) / ${TERRAIN_RADIUS.toFixed(2)};
  float h = sin(p.x * 1.15 + uTime * 0.55) * 0.42;
  h += sin(p.y * 1.4 - uTime * 0.42 + p.x * 0.5) * 0.36;
  h += cos(length(p - vec2(-1.1, 0.8)) * 2.1 - uTime * 0.8) * 0.26;
  h *= 1.0 - smoothstep(0.45, 1.05, r) * 0.82;
  return h + pulse(vec3(p.x, 0.0, p.y)) * 0.42;
}

vec3 terrainNormal(vec2 p, float h) {
  const float e = 0.06;
  return normalize(vec3(h - height(p + vec2(e, 0.0)), e, h - height(p + vec2(0.0, e))));
}
`;

const DOTS_VERTEX = /* glsl */ `
${SHAPES}
uniform vec3 uLight;
uniform float uDark;
uniform float uFrom;
uniform float uTo;
uniform float uMorph;
uniform float uScale;
uniform vec3 uSpacing;

attribute vec4 aKnot;      // position, distance along the loop
attribute vec3 aKnotNormal;
attribute vec4 aOrbit;     // position, 0 core / 1 and 2 rings
attribute vec3 aTerrain;   // x, z, shown
attribute vec2 aOrder;     // place in the sweep, random

varying float vAlpha;
varying float vSize;

void knot(out vec3 p, out vec3 n, out float ink) {
  n = aKnotNormal;
  // Three packets travel around the loop.
  float lane = fract(aKnot.w * 3.0 - uTime * 0.1) - 0.5;
  float packet = exp(-lane * lane * 130.0);
  float wave = pulse(aKnot.xyz);
  p = aKnot.xyz + n * (packet * 0.07 + wave * 0.16);
  ink = packet * 0.75 + wave * 0.7;
}

void orbit(out vec3 p, out vec3 n, out float ink) {
  p = aOrbit.xyz;
  if (aOrbit.w < 0.5) {
    p.xz = rot(uTime * 0.16) * p.xz;
    n = normalize(p);
    // Agreement sweeps from pole to pole.
    float band = p.y / ${CORE.toFixed(2)} - (fract(uTime * 0.12) * 3.4 - 1.7);
    float sweep = exp(-band * band * 60.0);
    float wave = pulse(p);
    p += n * (sweep * 0.025 + wave * 0.16);
    ink = sweep * 0.75 + wave * 0.7;
  } else {
    float way = aOrbit.w > 1.5 ? -1.0 : 1.0;
    float turn = atan(p.z, p.x) / 6.2831853;
    float bead = fract(turn * 2.0 - uTime * 0.07 * way) - 0.5;
    ink = 0.25 + exp(-bead * bead * 260.0) * 1.2;
    p.yz = rot(way > 0.0 ? 0.42 : 1.02) * p.yz;
    p.xy = rot(way > 0.0 ? 0.3 : -0.52) * p.xy;
    n = vec3(0.0);
  }
}

void terrain(out vec3 p, out vec3 n, out float ink) {
  float h = height(aTerrain.xy);
  n = terrainNormal(aTerrain.xy, h);
  p = vec3(aTerrain.x, h, aTerrain.y);
  ink = 0.06 + pulse(vec3(aTerrain.x, 0.0, aTerrain.y)) * 0.7;
}

void shape(float mode, out vec3 p, out vec3 n, out float ink, out float spacing) {
  if (mode < 0.5) { knot(p, n, ink); spacing = uSpacing.x; }
  else if (mode < 1.5) { orbit(p, n, ink); spacing = uSpacing.y; }
  else { terrain(p, n, ink); spacing = uSpacing.z * aTerrain.z; }
}

void main() {
  vec3 pA, nA, pB, nB;
  float inkA, inkB, gapA, gapB;
  shape(uFrom, pA, nA, inkA, gapA);
  pB = pA; nB = nA; inkB = inkA; gapB = gapA;
  if (uFrom != uTo) shape(uTo, pB, nB, inkB, gapB);

  // The change sweeps around the form instead of happening everywhere at once.
  float delay = aOrder.x * 0.42 + aOrder.y * 0.13;
  float t = clamp((uMorph - delay) / 0.45, 0.0, 1.0);
  t = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  float flight = sin(t * 3.14159265);

  vec3 p = mix(pA, pB, t);
  p *= 1.0 + flight * (0.16 + aOrder.y * 0.3);
  p.xy = rot(flight * 0.35) * p.xy;
  vec3 n = mix(nA, nB, t);

  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;

  float flat_ = step(length(n), 0.01);
  vec3 vn = normalize(normalMatrix * n + vec3(0.0, 0.0, 0.0001));
  float facing = dot(vn, normalize(-view.xyz));
  float lit = smoothstep(0.1, 0.94, 0.5 + 0.5 * dot(vn, uLight));
  // Light spreads on black, so the dark version is drawn with less of it.
  float ink = mix(mix(1.0 - lit, lit * lit * 0.5, uDark), 0.3, flat_);
  ink = clamp(ink + mix(inkA, inkB, t), 0.0, 1.0);

  float seen = mix(smoothstep(0.0, 0.2, facing), 1.0, max(flat_, flight));
  float size = mix(gapA, gapB, t) * mix(0.2, 1.06, sqrt(ink));
  size *= mix(1.0, 0.55, flight) * mix(0.55, 1.0, seen);
  float pixels = size * uScale / max(0.5, -view.z);

  // Below a pixel and a half a dot fades instead of flickering.
  vSize = max(pixels, 1.5);
  vAlpha = seen * min(1.0, (pixels * pixels) / 2.25);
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

// Writes depth only. While the dots are in flight it backs away from the
// camera, so what it was hiding comes into view gradually.
const SOLID_VERTEX = /* glsl */ `
${SHAPES}
uniform float uMode;
uniform float uBack;
void main() {
  vec3 p = position;
  if (uMode > 1.5) p = vec3(p.x, height(p.xz) - 0.07, p.z);
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  view.z -= uBack;
  gl_Position = projectionMatrix * view;
}
`;

const SOLID_FRAGMENT = /* glsl */ `void main() { gl_FragColor = vec4(0.0); }`;

/** A trefoil with even spacing along its length and a frame that never flips. */
function buildKnot(count: number) {
  const curve = (t: number) => {
    const wide = 1.72 + 0.8 * Math.cos(3 * t);
    return new Vector3(wide * Math.cos(2 * t), wide * Math.sin(2 * t), 0.86 * Math.sin(3 * t));
  };
  const fine = 2400;
  const lengths = [0];
  let previous = curve(0);
  for (let i = 1; i <= fine; i += 1) {
    const next = curve((i / fine) * Math.PI * 2);
    lengths.push(lengths[i - 1] + next.distanceTo(previous));
    previous = next;
  }
  const total = lengths[fine];
  const around = Math.max(12, Math.round(Math.sqrt((count * Math.PI * 2 * TUBE) / total)));
  const along = Math.floor(count / around);

  const centres: Vector3[] = [];
  const tangents: Vector3[] = [];
  let cursor = 0;
  for (let i = 0; i < along; i += 1) {
    const target = (i / along) * total;
    while (lengths[cursor + 1] < target) cursor += 1;
    const t = ((cursor + (target - lengths[cursor]) / (lengths[cursor + 1] - lengths[cursor])) / fine) * Math.PI * 2;
    centres.push(curve(t));
    tangents.push(curve(t + 0.001).sub(curve(t - 0.001)).normalize());
  }

  // Parallel transport, then spread the leftover twist over the whole loop.
  const normals = [new Vector3(0, 0, 1).cross(tangents[0]).normalize()];
  const turn = new Quaternion();
  for (let i = 1; i <= along; i += 1) {
    turn.setFromUnitVectors(tangents[i - 1], tangents[i % along]);
    normals.push(normals[i - 1].clone().applyQuaternion(turn).normalize());
  }
  const side = tangents[0].clone().cross(normals[0]);
  const twist = Math.atan2(normals[along].dot(side), normals[along].dot(normals[0]));

  const point = (i: number, angle: number, radius: number) => {
    const n = normals[i % along];
    const b = tangents[i % along].clone().cross(n);
    const a = angle - (twist * (i % along)) / along;
    const normal = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a));
    return { normal, position: centres[i % along].clone().addScaledVector(normal, radius) };
  };

  const dots: { position: Vector3; normal: Vector3; along: number }[] = [];
  for (let i = 0; i < along; i += 1) {
    for (let j = 0; j < around; j += 1) {
      const { position, normal } = point(i, ((j + (i % 2) * 0.5) / around) * Math.PI * 2, TUBE);
      dots.push({ position, normal, along: i / along });
    }
  }

  // The hidden solid sits just under the dots.
  const steps = Math.min(along, 260);
  const sides = 18;
  const vertices: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < steps; i += 1) {
    for (let j = 0; j < sides; j += 1) {
      const { position } = point(Math.floor((i / steps) * along), (j / sides) * Math.PI * 2, TUBE - 0.06);
      vertices.push(position.x, position.y, position.z);
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      const c = ((i + 1) % steps) * sides + j;
      const d = ((i + 1) % steps) * sides + ((j + 1) % sides);
      indices.push(a, c, b, b, c, d);
    }
  }
  const solid = new BufferGeometry();
  solid.setAttribute("position", new BufferAttribute(new Float32Array(vertices), 3));
  solid.setIndex(indices);
  return { dots, solid, spacing: total / along };
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

function buildOrbit(count: number) {
  const perRing = Math.floor(count * 0.075);
  const core = count - perRing * 2;
  const dots: Vector4[] = [];
  for (let i = 0; i < core; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / core;
    const r = Math.sqrt(1 - y * y);
    dots.push(new Vector4(Math.cos(GOLDEN * i) * r * CORE, y * CORE, Math.sin(GOLDEN * i) * r * CORE, 0));
  }
  const spacing = Math.sqrt((4 * Math.PI * CORE * CORE) / core);
  for (const [ring, radius] of [[1, 2.62], [2, 3]] as const) {
    const lanes = 3;
    const perLane = Math.floor(perRing / lanes);
    for (let i = 0; i < perRing; i += 1) {
      const lane = i % lanes;
      const angle = ((Math.floor(i / lanes) + lane * 0.5) / perLane) * Math.PI * 2;
      const r = radius + (lane - 1) * spacing * 0.95;
      dots.push(new Vector4(Math.cos(angle) * r, 0, Math.sin(angle) * r, ring));
    }
  }
  return { dots, spacing };
}

function buildTerrain(count: number) {
  // The disc needs fewer dots than the solids; the rest wait inside it, unseen.
  const shown = Math.floor(count * 0.56);
  const dots: Vector3[] = [];
  for (let i = 0; i < count; i += 1) {
    const k = i % shown;
    const r = Math.sqrt((k + 0.5) / shown) * TERRAIN_RADIUS;
    dots.push(new Vector3(Math.cos(GOLDEN * k) * r, Math.sin(GOLDEN * k) * r, i < shown ? 1 : 0));
  }
  return { dots, spacing: Math.sqrt((Math.PI * TERRAIN_RADIUS * TERRAIN_RADIUS) / shown) };
}

/** Dots keep their angle around the form when it changes, so a morph turns rather than scatters. */
function byAngle<T>(items: T[], angle: (item: T) => number) {
  return items
    .map((item) => ({ item, key: angle(item) }))
    .sort((left, right) => left.key - right.key)
    .map(({ item }) => item);
}

function poseOf(mode: FieldMode, time: number, euler: Euler, out: Quaternion) {
  if (mode === "knot") euler.set(-0.42 + Math.sin(time * 0.31) * 0.1, Math.sin(time * 0.22) * 0.5, time * 0.09);
  else if (mode === "orbit") euler.set(0.3, Math.sin(time * 0.2) * 0.35, -0.16);
  else euler.set(0.66, time * 0.07, 0);
  return out.setFromEuler(euler);
}

export function createField(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  options: { motion: boolean; initialMode?: FieldMode; context?: WebGL2RenderingContext },
): FieldHandle {
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  const sculpture = new Group();
  scene.add(sculpture);

  const requested = host.clientWidth < 480 ? 8200 : 15500;
  const knot = buildKnot(requested);
  const count = knot.dots.length;
  const orbit = buildOrbit(count);
  const terrain = buildTerrain(count);
  const knotDots = byAngle(knot.dots, (dot) => Math.atan2(dot.position.y, dot.position.x));
  const orbitDots = byAngle(orbit.dots, (dot) => Math.atan2(dot.z, dot.x));
  const terrainDots = byAngle(terrain.dots, (dot) => Math.atan2(dot.y, dot.x));

  const aKnot = new Float32Array(count * 4);
  const aKnotNormal = new Float32Array(count * 3);
  const aOrbit = new Float32Array(count * 4);
  const aTerrain = new Float32Array(count * 3);
  const aOrder = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    const { position, normal, along } = knotDots[i];
    aKnot.set([position.x, position.y, position.z, along], i * 4);
    aKnotNormal.set([normal.x, normal.y, normal.z], i * 3);
    aOrbit.set(orbitDots[i].toArray(), i * 4);
    aTerrain.set(terrainDots[i].toArray(), i * 3);
    aOrder.set([i / count, Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1], i * 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(aKnotNormal, 3)); // Three.js needs one to count vertices.
  geometry.setAttribute("aKnot", new BufferAttribute(aKnot, 4));
  geometry.setAttribute("aKnotNormal", new BufferAttribute(aKnotNormal, 3));
  geometry.setAttribute("aOrbit", new BufferAttribute(aOrbit, 4));
  geometry.setAttribute("aTerrain", new BufferAttribute(aTerrain, 3));
  geometry.setAttribute("aOrder", new BufferAttribute(aOrder, 2));

  let mode: FieldMode = options.initialMode ?? "knot";
  let previous: FieldMode = mode;
  let queued: FieldMode | null = null;
  let morph = 1;
  let pulseIndex = 0;
  let clock = START_TIME;

  const pulses = Array.from({ length: PULSES }, () => new Vector4(0, 0, 0, -100));
  const shared = { uTime: { value: START_TIME }, uPulses: { value: pulses } };
  const uniforms = {
    ...shared,
    uInk: { value: new Vector3() },
    uDark: { value: 0 },
    uLight: { value: new Vector3() },
    uFrom: { value: MODE[mode] },
    uTo: { value: MODE[mode] },
    uMorph: { value: 1 },
    uScale: { value: 1 },
    uSpacing: { value: new Vector3(knot.spacing, orbit.spacing, terrain.spacing) },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader: DOTS_VERTEX, fragmentShader: DOTS_FRAGMENT, transparent: true, depthWrite: false });
  const dots = new Points(geometry, material);
  dots.frustumCulled = false;
  dots.renderOrder = 1;
  sculpture.add(dots);

  const solidGeometry: Record<FieldMode, BufferGeometry> = {
    knot: knot.solid,
    orbit: new SphereGeometry(CORE - 0.05, 48, 32),
    terrain: buildDisc(TERRAIN_RADIUS, 22, 72),
  };
  const solids = Object.fromEntries(
    (Object.keys(MODE) as FieldMode[]).map((id) => {
      const mesh = new Mesh(
        solidGeometry[id],
        new ShaderMaterial({
          uniforms: { ...shared, uMode: { value: MODE[id] }, uBack: { value: 0 } },
          vertexShader: SOLID_VERTEX,
          fragmentShader: SOLID_FRAGMENT,
          colorWrite: false,
        }),
      );
      mesh.frustumCulled = false;
      sculpture.add(mesh);
      return [id, mesh];
    }),
  ) as Record<FieldMode, Mesh<BufferGeometry, ShaderMaterial>>;

  const euler = new Euler();
  const poseA = new Quaternion();
  const poseB = new Quaternion();
  const drag = new Quaternion();
  const light = new Vector3();
  const lightTarget = new Vector3();
  const touch = new Vector3();

  const applyMode = (next: FieldMode, animate: boolean) => {
    previous = animate ? mode : next;
    mode = next;
    morph = animate ? 0 : 1;
  };

  const pointer = trackPointer(host, {
    enabled: () => stage.isRunning(),
    onPress(x, y) {
      // Where the press meets the front of the sculpture, in its own space.
      const reach = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      touch.set(x * reach * camera.aspect, y * reach, 1.2);
      sculpture.worldToLocal(touch);
      if (mode === "terrain") touch.y = 0;
      pulses[pulseIndex].set(touch.x, touch.y, touch.z, clock);
      pulseIndex = (pulseIndex + 1) % PULSES;
    },
  });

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
      camera.position.set(0, 0, DISTANCE / Math.min(1, camera.aspect));
      uniforms.uScale.value = (height * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    },
    onFrame(dt, time) {
      clock = time;
      uniforms.uTime.value = time;
      pointer.update(dt);

      if (morph < 1) {
        morph = Math.min(1, morph + dt / MORPH_SECONDS);
        if (morph === 1) {
          previous = mode;
          if (queued) applyMode(queued, true);
          queued = null;
        }
      }
      uniforms.uFrom.value = MODE[previous];
      uniforms.uTo.value = MODE[mode];
      uniforms.uMorph.value = morph;
      for (const id of Object.keys(solids) as FieldMode[]) {
        const solid = solids[id];
        const back = id === mode ? 1 - smoothstep(0.72, 1, morph) : smoothstep(0, 0.28, morph);
        solid.visible = (id === mode || id === previous) && back < 1;
        solid.material.uniforms.uBack.value = back * 7;
      }

      poseOf(previous, time, euler, poseA);
      poseOf(mode, time, euler, poseB);
      sculpture.quaternion.slerpQuaternions(poseA, poseB, smoothstep(0, 1, morph));
      euler.set(pointer.pitch - pointer.y * 0.16, pointer.yaw + pointer.x * 0.24, 0);
      sculpture.quaternion.premultiply(drag.setFromEuler(euler));

      // The light rests above the left shoulder and drifts; the cursor picks it up.
      lightTarget.set(-0.62 + Math.sin(time * 0.17) * 0.12, 0.66, 0.5);
      light.set(pointer.x * 1.5, pointer.y * 1.5, 0.62);
      lightTarget.lerp(light, clamp(pointer.presence, 0, 1) * 0.85).normalize();
      uniforms.uLight.value.x = damp(uniforms.uLight.value.x, lightTarget.x, dt ? 6 : 1e6, dt || 1);
      uniforms.uLight.value.y = damp(uniforms.uLight.value.y, lightTarget.y, dt ? 6 : 1e6, dt || 1);
      uniforms.uLight.value.z = damp(uniforms.uLight.value.z, lightTarget.z, dt ? 6 : 1e6, dt || 1);
    },
    onHide: () => pointer.reset(),
    onDispose() {
      pointer.dispose();
      geometry.dispose();
      material.dispose();
      for (const solid of Object.values(solids)) {
        solid.geometry.dispose();
        solid.material.dispose();
      }
    },
  });

  return {
    setMode(next) {
      if (next === mode) {
        queued = null;
        return;
      }
      if (stage.isRunning() && morph < 1) {
        queued = next;
        return;
      }
      applyMode(next, stage.isRunning());
      if (!stage.isRunning()) stage.redraw();
    },
    setMotion(enabled) {
      stage.setMotion(enabled);
      if (enabled) return;
      pointer.reset();
      applyMode(queued ?? mode, false);
      queued = null;
      stage.redraw();
    },
    dispose: stage.dispose,
  };
}

/** A flat disc in the x/z plane with enough rings to follow the terrain. */
function buildDisc(radius: number, rings: number, sides: number) {
  const vertices = [0, 0, 0];
  const indices: number[] = [];
  for (let ring = 1; ring <= rings; ring += 1) {
    for (let side = 0; side < sides; side += 1) {
      const angle = (side / sides) * Math.PI * 2;
      const r = (ring / rings) * radius;
      vertices.push(Math.cos(angle) * r, 0, Math.sin(angle) * r);
      const a = 1 + (ring - 1) * sides + side;
      const b = 1 + (ring - 1) * sides + ((side + 1) % sides);
      if (ring === 1) indices.push(0, b, a);
      else indices.push(a - sides, b, a, a - sides, b - sides, b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(vertices), 3));
  geometry.setIndex(indices);
  return geometry;
}
