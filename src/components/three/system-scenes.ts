// Procedural monochrome 3D architectural sculptures for the five featured systems:
// bitmomo, proxyhubb, ciphervault, creg, neurobench.
// Pure Three.js (wireframes, subtle translucent planes, anti-aliased halftone points).
// Always dynamically imported so it never impacts initial page paint.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";

import type { SystemSlug } from "@/content/spatial";

export type SculptureHandle = {
  setSystem: (slug: SystemSlug) => void;
  setMotion: (enabled: boolean) => void;
  dispose: () => void;
};

type BuiltSystem = {
  root: Group;
  update: (t: number, pulseEnergy: number) => void;
};

type Palette = {
  lineStrong: LineBasicMaterial;
  lineMid: LineBasicMaterial;
  lineSoft: LineBasicMaterial;
  solid: MeshBasicMaterial;
  glass: MeshBasicMaterial;
  glassStrong: MeshBasicMaterial;
  dotMaterial: ShaderMaterial;
};

const DOT_VERT = /* glsl */ `
uniform float uSize;
uniform float uScale;
attribute float aWeight;
varying float vAlpha;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = max(1.0, -mv.z);
  gl_PointSize = clamp(uSize * aWeight * uScale / depth, 1.5, 16.0);
  vAlpha = clamp(aWeight * (1.0 - smoothstep(4.0, 14.0, depth)), 0.15, 1.0);
}
`;

