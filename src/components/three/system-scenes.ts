// Illustrative models of the five featured systems, drawn like engraved diagrams:
// opaque paper solids shaded with a halftone screen, ink outlines, and dots for
// whatever moves through the system. Imported lazily on the client.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  EdgesGeometry,
  Euler,
  Fog,
  Group,
  IcosahedronGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { SystemSlug } from "@/content/spatial";
import { clamp, createStage, smoothstep, trackPointer, type StageHandle } from "./stage";

export type SculptureHandle = StageHandle & { setSystem: (slug: SystemSlug) => void };

/** Each part is one step of the assembly; `update` moves things inside the parts. */
type System = { parts: Group[]; update: (time: number, energy: number) => void };

const FOV = 28;
const START_TIME = 3.4;
const REST_PITCH = 0.36;
/** The angle each model explains itself from. It drifts around this instead of spinning away. */
const REST_YAW: Record<SystemSlug, number> = { bitmomo: 0.62, proxyhubb: 0.5, ciphervault: 0.6, creg: 0.5, neurobench: 0.62 };
/** The two wide models step back a little so nothing leaves the frame as they turn. */
const SIZE: Partial<Record<SystemSlug, number>> = { proxyhubb: 0.86, ciphervault: 0.94 };
const LEAVE_SECONDS = 0.26;
const ARRIVE_SECONDS = 1.05;

const SHADE_VERTEX = /* glsl */ `
varying vec3 vView;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vView = view.xyz;
  gl_Position = projectionMatrix * view;
}
`;

// Flat faces lit from the upper left; the ink dots grow with the shadow
// (or with the light, when the ink is white on black).
const SHADE_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uPaper;
uniform float uDark;
uniform float uCell;
uniform vec2 uLight;
varying vec3 vView;