const DOT_FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float alpha = (1.0 - smoothstep(0.28, 0.5, d)) * vAlpha;
  if (alpha < 0.015) discard;
  gl_FragColor = vec4(uColor, alpha);
}
`;

function circlePoints(radius: number, segments: number, y = 0): BufferGeometry {
  const arr = new Float32Array(segments * 3);
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    arr[i * 3] = Math.cos(a) * radius;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = Math.sin(a) * radius;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(arr, 3));
  return geo;
}

function makeWireBox(w: number, h: number, d: number, mat: LineBasicMaterial): LineSegments {
  const box = new BoxGeometry(w, h, d);
  const edges = new EdgesGeometry(box);
  box.dispose();
  return new LineSegments(edges, mat);
}

function makeGridPlane(size: number, divisions: number, mat: LineBasicMaterial): LineSegments {
  const verts: number[] = [];
  const half = size / 2;
  const step = size / divisions;
  for (let i = 0; i <= divisions; i += 1) {
    const offset = -half + i * step;
    verts.push(-half, 0, offset, half, 0, offset);
    verts.push(offset, 0, -half, offset, 0, half);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(verts), 3));
  return new LineSegments(geo, mat);
}

function makePacketCloud(count: number, material: ShaderMaterial): { points: Points; positions: Float32Array; weights: Float32Array } {
  const positions = new Float32Array(count * 3);
  const weights = new Float32Array(count);
  weights.fill(1);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("aWeight", new BufferAttribute(weights, 1));
  const points = new Points(geo, material);
  points.frustumCulled = false;
  return { points, positions, weights };
}

/** 01 — BitMomo: Three-tier verified settlement architecture. */
function buildBitMomo(p: Palette): BuiltSystem {
  const root = new Group();

  // Top tier: Checkout QR plate
  const topGroup = new Group();
  topGroup.position.y = 1.25;
  topGroup.add(makeWireBox(2.2, 0.1, 2.2, p.lineStrong));
  const topPlane = new Mesh(new BoxGeometry(2.18, 0.08, 2.18), p.glass);
  topGroup.add(topPlane);

  // Sculptural QR matrix voxels floating gently above checkout plate
  const qrPattern = [
    [1, 1, 0, 1],
    [1, 0, 1, 0],
    [0, 1, 1, 1],
    [1, 0, 0, 1],
  ];
  const voxelGeo = new BoxGeometry(0.24, 0.14, 0.24);
  const qrVoxels: Mesh[] = [];
  qrPattern.forEach((row, r) => {
    row.forEach((cell, c) => {
      if (!cell) return;
      const m = new Mesh(voxelGeo, p.solid);
      m.position.set((c - 1.5) * 0.42, 0.16, (r - 1.5) * 0.42);
      topGroup.add(m);
      qrVoxels.push(m);
    });
  });
  root.add(topGroup);

  // Middle tier: Verification finality core & 3 confirmation rings
  const coreGroup = new Group();
  const octGeo = new OctahedronGeometry(0.56, 0);
  const coreWire = new LineSegments(new EdgesGeometry(octGeo), p.lineStrong);
  const coreInner = new Mesh(new OctahedronGeometry(0.26, 0), p.solid);
  octGeo.dispose();
  coreGroup.add(coreWire, coreInner);

  const ring1 = new LineLoop(circlePoints(1.05, 64), p.lineStrong);
  const ring2 = new LineLoop(circlePoints(1.26, 64), p.lineMid);
  ring2.rotation.x = Math.PI / 3;
  const ring3 = new LineLoop(circlePoints(1.48, 64), p.lineSoft);
  ring3.rotation.z = Math.PI / 2.6;
  coreGroup.add(ring1, ring2, ring3);
  root.add(coreGroup);

  // Bottom tier: Merchant ledger grid & credit columns
  const bottomGroup = new Group();
  bottomGroup.position.y = -1.25;
  bottomGroup.add(makeWireBox(2.55, 0.08, 2.55, p.lineStrong));
  bottomGroup.add(makeGridPlane(2.45, 6, p.lineSoft));
  const bottomFill = new Mesh(new BoxGeometry(2.5, 0.06, 2.5), p.glass);
  bottomGroup.add(bottomFill);

  const pillars: Mesh[] = [];
  const pillarGeo = new BoxGeometry(0.16, 0.5, 0.16);
  for (let i = 0; i < 4; i += 1) {
    const bar = new Mesh(pillarGeo, p.solid);
    bar.position.set(-0.78 + i * 0.52, 0.25, 0.78);
    bottomGroup.add(bar);
    pillars.push(bar);
  }
  root.add(bottomGroup);

  // Four vertical settlement conduits
  const conduitVerts: number[] = [];
  const corners = [
    [-0.95, -0.95],
    [0.95, -0.95],
    [0.95, 0.95],
    [-0.95, 0.95],
  ];
  for (const [cx, cz] of corners) {
    conduitVerts.push(cx, 1.2, cz, cx, -1.2, cz);
  }
  const conduitGeo = new BufferGeometry();
  conduitGeo.setAttribute("position", new BufferAttribute(new Float32Array(conduitVerts), 3));
  root.add(new LineSegments(conduitGeo, p.lineSoft));

  // Animated descending verification packets
  const packetCount = 24;
  const cloud = makePacketCloud(packetCount, p.dotMaterial);
  root.add(cloud.points);

  return {
    root,
    update(t, pulseEnergy) {
      coreWire.rotation.y = t * 0.7;
      coreWire.rotation.x = t * 0.35;
      coreInner.rotation.y = -t * 1.1;
      const coreScale = 1 + Math.sin(t * 2.4) * 0.08 + pulseEnergy * 0.25;
      coreInner.scale.setScalar(coreScale);

      ring1.rotation.y = t * 0.55;
      ring1.rotation.x = Math.sin(t * 0.4) * 0.25;
      ring2.rotation.y = -t * 0.75;
      ring3.rotation.x = t * 0.48;

      topGroup.position.y = 1.26 + Math.sin(t * 1.1) * 0.05;
      bottomGroup.position.y = -1.26 - Math.sin(t * 1.1) * 0.04;

      qrVoxels.forEach((v, idx) => {
        v.position.y = 0.14 + Math.sin(t * 2.1 + idx * 0.7) * 0.04;
      });

      pillars.forEach((bar, idx) => {
        const s = 0.35 + ((Math.sin(t * 1.4 - idx * 0.8) + 1) * 0.5) * 0.95;
        bar.scale.y = s;
        bar.position.y = 0.25 * s;
      });

      const posAttr = cloud.points.geometry.getAttribute("position") as BufferAttribute;
      const wAttr = cloud.points.geometry.getAttribute("aWeight") as BufferAttribute;
      for (let i = 0; i < packetCount; i += 1) {
        const lane = i % 4;
        const phase = ((t * 0.38 + i / packetCount) % 1);
        const y = 1.18 - phase * 2.36;
        const pinch = 1 - Math.sin(phase * Math.PI) * 0.58;
        const [cx, cz] = corners[lane];
        cloud.positions[i * 3] = cx * pinch;
        cloud.positions[i * 3 + 1] = y;
        cloud.positions[i * 3 + 2] = cz * pinch;
        cloud.weights[i] = 0.55 + Math.sin(phase * Math.PI) * 0.85 + pulseEnergy * 0.4;
      }
      posAttr.needsUpdate = true;
      wAttr.needsUpdate = true;
    },
  };
}

/** 02 — ProxyHubb: Escrowed hyperbolic routing tunnel + Solana lock ring. */
function buildProxyHubb(p: Palette): BuiltSystem {
  const root = new Group();
  const tunnelGroup = new Group();
  tunnelGroup.rotation.z = Math.PI / 2;
  root.add(tunnelGroup);

  // Hyperbolic wireframe tunnel rings along local Y axis (-1.9 to +1.9)
  const ringsCount = 11;
  const tunnelRings: LineLoop[] = [];
  for (let i = 0; i < ringsCount; i += 1) {
    const u = (i / (ringsCount - 1)) * 2 - 1; // -1..1
    const radius = 0.64 + 0.66 * (u * u);
    const ring = new LineLoop(circlePoints(radius, 48, u * 1.9), i === 5 ? p.lineStrong : p.lineMid);
    tunnelGroup.add(ring);
    tunnelRings.push(ring);
  }

  // Longitudinal hyperbolic spline wires
  const railVerts: number[] = [];
  const rails = 12;
  const steps = 18;
  for (let r = 0; r < rails; r += 1) {
    const baseAngle = (r / rails) * Math.PI * 2;
    for (let s = 0; s < steps; s += 1) {
      const u0 = (s / steps) * 2 - 1;
      const u1 = ((s + 1) / steps) * 2 - 1;
      const rad0 = 0.64 + 0.66 * (u0 * u0);
      const rad1 = 0.64 + 0.66 * (u1 * u1);
      const twist0 = baseAngle + u0 * 0.45;
      const twist1 = baseAngle + u1 * 0.45;
      railVerts.push(
        Math.cos(twist0) * rad0, u0 * 1.9, Math.sin(twist0) * rad0,
        Math.cos(twist1) * rad1, u1 * 1.9, Math.sin(twist1) * rad1,
      );
    }
  }
  const railGeo = new BufferGeometry();
  railGeo.setAttribute("position", new BufferAttribute(new Float32Array(railVerts), 3));
  tunnelGroup.add(new LineSegments(railGeo, p.lineSoft));

  // Buyer & Provider endpoint icosahedra
  const endGeo = new IcosahedronGeometry(0.42, 0);
  const endEdges = new EdgesGeometry(endGeo);
  endGeo.dispose();
  const buyer = new LineSegments(endEdges, p.lineStrong);
  buyer.position.set(-2.35, 0, 0);
  const provider = new LineSegments(endEdges, p.lineStrong);
  provider.position.set(2.35, 0, 0);
  const buyerCore = new Mesh(new OctahedronGeometry(0.16, 0), p.solid);
  buyer.add(buyerCore);
  const providerCore = new Mesh(new OctahedronGeometry(0.16, 0), p.solid);
  provider.add(providerCore);
  root.add(buyer, provider);

  // Solana Escrow Lock Ring encircling waist
  const escrowGroup = new Group();
  const lockOuter = new LineLoop(circlePoints(1.48, 8), p.lineStrong);
  lockOuter.rotation.z = Math.PI / 2;
  const lockInner = new LineLoop(circlePoints(1.22, 32), p.lineMid);
  lockInner.rotation.z = Math.PI / 2;
  // Escrow radial meter ticks
  const tickVerts: number[] = [];
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = 1.24;
    const r1 = i % 3 === 0 ? 1.44 : 1.33;
    tickVerts.push(0, Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * r1, Math.sin(a) * r1);
  }
  const tickGeo = new BufferGeometry();
  tickGeo.setAttribute("position", new BufferAttribute(new Float32Array(tickVerts), 3));
  escrowGroup.add(lockOuter, lockInner, new LineSegments(tickGeo, p.lineStrong));
  root.add(escrowGroup);

  // Bidirectional spiraling traffic particles through the tunnel
  const packetCount = 44;
  const cloud = makePacketCloud(packetCount, p.dotMaterial);
  root.add(cloud.points);

  return {
    root,
    update(t, pulseEnergy) {
      buyer.rotation.y = t * 0.8;
      buyer.rotation.x = t * 0.5;
      provider.rotation.y = -t * 0.8;
      provider.rotation.z = t * 0.4;

      escrowGroup.rotation.x = t * 0.55;
      const lockScale = 1 + Math.sin(t * 2.2) * 0.04 + pulseEnergy * 0.16;
      escrowGroup.scale.setScalar(lockScale);

      tunnelRings.forEach((ring, idx) => {
        const wave = 1 + Math.sin(t * 2.6 - idx * 0.55) * 0.04;
        ring.scale.set(wave, 1, wave);
      });

      const posAttr = cloud.points.geometry.getAttribute("position") as BufferAttribute;
      const wAttr = cloud.points.geometry.getAttribute("aWeight") as BufferAttribute;
      for (let i = 0; i < packetCount; i += 1) {
        const dir = i % 2 === 0 ? 1 : -1;
        const speed = 0.34 + (i % 5) * 0.04;
        const phase = ((t * speed + i / packetCount) % 1);
        const u = (phase * 2 - 1) * dir;
        const r = (0.34 + 0.36 * (u * u)) * (0.7 + (i % 3) * 0.15);
        const theta = phase * Math.PI * 6 * dir + i * 0.9;
        cloud.positions[i * 3] = u * 2.05;
        cloud.positions[i * 3 + 1] = Math.cos(theta) * r;
        cloud.positions[i * 3 + 2] = Math.sin(theta) * r;
        cloud.weights[i] = (1 - Math.abs(u) * 0.35) * (0.85 + pulseEnergy * 0.45);
      }
      posAttr.needsUpdate = true;
      wAttr.needsUpdate = true;
    },
  };
}

/** 03 — CipherVault: Zero-knowledge 3×3×3 sharded monolith + 3 storage operators. */
function buildCipherVault(p: Palette): BuiltSystem {
  const root = new Group();
  const vaultGroup = new Group();
  root.add(vaultGroup);

  type Shard = { mesh: Group; dir: Vector3; base: Vector3; seed: number };
  const shards: Shard[] = [];
  const subSize = 0.42;
  const gap = 0.48;
  const subBoxGeo = new BoxGeometry(subSize, subSize, subSize);
  const subEdges = new EdgesGeometry(subBoxGeo);
  const innerSolidGeo = new BoxGeometry(subSize * 0.48, subSize * 0.48, subSize * 0.48);

  let idx = 0;
  for (let x = -1; x <= 1; x += 1) {
    for (let y = -1; y <= 1; y += 1) {
      for (let z = -1; z <= 1; z += 1) {
        const g = new Group();
        const isCenter = x === 0 && y === 0 && z === 0;
        const wire = new LineSegments(subEdges, isCenter ? p.lineStrong : p.lineMid);
        g.add(wire);
        if (isCenter) {
          g.add(new Mesh(new BoxGeometry(subSize * 0.72, subSize * 0.72, subSize * 0.72), p.solid));
        } else if ((x + y + z + 3) % 2 === 0) {
          g.add(new Mesh(innerSolidGeo, p.glassStrong));
        }
        const base = new Vector3(x * gap, y * gap, z * gap);
        const dir = base.clone().normalize();
        g.position.copy(base);
        vaultGroup.add(g);
        shards.push({ mesh: g, dir, base, seed: (idx * 0.37) % 1 });
        idx += 1;
      }
    }
  }
  subBoxGeo.dispose();

  // Anchoring meridian orbit
  const anchorRing = new LineLoop(circlePoints(2.2, 72), p.lineSoft);
  anchorRing.rotation.x = Math.PI / 2.8;
  root.add(anchorRing);

  // 3 Orbiting storage operators
  const opGeo = new OctahedronGeometry(0.28, 0);
  const opEdges = new EdgesGeometry(opGeo);
  opGeo.dispose();
  const operators: Group[] = [];
  for (let i = 0; i < 3; i += 1) {
    const op = new Group();
    op.add(new LineSegments(opEdges, p.lineStrong));
    op.add(new Mesh(new OctahedronGeometry(0.11, 0), p.solid));
    root.add(op);
    operators.push(op);
  }

  // Dynamic cryptographic replication rays from vault to the 3 operators
  const rayPositions = new Float32Array(3 * 2 * 3);
  const rayGeo = new BufferGeometry();
  rayGeo.setAttribute("position", new BufferAttribute(rayPositions, 3));
  const rays = new LineSegments(rayGeo, p.lineMid);
  root.add(rays);

  // Ciphertext replication packets
  const packetCount = 18;
  const cloud = makePacketCloud(packetCount, p.dotMaterial);
  root.add(cloud.points);

  return {
    root,
    update(t, pulseEnergy) {
      // Smooth breathe cycle: sealed → exploded FastCDC shards → sealed
      const cycle = (Math.sin(t * 0.9 - Math.PI / 2) + 1) * 0.5;
      const spread = (cycle * cycle * 0.62) + pulseEnergy * 0.45;

      vaultGroup.rotation.y = t * 0.28;
      vaultGroup.rotation.x = Math.sin(t * 0.35) * 0.24;

      shards.forEach((s) => {
        if (s.dir.lengthSq() === 0) return;
        const localSpread = spread * (0.75 + s.seed * 0.5);
        s.mesh.position.copy(s.base).addScaledVector(s.dir, localSpread);
        s.mesh.rotation.x = localSpread * 0.7 * (s.seed > 0.5 ? 1 : -1);
        s.mesh.rotation.y = localSpread * 0.9;
      });

      anchorRing.rotation.z = t * 0.22;

      const rayAttr = rays.geometry.getAttribute("position") as BufferAttribute;
      const posAttr = cloud.points.geometry.getAttribute("position") as BufferAttribute;
      const wAttr = cloud.points.geometry.getAttribute("aWeight") as BufferAttribute;

      operators.forEach((op, i) => {
        const a = t * 0.45 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * 2.2;
        const oy = Math.sin(a * 2) * 0.48;
        const oz = Math.sin(a) * 2.2;
        op.position.set(ox, oy, oz);
        op.rotation.y = -t * 1.1;
        op.rotation.x = t * 0.6;

        // Ray from center to operator
        rayPositions[i * 6] = 0;
        rayPositions[i * 6 + 1] = 0;
        rayPositions[i * 6 + 2] = 0;
        rayPositions[i * 6 + 3] = ox;
        rayPositions[i * 6 + 4] = oy;
        rayPositions[i * 6 + 5] = oz;

        // 6 ciphertext packets per operator ray
        for (let k = 0; k < 6; k += 1) {
          const idxP = i * 6 + k;
          const phase = (t * 0.55 + k / 6 + i * 0.17) % 1;
          cloud.positions[idxP * 3] = ox * phase;
          cloud.positions[idxP * 3 + 1] = oy * phase;
          cloud.positions[idxP * 3 + 2] = oz * phase;
          cloud.weights[idxP] = (0.5 + Math.sin(phase * Math.PI) * 0.7) * (0.5 + cycle * 0.65);
        }
      });

      rayAttr.needsUpdate = true;
      posAttr.needsUpdate = true;
      wAttr.needsUpdate = true;
    },
  };
}

/** 04 — CREG: PBFT Consensus Quorum Sphere + 7 validators + finalized block chain. */
function buildCreg(p: Palette): BuiltSystem {
  const root = new Group();

  // Central geodesic manifest dome
  const domeGeo = new IcosahedronGeometry(0.92, 1);
  const domeWire = new LineSegments(new EdgesGeometry(domeGeo), p.lineStrong);
  const domeFill = new Mesh(domeGeo, p.glass);
  const coreGroup = new Group();
  coreGroup.position.y = 0.25;
  coreGroup.add(domeWire, domeFill);
  root.add(coreGroup);

  // Expanding finality ring
  const finalityRing = new LineLoop(circlePoints(1.0, 64), p.lineStrong);
  finalityRing.position.y = 0.25;
  finalityRing.rotation.x = Math.PI / 2;
  root.add(finalityRing);

  // 7 Validator octahedra in an inclined orbital ring
  const validators = 7;
  const ringGroup = new Group();
  ringGroup.position.y = 0.25;
  ringGroup.rotation.x = 0.26;
  ringGroup.rotation.z = -0.14;
  ringGroup.add(new LineLoop(circlePoints(2.05, 72), p.lineSoft));
  root.add(ringGroup);

  const valGeo = new OctahedronGeometry(0.24, 0);
  const valEdges = new EdgesGeometry(valGeo);
  valGeo.dispose();
  const valCoreGeo = new OctahedronGeometry(0.13, 0);

  const valNodes: { group: Group; core: Mesh; pos: Vector3 }[] = [];
  const spokeVerts: number[] = [];

  for (let i = 0; i < validators; i += 1) {
    const a = (i / validators) * Math.PI * 2;
    const vx = Math.cos(a) * 2.05;
    const vz = Math.sin(a) * 2.05;
    const g = new Group();
    g.position.set(vx, 0, vz);
    g.add(new LineSegments(valEdges, p.lineStrong));
    const core = new Mesh(valCoreGeo, p.solid);
    g.add(core);
    ringGroup.add(g);
    valNodes.push({ group: g, core, pos: new Vector3(vx, 0, vz) });
    spokeVerts.push(0, 0, 0, vx, 0, vz);
  }
  const spokeGeo = new BufferGeometry();
  spokeGeo.setAttribute("position", new BufferAttribute(new Float32Array(spokeVerts), 3));
  ringGroup.add(new LineSegments(spokeGeo, p.lineSoft));

  // Quorum vote pulses travelling along the 5 active spokes
  const packetCount = 21;
  const cloud = makePacketCloud(packetCount, p.dotMaterial);
  ringGroup.add(cloud.points);

  // Finalized chain of 5 miniature 3D blocks below the dome
  const chainGroup = new Group();
  chainGroup.position.y = -1.45;
  const chainBlocks: Group[] = [];
  for (let b = 0; b < 5; b += 1) {
    const bg = new Group();
    bg.position.x = (b - 2) * 0.62;
    bg.add(makeWireBox(0.34, 0.34, 0.34, p.lineStrong));
    if (b <= 3) bg.add(new Mesh(new BoxGeometry(0.18, 0.18, 0.18), p.solid));
    chainGroup.add(bg);
    chainBlocks.push(bg);
  }
  // Chain connector spine
  const chainLineGeo = new BufferGeometry();
  chainLineGeo.setAttribute("position", new BufferAttribute(new Float32Array([-1.24, 0, 0, 1.24, 0, 0]), 3));
  chainGroup.add(new LineSegments(chainLineGeo, p.lineMid));
  root.add(chainGroup);

  return {
    root,
    update(t, pulseEnergy) {
      coreGroup.rotation.y = t * 0.25;
      coreGroup.rotation.x = Math.sin(t * 0.4) * 0.16;
      ringGroup.rotation.y = -t * 0.18;

      // PBFT quorum cycle: 0..5 validators light up sequentially then trigger finality
      const phase = (t * 0.32) % 1;
      const activeVotes = Math.min(5, Math.floor(phase * 7));

      valNodes.forEach((node, i) => {
        const voted = i < activeVotes;
        node.group.rotation.y = t * (voted ? 1.5 : 0.4);
        const s = voted ? 1.15 + Math.sin(t * 4 + i) * 0.12 : 0.35;
        node.core.scale.setScalar(s);
      });

      const finalityPulse = phase > 0.72 ? (phase - 0.72) / 0.28 : 0;
      const ringScale = 0.92 + finalityPulse * 1.35 + pulseEnergy * 0.4;
      finalityRing.scale.setScalar(ringScale);

      chainBlocks.forEach((b, idx) => {
        b.rotation.y = t * 0.4 + idx * 0.3;
        const pop = idx === 3 && phase > 0.72 ? 1.2 : 1;
        b.scale.setScalar(pop);
      });

      const posAttr = cloud.points.geometry.getAttribute("position") as BufferAttribute;
      const wAttr = cloud.points.geometry.getAttribute("aWeight") as BufferAttribute;
      for (let i = 0; i < packetCount; i += 1) {
        const vIdx = i % validators;
        const sub = Math.floor(i / validators);
        const travel = (t * 0.75 + sub * 0.33 + vIdx * 0.11) % 1;
        const pos = valNodes[vIdx].pos;
        const u = 1 - travel; // inward vote toward core
        cloud.positions[i * 3] = pos.x * u;
        cloud.positions[i * 3 + 1] = 0;
        cloud.positions[i * 3 + 2] = pos.z * u;
        cloud.weights[i] = vIdx < activeVotes ? 0.9 + pulseEnergy * 0.4 : 0.2;
      }
      posAttr.needsUpdate = true;
      wAttr.needsUpdate = true;
    },
  };
}

/** 05 — NeuroBench: Silicon microcontroller die + orbital 4-state FSM ring. */
function buildNeuroBench(p: Palette): BuiltSystem {
  const root = new Group();

  // Base QFP microcontroller silicon die with 24 perimeter pins
  const dieGroup = new Group();
  dieGroup.position.y = -0.95;
  dieGroup.add(makeWireBox(2.2, 0.16, 2.2, p.lineStrong));
  dieGroup.add(makeGridPlane(1.7, 4, p.lineSoft));
  dieGroup.add(new Mesh(new BoxGeometry(2.16, 0.14, 2.16), p.glass));

  const pinVerts: number[] = [];
  for (let i = 0; i < 6; i += 1) {
    const offset = -0.75 + i * 0.3;
    // Four sides of the QFP package
    pinVerts.push(offset, 0, 1.1, offset, 0, 1.48);
    pinVerts.push(offset, 0, -1.1, offset, 0, -1.48);
    pinVerts.push(1.1, 0, offset, 1.48, 0, offset);
    pinVerts.push(-1.1, 0, offset, -1.48, 0, offset);
  }
  const pinGeo = new BufferGeometry();
  pinGeo.setAttribute("position", new BufferAttribute(new Float32Array(pinVerts), 3));
  dieGroup.add(new LineSegments(pinGeo, p.lineMid));
  root.add(dieGroup);

  // Elevated 4-state FSM diamond ring (Idle, Sample, Transmit, Sleep)
  const fsmGroup = new Group();
  fsmGroup.position.y = 0.52;
  const ringRadius = 1.42;
  fsmGroup.add(new LineLoop(circlePoints(ringRadius, 64), p.lineMid));
  fsmGroup.add(new LineLoop(circlePoints(ringRadius * 0.62, 48), p.lineSoft));
  root.add(fsmGroup);

  const statePositions = [
    new Vector3(-ringRadius, 0, 0),
    new Vector3(0, 0, -ringRadius),
    new Vector3(ringRadius, 0, 0),
    new Vector3(0, 0, ringRadius),
  ];

  const nodeGeo = new IcosahedronGeometry(0.32, 1);
  const nodeEdges = new EdgesGeometry(nodeGeo);
  nodeGeo.dispose();
  const innerGeo = new OctahedronGeometry(0.16, 0);

  const stateNodes = statePositions.map((pos) => {
    const g = new Group();
    g.position.copy(pos);
    g.add(new LineSegments(nodeEdges, p.lineStrong));
    const core = new Mesh(innerGeo, p.solid);
    const halo = new LineLoop(circlePoints(0.48, 32), p.lineStrong);
    g.add(core, halo);
    fsmGroup.add(g);
    return { group: g, core, halo };
  });

  // Vertical probe pins linking states down to the silicon die
  const probeVerts: number[] = [];
  statePositions.forEach((pos) => {
    probeVerts.push(pos.x, 0.52, pos.z, pos.x * 0.65, -0.88, pos.z * 0.65);
  });
  const probeGeo = new BufferGeometry();
  probeGeo.setAttribute("position", new BufferAttribute(new Float32Array(probeVerts), 3));
  root.add(new LineSegments(probeGeo, p.lineSoft));

  // 3 floating hardware peripheral register chips (TIMER, ADC, UART)
  const periphChips = [
    new Vector3(-1.5, 1.32, -0.4),
    new Vector3(0.4, 1.48, -1.35),
    new Vector3(1.5, 1.32, 0.4),
  ].map((pos) => {
    const g = new Group();
    g.position.copy(pos);
    g.add(makeWireBox(0.54, 0.14, 0.34, p.lineStrong));
    g.add(new Mesh(new BoxGeometry(0.5, 0.12, 0.3), p.glassStrong));
    root.add(g);
    return g;
  });

  // Animated execution pulse gliding around the state machine circle
  const packetCount = 24;
  const cloud = makePacketCloud(packetCount, p.dotMaterial);
  fsmGroup.add(cloud.points);

  return {
    root,
    update(t, pulseEnergy) {
      const activeIdx = Math.floor(t * 0.85) % 4;
      fsmGroup.rotation.y = Math.sin(t * 0.3) * 0.18;

      stateNodes.forEach((n, idx) => {
        const active = idx === activeIdx;
        n.group.rotation.y = t * (active ? 1.8 : 0.45);
        n.core.scale.setScalar(active ? 1.35 + pulseEnergy * 0.35 : 0.42);
        n.halo.scale.setScalar(active ? 1.15 + Math.sin(t * 5) * 0.08 : 0.001);
        n.halo.rotation.x = t * 1.4;
      });

      periphChips.forEach((chip, idx) => {
        chip.position.y = (idx === 1 ? 1.46 : 1.3) + Math.sin(t * 1.6 + idx * 1.4) * 0.08;
        chip.rotation.y = Math.sin(t * 0.6 + idx) * 0.25;
      });

      const posAttr = cloud.points.geometry.getAttribute("position") as BufferAttribute;
      const wAttr = cloud.points.geometry.getAttribute("aWeight") as BufferAttribute;
      for (let i = 0; i < packetCount; i += 1) {
        const a = t * 1.35 + (i / packetCount) * Math.PI * 2;
        cloud.positions[i * 3] = Math.cos(a) * ringRadius;
        cloud.positions[i * 3 + 1] = Math.sin(a * 4) * 0.06;
        cloud.positions[i * 3 + 2] = Math.sin(a) * ringRadius;
        const head = ((i / packetCount) + 0.15) % 1;
        cloud.weights[i] = 0.35 + Math.pow(head, 2) * 0.95 + pulseEnergy * 0.35;
      }
      posAttr.needsUpdate = true;
      wAttr.needsUpdate = true;
    },
  };
}

function buildSystem(slug: SystemSlug, palette: Palette): BuiltSystem {
  switch (slug) {
    case "bitmomo":
      return buildBitMomo(palette);
    case "proxyhubb":
      return buildProxyHubb(palette);
    case "ciphervault":
      return buildCipherVault(palette);
    case "creg":
      return buildCreg(palette);
    case "neurobench":
      return buildNeuroBench(palette);
  }
}

function disposeObjectTree(root: Group) {
  root.traverse((obj) => {
    if ("geometry" in obj && obj.geometry instanceof BufferGeometry) {
      obj.geometry.dispose();
    }
  });
}

export function createSystemSculpture(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  options: { slug: SystemSlug; motion: boolean; context?: WebGL2RenderingContext },
): SculptureHandle {
  const renderer = new WebGLRenderer({ canvas, context: options.context, alpha: true, antialias: false, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(0, 1.35, 7.2);
  camera.lookAt(0, 0, 0);

  const color = new Color(0x000000);
  const dotUniforms = {
    uColor: { value: color.clone() },
    uSize: { value: 0.13 },
    uScale: { value: 420 },
  };
  const palette: Palette = {
    lineStrong: new LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.9 }),
    lineMid: new LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 }),
    lineSoft: new LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2 }),
    solid: new MeshBasicMaterial({ color: 0x000000 }),
    glass: new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.055, side: DoubleSide, depthWrite: false }),
    glassStrong: new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12, side: DoubleSide, depthWrite: false }),
    dotMaterial: new ShaderMaterial({
      uniforms: dotUniforms,
      vertexShader: DOT_VERT,
      fragmentShader: DOT_FRAG,
      transparent: true,
      depthWrite: false,
    }),
  };

  const stage = new Group();
  scene.add(stage);

  let currentSlug: SystemSlug = options.slug;
  let pendingSlug: SystemSlug | null = null;
  let built = buildSystem(currentSlug, palette);
  stage.add(built.root);

  // State
  let motion = options.motion;
  let visible = false;
  let disposed = false;
  let frame = 0;
  let time = 3.2;
  let last = performance.now();
  let pulseEnergy = 0;

  // Smooth spring transition when swapping between projects
  let swapPhase: "idle" | "out" | "in" = "idle";
  let swapProgress = 1;

  // Pointer drag orbit + gentle hover parallax
  let dragPointer: number | null = null;
  let dragX = 0;
  let dragY = 0;
  let rotY = 0.45;
  let rotX = 0.22;
  let targetRotY = 0.45;
  let targetRotX = 0.22;
  let velY = 0;
  let velX = 0;
  let hoverX = 0;
  let hoverY = 0;

  const syncColor = () => {
    const style = getComputedStyle(host).color;
    color.setStyle(style);
    palette.lineStrong.color.copy(color);
    palette.lineMid.color.copy(color);
    palette.lineSoft.color.copy(color);
    palette.solid.color.copy(color);
    palette.glass.color.copy(color);
    palette.glassStrong.color.copy(color);
    dotUniforms.uColor.value.copy(color);
  };

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Adjust camera distance so sculpture fits comfortably on square or wide cards
    const narrow = Math.max(0, 1.18 - camera.aspect);
    camera.position.set(0, 1.25, 7.1 + narrow * 2.9);
    camera.lookAt(0, 0, 0);
    dotUniforms.uScale.value = (height * ratio) / (2 * Math.tan((36 * Math.PI) / 360));
  };

  const swapTo = (slug: SystemSlug) => {
    stage.remove(built.root);
    disposeObjectTree(built.root);
    currentSlug = slug;
    built = buildSystem(slug, palette);
    stage.add(built.root);
    built.update(time, pulseEnergy);
  };

  const render = () => renderer.render(scene, camera);

  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  const tick = (now: number) => {
    frame = 0;
    if (disposed || !visible || !motion || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;

    if (motion) {
      time += dt;
      pulseEnergy = Math.max(0, pulseEnergy - dt * 1.8);
      if (dragPointer === null) {
        targetRotY += dt * 0.26 + velY * dt * 60;
        targetRotX += velX * dt * 60;
        velY *= Math.pow(0.91, dt * 60);
        velX *= Math.pow(0.91, dt * 60);
      }
    }

    targetRotX = Math.max(-0.85, Math.min(0.95, targetRotX));
    const damp = 1 - Math.exp(-dt * 8.5);
    rotY += (targetRotY + hoverX * 0.25 - rotY) * damp;
    rotX += (targetRotX + hoverY * 0.18 - rotX) * damp;

    // 3D scale/spin transition between systems
    let scale = 1;
    let swapSpin = 0;
    if (swapPhase === "out") {
      swapProgress = Math.max(0, swapProgress - dt * 5.2);
      const ease = swapProgress * swapProgress;
      scale = 0.65 + ease * 0.35;
      swapSpin = (1 - ease) * 0.75;
      if (swapProgress <= 0 && pendingSlug) {
        swapTo(pendingSlug);
        pendingSlug = null;
        swapPhase = "in";
      }
    } else if (swapPhase === "in") {
      swapProgress = Math.min(1, swapProgress + dt * 3.4);
      const inv = 1 - swapProgress;
      const easeOut = 1 - inv * inv * inv;
      scale = 0.68 + easeOut * 0.32;
      swapSpin = -(1 - easeOut) * 0.65;
      if (swapProgress >= 1) swapPhase = "idle";
    }

    stage.rotation.y = rotY + swapSpin;
    stage.rotation.x = rotX;
    stage.scale.setScalar(scale);

    built.update(time, pulseEnergy);
    render();

    frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (frame || disposed || !visible || !motion || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!motion || !event.isPrimary || event.button !== 0) return;
    dragPointer = event.pointerId;
    host.setPointerCapture(event.pointerId);
    dragX = event.clientX;
    dragY = event.clientY;
    velY = 0;
    velX = 0;
    pulseEnergy = Math.min(1, pulseEnergy + 0.65);
    start();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!motion || !event.isPrimary) return;
    if (event.pointerId === dragPointer) {
      const dx = event.clientX - dragX;
      const dy = event.clientY - dragY;
      dragX = event.clientX;
      dragY = event.clientY;
      targetRotY += dx * 0.01;
      targetRotX += dy * 0.008;
      velY = dx * 0.0018;
      velX = dy * 0.0014;
      start();
      return;
    }
    if (event.pointerType !== "touch") {
      const r = host.getBoundingClientRect();
      hoverX = ((event.clientX - r.left) / r.width) * 2 - 1;
      hoverY = ((event.clientY - r.top) / r.height) * 2 - 1;
    } else {
      hoverX = 0;
      hoverY = 0;
    }
  };

  const onPointerLeave = () => { hoverX = hoverY = 0; };
  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId === dragPointer) dragPointer = null;
  };

  const onVisibility = () => document.hidden ? stop() : start();

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else {
      onPointerLeave();
      stop();
    }
  });
  intersection.observe(host);

  const resizeObserver = new ResizeObserver(() => {
    resize();
    render();
  });
  resizeObserver.observe(host);

  const themeObserver = new MutationObserver(() => {
    syncColor();
    render();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  host.addEventListener("pointerdown", onPointerDown);
  host.addEventListener("pointermove", onPointerMove, { passive: true });
  host.addEventListener("pointerleave", onPointerLeave);
  host.addEventListener("lostpointercapture", onPointerUp);
  document.addEventListener("visibilitychange", onVisibility);

  syncColor();
  resize();
  built.update(time, 0);
  stage.rotation.set(rotX, rotY, 0);
  render();

  return {
    setSystem(slug) {
      if (slug === currentSlug && !pendingSlug) return;
      if (!motion || !visible) {
        pendingSlug = null;
        swapPhase = "idle";
        stage.scale.setScalar(1);
        swapTo(slug);
        render();
        return;
      }
      pendingSlug = slug;
      if (swapPhase !== "out") {
        swapProgress = swapPhase === "in" ? swapProgress : 1;
        swapPhase = "out";
      }
      pulseEnergy = 0.7;
      start();
    },
    setMotion(enabled) {
      motion = enabled;
      if (enabled) start();
      else {
        stop();
        if (pendingSlug && pendingSlug !== currentSlug) swapTo(pendingSlug);
        pendingSlug = null;
        swapPhase = "idle";
        velX = velY = pulseEnergy = hoverX = hoverY = 0;
        stage.scale.setScalar(1);
        render();
      }
    },
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      intersection.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      host.removeEventListener("lostpointercapture", onPointerUp);
      document.removeEventListener("visibilitychange", onVisibility);
      disposeObjectTree(built.root);
      palette.lineStrong.dispose();
      palette.lineMid.dispose();
      palette.lineSoft.dispose();
      palette.solid.dispose();
      palette.glass.dispose();
      palette.glassStrong.dispose();
      palette.dotMaterial.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