void main() {
  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
  float lit = clamp(0.5 + 0.62 * dot(n, normalize(vec3(uLight, 0.62))), 0.0, 1.0);
  float ink = mix(1.0 - lit, lit, uDark);
  // Kept below the point where dots touch, so a face reads as a tone and not a mesh.
  ink = smoothstep(0.2, 1.0, ink) * 0.4;
  vec2 cell = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uCell;
  float d = length(fract(cell) - 0.5);
  float r = sqrt(ink / 3.14159);
  float edge = 0.75 / uCell;
  gl_FragColor = vec4(mix(uPaper, uInk, (1.0 - smoothstep(r - edge, r + edge, d)) * step(0.02, ink)), 1.0);
}
`;

const DOT_VERTEX = /* glsl */ `
uniform float uScale;
attribute float aSize;
varying float vSize;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  vSize = aSize * uScale / max(1.0, -view.z);
  gl_PointSize = vSize + 1.0;
}
`;

const DOT_FRAGMENT = /* glsl */ `
uniform vec3 uInk;
varying float vSize;
void main() {
  float d = length(gl_PointCoord - 0.5) * (vSize + 1.0);
  float alpha = (1.0 - smoothstep(vSize * 0.5 - 0.6, vSize * 0.5 + 0.4, d)) * smoothstep(0.4, 1.6, vSize);
  if (alpha < 0.03) discard;
  gl_FragColor = vec4(uInk, alpha);
}
`;

type Palette = {
  strong: LineMaterial;
  mid: LineMaterial;
  soft: LineMaterial;
  shade: ShaderMaterial;
  ink: MeshBasicMaterial;
  dots: ShaderMaterial;
};

function createPalette(): Palette {
  const line = (linewidth: number, opacity: number) => new LineMaterial({ linewidth, opacity, transparent: true, fog: true });
  return {
    strong: line(1.5, 1),
    mid: line(1.15, 0.62),
    soft: line(1, 0.34),
    shade: new ShaderMaterial({
      uniforms: { uInk: { value: new Vector3() }, uPaper: { value: new Vector3(1, 1, 1) }, uDark: { value: 0 }, uCell: { value: 5 }, uLight: { value: new Vector2(-0.55, 0.75) } },
      vertexShader: SHADE_VERTEX,
      fragmentShader: SHADE_FRAGMENT,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
    ink: new MeshBasicMaterial({ color: 0x000000, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    dots: new ShaderMaterial({
      uniforms: { uInk: { value: new Vector3() }, uScale: { value: 1 } },
      vertexShader: DOT_VERTEX,
      fragmentShader: DOT_FRAGMENT,
      transparent: true,
    }),
  };
}

/** Line segments from a flat list of points: a, b, a, b, … */
function lines(points: number[], material: LineMaterial) {
  const geometry = new LineSegmentsGeometry();
  geometry.setPositions(points);
  return new LineSegments2(geometry, material);
}

function ring(radius: number, sides: number, material: LineMaterial, y = 0) {
  const points: number[] = [];
  for (let i = 0; i < sides; i += 1) {
    const a = (i / sides) * Math.PI * 2;
    const b = ((i + 1) / sides) * Math.PI * 2;
    points.push(Math.cos(a) * radius, y, Math.sin(a) * radius, Math.cos(b) * radius, y, Math.sin(b) * radius);
  }
  return lines(points, material);
}

/** A shaded solid with its outline. */
function solid(geometry: BufferGeometry, p: Palette, outline = p.strong) {
  const group = new Group();
  const face: Mesh<BufferGeometry, Material> = new Mesh(geometry, p.shade);
  const edges = new EdgesGeometry(geometry, 12);
  group.add(face, lines(Array.from(edges.getAttribute("position").array), outline));
  edges.dispose();
  return { group, face };
}

const box = (w: number, h: number, d: number, p: Palette, outline?: LineMaterial) => solid(new BoxGeometry(w, h, d), p, outline);

/** The dots that travel: packets, votes and shards. */
function traffic(count: number, p: Palette) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aSize", new BufferAttribute(sizes, 1));
  const points = new Points(geometry, p.dots);
  points.frustumCulled = false;
  return {
    points,
    set(i: number, x: number, y: number, z: number, size: number) {
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      sizes[i] = size;
    },
    commit() {
      geometry.getAttribute("position").needsUpdate = true;
      geometry.getAttribute("aSize").needsUpdate = true;
    },
  };
}

function group(...children: (Group | Mesh | LineSegments2 | Points)[]) {
  const holder = new Group();
  holder.add(...children);
  return holder;
}

/** Eases in and out at both ends of a trip, so packets leave and arrive gently. */
const trip = (phase: number) => Math.sin(phase * Math.PI);

/** Checkout on top, three confirmations around a core, the merchant ledger below. */
function buildBitMomo(p: Palette): System {
  const checkout = box(2.3, 0.14, 2.3, p).group;
  const cells = ["1101", "1010", "0111", "1001"];
  const cellGeometry = new BoxGeometry(0.34, 0.12, 0.34);
  const code: Mesh[] = [];
  cells.forEach((row, z) => {
    [...row].forEach((cell, x) => {
      if (cell === "0") return;
      const block = new Mesh(cellGeometry, p.ink);
      block.position.set((x - 1.5) * 0.44, 0.14, (z - 1.5) * 0.44);
      checkout.add(block);
      code.push(block);
    });
  });

  const core = solid(new OctahedronGeometry(0.52, 0), p).group;
  const rings = [ring(0.92, 72, p.strong), ring(1.12, 72, p.mid), ring(1.32, 72, p.mid)];
  const verify = group(core, ...rings);

  const ledger = box(2.7, 0.12, 2.7, p).group;
  const grid: number[] = [];
  for (let i = 1; i < 6; i += 1) {
    const at = -1.35 + i * 0.45;
    grid.push(-1.35, 0.062, at, 1.35, 0.062, at, at, 0.062, -1.35, at, 0.062, 1.35);
  }
  ledger.add(lines(grid, p.soft));
  const bars = Array.from({ length: 4 }, (_, i) => {
    const bar = box(0.3, 1, 0.3, p).group;
    bar.position.set(-0.68 + i * 0.45, 0, 0.68);
    ledger.add(bar);
    return bar;
  });

  const lanes = [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]];
  const count = 28;
  const packets = traffic(count, p);

  return {
    parts: [group(ledger), verify, group(checkout), group(packets.points)],
    update(t, energy) {
      core.rotation.set(t * 0.3, t * 0.55, 0);
      core.scale.setScalar(1 + energy * 0.18);
      rings[0].rotation.set(Math.sin(t * 0.4) * 0.3, t * 0.3, 0.1);
      rings[1].rotation.set(Math.PI / 3 + t * 0.32, 0, 0.4);
      rings[2].rotation.set(0.5, 0, Math.PI / 2.6 + t * 0.24);

      checkout.position.y = 1.55 + Math.sin(t * 0.9) * 0.05;
      ledger.position.y = -1.6;
      code.forEach((block, i) => { block.position.y = 0.13 + Math.max(0, Math.sin(t * 1.5 - i * 0.6)) * 0.07; });
      bars.forEach((bar, i) => {
        const tall = 0.28 + (Math.sin(t * 0.9 - i * 0.9) + 1) * 0.3;
        bar.scale.y = tall;
        bar.position.y = 0.06 + tall / 2;
      });

      for (let i = 0; i < count; i += 1) {
        const [x, z] = lanes[i % 4];
        const phase = (t * 0.2 + i / count) % 1;
        // Every payment is drawn into the core before it reaches the ledger.
        const pinch = 1 - trip(phase) * 0.86;
        packets.set(i, x * pinch, 1.42 - phase * 2.9, z * pinch, 0.05 + trip(phase) * 0.045 + energy * 0.02);
      }
      packets.commit();
    },
  };
}

const waist = (u: number) => 0.58 + 0.66 * u * u;

/** Buyer and provider at either end of a tunnel, with an escrow lock around the waist. */
function buildProxyHubb(p: Palette): System {
  const reach = 1.9;
  const hoops = Array.from({ length: 11 }, (_, i) => {
    const u = (i / 10) * 2 - 1;
    const hoop = ring(waist(u), 64, i % 5 === 0 ? p.strong : p.mid);
    hoop.rotation.z = Math.PI / 2;
    hoop.position.x = u * reach;
    return hoop;
  });
  const rails: number[] = [];
  for (let r = 0; r < 14; r += 1) {
    for (let s = 0; s < 24; s += 1) {
      for (const step of [s, s + 1]) {
        const u = (step / 24) * 2 - 1;
        const a = (r / 14) * Math.PI * 2 + u * 0.7;
        rails.push(u * reach, Math.cos(a) * waist(u), Math.sin(a) * waist(u));
      }
    }
  }
  const tunnel = group(...hoops, lines(rails, p.soft));

  const buyer = solid(new IcosahedronGeometry(0.44, 0), p).group;
  const provider = solid(new IcosahedronGeometry(0.44, 0), p).group;
  buyer.position.x = -2.55;
  provider.position.x = 2.55;

  const lock = solid(new TorusGeometry(1.16, 0.13, 4, 8), p).group;
  lock.rotation.y = Math.PI / 2;
  const escrow = group(lock);

  const count = 46;
  const packets = traffic(count, p);
  return {
    parts: [tunnel, group(buyer), group(provider), escrow, group(packets.points)],
    update(t, energy) {
      buyer.rotation.set(t * 0.3, t * 0.45, 0);
      provider.rotation.set(-t * 0.3, t * 0.4, 0);
      escrow.rotation.x = t * 0.28;
      escrow.scale.setScalar(1 + energy * 0.1);
      hoops.forEach((hoop, i) => {
        const swell = 1 + Math.sin(t * 1.7 - i * 0.6) * 0.03;
        hoop.scale.set(swell, 1, swell);
      });
      for (let i = 0; i < count; i += 1) {
        const way = i % 2 === 0 ? 1 : -1;
        const phase = (t * (0.13 + (i % 5) * 0.012) + i / count) % 1;
        const u = (phase * 2 - 1) * way;
        const angle = phase * Math.PI * 3.4 * way + i * 1.7;
        const r = waist(u) * (0.3 + (i % 3) * 0.17);
        packets.set(i, u * 2.15, Math.cos(angle) * r, Math.sin(angle) * r, (0.055 + (i % 3) * 0.012 + energy * 0.02) * smoothstep(0, 0.12, trip(phase)));
      }
      packets.commit();
    },
  };
}

/** A vault that opens into encrypted shards, copied out to three storage operators. */
function buildCipherVault(p: Palette): System {
  const size = 0.56;
  const cubeGeometry = new BoxGeometry(size, size, size);
  const vault = new Group();
  const shards: { node: Group; home: Vector3; seed: number }[] = [];
  for (let i = 0; i < 27; i += 1) {
    const home = new Vector3((i % 3) - 1, (Math.floor(i / 3) % 3) - 1, Math.floor(i / 9) - 1);
    const centre = home.lengthSq() === 0;
    const { group: node, face } = solid(cubeGeometry, p);
    if (centre) face.material = p.ink;
    vault.add(node);
    shards.push({ node, home, seed: (i * 0.37) % 1 });
  }

  const orbit = 2.45;
  const path = ring(orbit, 96, p.soft);
  const operators = Array.from({ length: 3 }, () => solid(new OctahedronGeometry(0.34, 0), p).group);
  const wires = Array.from({ length: 3 }, () => lines([0, 0, 0, 1, 0, 0], p.mid));
  const forward = new Vector3(1, 0, 0);
  const heading = new Vector3();
  const count = 21;
  const packets = traffic(count, p);

  return {
    parts: [vault, group(path, ...wires), ...operators.map((operator) => group(operator)), group(packets.points)],
    update(t, energy) {
      const breath = (1 - Math.cos(t * 0.62)) / 2;
      const spread = 0.57 + smoothstep(0.1, 0.9, breath) * 0.32 + energy * 0.16;
      vault.rotation.set(Math.sin(t * 0.3) * 0.14, t * 0.16, 0);
      for (const { node, home, seed } of shards) {
        node.position.copy(home).multiplyScalar(spread);
        const loose = (spread - 0.57) * (seed - 0.5) * 1.5;
        node.rotation.set(loose, loose * 1.4, 0);
      }
      operators.forEach((operator, i) => {
        const angle = t * 0.26 + (i * Math.PI * 2) / 3;
        operator.position.set(Math.cos(angle) * orbit, 0, Math.sin(angle) * orbit);
        operator.rotation.set(t * 0.4, -t * 0.6, 0);
        heading.copy(operator.position).normalize();
        wires[i].quaternion.setFromUnitVectors(forward, heading);
        wires[i].scale.setScalar(orbit);
        for (let k = 0; k < 7; k += 1) {
          const phase = (t * 0.28 + k / 7 + i * 0.05) % 1;
          const at = 0.9 + phase * (orbit - 1.15);
          packets.set(i * 7 + k, heading.x * at, 0, heading.z * at, (0.085 + energy * 0.02) * smoothstep(0, 0.4, trip(phase)));
        }
      });
      packets.commit();
    },
  };
}

/** Seven validators vote; the fifth vote is a quorum and adds a block to the chain. */
function buildCreg(p: Palette): System {
  const domeBody = solid(new IcosahedronGeometry(0.9, 1), p).group;
  const finality = ring(1, 96, p.strong);
  const dome = group(domeBody, finality);
  dome.position.y = 0.5;

  const radius = 2.3;
  const council = new Group();
  council.position.y = 0.5;
  council.rotation.set(0.16, 0, -0.1);
  council.add(ring(radius, 96, p.soft));
  const spokes: number[] = [];
  const validators = Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 7) * Math.PI * 2;
    const node = solid(new OctahedronGeometry(0.28, 0), p);
    node.group.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    council.add(node.group);
    spokes.push(0, 0, 0, node.group.position.x, 0, node.group.position.z);
    return node;
  });
  council.add(lines(spokes, p.soft));
  const count = 35;
  const votes = traffic(count, p);
  council.add(votes.points);

  const pitch = 0.78;
  const chain = new Group();
  chain.position.y = -1.6;
  const blocks = Array.from({ length: 6 }, () => {
    const block = box(0.5, 0.5, 0.5, p).group;
    chain.add(block);
    return block;
  });
  chain.add(lines([-2.3, 0, 0, 2.3, 0, 0], p.mid));

  return {
    parts: [group(chain), dome, council],
    update(t, energy) {
      domeBody.rotation.set(Math.sin(t * 0.3) * 0.12, t * 0.2, 0);
      council.rotation.y = -t * 0.1;

      const phase = (t * 0.17) % 1;
      const quorum = smoothstep(0.66, 0.95, phase);
      validators.forEach(({ group: node, face }, i) => {
        const cast = i < 5 ? smoothstep(0.06 + i * 0.09, 0.12 + i * 0.09, phase) : 0;
        const voted = cast > 0.5 && phase < 0.985;
        face.material = voted ? p.ink : p.shade;
        node.rotation.y = t * 0.5 + cast * Math.PI * 0.5;
        node.scale.setScalar(1 + trip(cast) * 0.35);
        for (let k = 0; k < 5; k += 1) {
          const at = clamp((phase - 0.1 - i * 0.09) * 3.4 - k * 0.09, 0, 1);
          const u = 1 - at * 0.6;
          votes.set(i * 5 + k, node.position.x * u, 0, node.position.z * u, i < 5 ? 0.1 * smoothstep(0, 0.3, trip(at)) : 0);
        }
      });
      votes.commit();
      finality.scale.setScalar(0.95 + quorum * 1.35 + energy * 0.25);
      finality.visible = quorum > 0.001 || energy > 0.02;

      // The chain slides one place per block, so the end of a round matches its start.
      blocks.forEach((block, i) => {
        block.position.x = (i - 2 - quorum) * pitch;
        const scale = i === 5 ? quorum : i === 0 ? 1 - quorum : 1;
        block.visible = scale > 0.02;
        block.scale.setScalar(Math.max(0.02, scale));
      });
    },
  };
}

/** A state machine running above the microcontroller it generates code for. */
function buildNeuroBench(p: Palette): System {
  const chip = box(2.5, 0.26, 2.5, p).group;
  const mark = box(1.3, 0.06, 1.3, p, p.mid).group;
  mark.position.y = 0.16;
  chip.add(mark);
  const legGeometry = new BoxGeometry(0.1, 0.06, 0.34);
  for (let i = 0; i < 7; i += 1) {
    const at = -0.96 + i * 0.32;
    for (const side of [-1, 1]) {
      const across = new Mesh(legGeometry, p.ink);
      across.position.set(at, -0.02, side * 1.44);
      const along = new Mesh(legGeometry, p.ink);
      along.rotation.y = Math.PI / 2;
      along.position.set(side * 1.44, -0.02, at);
      chip.add(across, along);
    }
  }
  const board = group(chip);
  board.position.y = -1.45;

  const radius = 1.5;
  const machine = new Group();
  machine.position.y = 0.55;
  machine.add(ring(radius, 96, p.strong));
  const states = Array.from({ length: 4 }, (_, i) => {
    const angle = (i / 4) * Math.PI * 2;
    const node = solid(new IcosahedronGeometry(0.36, 1), p, p.mid);
    node.group.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    const halo = ring(0.58, 48, p.strong);
    halo.position.copy(node.group.position);
    machine.add(node.group, halo);
    return { ...node, halo };
  });
  const probes: number[] = [];
  for (const { group: node } of states) probes.push(node.position.x, -0.36, node.position.z, node.position.x * 0.42, -1.78, node.position.z * 0.42);
  machine.add(lines(probes, p.soft));
  const count = 16;
  const signal = traffic(count, p);
  machine.add(signal.points);

  const homes = [new Vector3(-1.7, 1.75, -0.5), new Vector3(0.1, 2.05, -0.2), new Vector3(1.7, 1.75, 0.3)];
  const devices = homes.map(() => box(0.78, 0.2, 0.5, p).group);

  return {
    parts: [board, machine, ...devices.map((device) => group(device))],
    update(t, energy) {
      // The signal waits in a state, then moves on to the next one.
      const beat = t * 0.55;
      const index = Math.floor(beat);
      const move = smoothstep(0.45, 1, beat - index);
      states.forEach(({ group: node, face, halo }, i) => {
        const on = (i === index % 4 && move < 0.5) || (i === (index + 1) % 4 && move >= 0.5);
        const strength = i === index % 4 ? 1 - smoothstep(0, 0.4, move) : i === (index + 1) % 4 ? smoothstep(0.7, 1, move) : 0;
        face.material = on ? p.ink : p.shade;
        node.rotation.y = t * 0.3;
        node.scale.setScalar(1 + strength * 0.12 + (on ? energy * 0.2 : 0));
        halo.visible = strength > 0.02;
        halo.scale.setScalar(0.75 + strength * 0.25);
      });
      for (let i = 0; i < count; i += 1) {
        const angle = ((index + Math.max(0, move - i * 0.012)) / 4) * Math.PI * 2;
        signal.set(i, Math.cos(angle) * radius, 0, Math.sin(angle) * radius, 0.17 * (1 - i / count) * (move > 0.02 && move < 0.98 ? 1 : 0));
      }
      signal.commit();
      devices.forEach((device, i) => {
        device.position.copy(homes[i]);
        device.position.y += Math.sin(t * 0.9 + i * 1.6) * 0.07;
        device.rotation.y = Math.sin(t * 0.35 + i) * 0.2;
      });
    },
  };
}

const builders: Record<SystemSlug, (p: Palette) => System> = {
  bitmomo: buildBitMomo,
  proxyhubb: buildProxyHubb,
  ciphervault: buildCipherVault,
  creg: buildCreg,
  neurobench: buildNeuroBench,
};

function disposeTree(root: Group) {
  root.traverse((item) => {
    if ("geometry" in item && item.geometry instanceof BufferGeometry) item.geometry.dispose();
  });
}

export function createSystemSculpture(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  options: { slug: SystemSlug; motion: boolean; context?: WebGL2RenderingContext },
): SculptureHandle {
  const scene = new Scene();
  const fog = new Fog(0xffffff, 8, 16);
  scene.fog = fog;
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  const palette = createPalette();
  // The rig tips with the pointer; the turntable inside it keeps turning.
  const rig = new Group();
  const turntable = new Group();
  rig.add(turntable);
  scene.add(rig);

  let slug = options.slug;
  let next: SystemSlug | null = null;
  let root = new Group();
  let system: System;
  let holders: Group[] = [];
  let built = 1; // 0 apart, 1 in place
  let energy = 0;

  const show = (id: SystemSlug) => {
    turntable.remove(root);
    disposeTree(root);
    slug = id;
    root = new Group();
    root.scale.setScalar(SIZE[id] ?? 1);
    system = builders[id](palette);
    // A holder around each part keeps the assembly apart from the part's own motion.
    holders = system.parts.map((part) => group(part));
    root.add(...holders);
    turntable.add(root);
  };

  const assemble = () => {
    const last = holders.length - 1;
    holders.forEach((holder, i) => {
      const delay = last > 0 ? (i / last) * 0.42 : 0;
      const t = clamp((built - delay) / 0.58, 0, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      holder.position.y = (1 - eased) * (i % 2 === 0 ? -1.1 : 1.1);
      holder.rotation.y = (1 - eased) * (i % 2 === 0 ? -0.9 : 0.9);
      holder.scale.setScalar(0.55 + eased * 0.45);
      holder.visible = t > 0.02;
    });
  };

  show(slug);

  const pointer = trackPointer(host, { enabled: () => stage.isRunning(), onPress: () => { energy = Math.min(1, energy + 0.8); } });
  const euler = new Euler();

  const stage = createStage({
    canvas,
    host,
    context: options.context,
    scene,
    camera,
    startTime: START_TIME,
    motion: options.motion,
    onTheme(ink, paper, dark) {
      for (const material of [palette.strong, palette.mid, palette.soft]) material.color.copy(ink);
      palette.ink.color.copy(ink);
      palette.dots.uniforms.uInk.value.set(ink.r, ink.g, ink.b);
      palette.shade.uniforms.uInk.value.set(ink.r, ink.g, ink.b);
      palette.shade.uniforms.uPaper.value.set(paper.r, paper.g, paper.b);
      palette.shade.uniforms.uDark.value = dark ? 1 : 0;
      fog.color.copy(paper);
    },
    onResize(width, height, ratio) {
      const distance = 10.4 / Math.min(1, camera.aspect * 0.92);
      camera.position.set(0, 0, distance);
      fog.near = distance - 1.2;
      fog.far = distance + 6.5;
      palette.dots.uniforms.uScale.value = (height * ratio) / (2 * Math.tan((FOV * Math.PI) / 360));
      palette.shade.uniforms.uCell.value = clamp(Math.min(width, height) / 130, 3.2, 4.4) * ratio;
    },
    onFrame(dt, time) {
      pointer.update(dt);
      energy = Math.max(0, energy - dt * 1.4);

      if (next) {
        built = Math.max(0, built - dt / LEAVE_SECONDS);
        if (built === 0) {
          show(next);
          next = null;
        }
      } else if (built < 1) built = Math.min(1, built + dt / ARRIVE_SECONDS);

      system.update(time, energy * energy);
      assemble();

      turntable.rotation.y = REST_YAW[slug] + Math.sin((time - START_TIME) * 0.16) * 0.55;
      euler.set(REST_PITCH + pointer.pitch - pointer.y * 0.14, pointer.yaw + pointer.x * 0.22, 0);
      rig.setRotationFromEuler(euler);
      palette.shade.uniforms.uLight.value.set(-0.55 + pointer.x * 0.9, 0.75 + pointer.y * 0.4);
    },
    onHide: () => pointer.reset(),
    onDispose() {
      pointer.dispose();
      disposeTree(root);
      for (const material of Object.values(palette)) material.dispose();
    },
  });

  return {
    setSystem(id) {
      if (id === slug) {
        next = null;
        return;
      }
      if (stage.isRunning()) {
        next = id;
        return;
      }
      next = null;
      built = 1;
      show(id);
      stage.redraw();
    },
    setMotion(enabled) {
      stage.setMotion(enabled);
      if (enabled) return;
      pointer.reset();
      if (next) show(next);
      next = null;
      built = 1;
      energy = 0;
      stage.redraw();
    },
    dispose: stage.dispose,
  };
}
