export interface WorkerRequest {
  id: number;
  task: 'orbital' | 'spiral-galaxy' | 'cosmic-web' | 'star-cluster';
  count: number;
  orbitalType?: '1s' | '2p' | '3d' | '5f';
  seed?: number;
}

export interface WorkerResponse {
  id: number;
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  extraLines?: Float32Array;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateOrbitalCloud(
  count: number,
  orbitalType: '1s' | '2p' | '3d' | '5f',
  seed: number
): Omit<WorkerResponse, 'id'> {
  const rand = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  let i = 0;
  let guard = 0;
  const maxAttempts = count * 45;

  while (i < count && guard < maxAttempts) {
    guard++;
    // Sample inside normalized sphere [-0.55, 0.55]
    const x = (rand() * 2 - 1) * 0.55;
    const y = (rand() * 2 - 1) * 0.55;
    const z = (rand() * 2 - 1) * 0.55;
    const r = Math.sqrt(x * x + y * y + z * z);
    if (r < 0.008 || r > 0.55) continue;

    const rn = r / 0.16; // scaled Bohr unit
    const cosTheta = y / r;
    const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
    const phi = Math.atan2(z, x);

    let prob = 0;
    let phasePositive = true;

    if (orbitalType === '1s') {
      // |ψ_100|^2 ~ exp(-2*rn)
      prob = Math.exp(-1.55 * rn);
      phasePositive = true;
    } else if (orbitalType === '2p') {
      // Superposition highlighting 2p lobes along axes
      const psi = rn * Math.exp(-0.9 * rn) * cosTheta;
      prob = psi * psi * 1.4 + 0.12 * Math.exp(-1.5 * rn);
      phasePositive = y >= 0;
    } else if (orbitalType === '3d') {
      // d_{z^2} + d_{x^2-y^2} clover probability density
      const dz2 = 3 * cosTheta * cosTheta - 1;
      const dxy = sinTheta * sinTheta * Math.cos(2 * phi);
      const angular = 0.6 * dz2 * dz2 + 0.85 * dxy * dxy;
      prob = Math.pow(rn, 2.1) * Math.exp(-1.15 * rn) * angular * 0.45;
      phasePositive = dz2 + dxy >= 0;
    } else {
      // 5f multi-lobe octupolar orbital density
      const fTerm = cosTheta * (5 * cosTheta * cosTheta - 3) + sinTheta * sinTheta * sinTheta * Math.cos(3 * phi);
      prob = Math.pow(rn, 2.4) * Math.exp(-1.2 * rn) * (fTerm * fTerm) * 0.28;
      phasePositive = fTerm >= 0;
    }

    if (rand() < Math.min(1, prob)) {
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const coreGlow = Math.max(0, 1 - r / 0.48);
      if (phasePositive) {
        colors[i * 3] = 0.2 + 0.55 * coreGlow;
        colors[i * 3 + 1] = 0.72 + 0.25 * coreGlow;
        colors[i * 3 + 2] = 1.0;
      } else {
        colors[i * 3] = 0.85;
        colors[i * 3 + 1] = 0.38 + 0.4 * coreGlow;
        colors[i * 3 + 2] = 0.98;
      }

      sizes[i] = 0.65 + rand() * 0.9;
      i++;
    }
  }

  return { positions, colors, sizes };
}

function generateSpiralGalaxy(count: number, seed: number): Omit<WorkerResponse, 'id'> {
  const rand = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  const arms = 4;
  for (let i = 0; i < count; i++) {
    const u = rand();
    // 22% central barred bulge, 78% spiral disk + HII regions
    if (u < 0.22) {
      const r = Math.pow(rand(), 1.6) * 0.14;
      const theta = rand() * Math.PI * 2;
      const barStretch = 1.65;
      const bx = Math.cos(theta) * r * barStretch;
      const bz = Math.sin(theta) * r * 0.72;
      const rot = 0.42;
      positions[i * 3] = bx * Math.cos(rot) - bz * Math.sin(rot);
      positions[i * 3 + 1] = (rand() - 0.5) * 0.055 * (1 - r / 0.16);
      positions[i * 3 + 2] = bx * Math.sin(rot) + bz * Math.cos(rot);

      // Warm golden-white old bulge stars
      colors[i * 3] = 1.0;
      colors[i * 3 + 1] = 0.84 + rand() * 0.12;
      colors[i * 3 + 2] = 0.58 + rand() * 0.22;
      sizes[i] = 0.9 + rand() * 1.1;
    } else {
      const armIndex = i % arms;
      const r = 0.06 + Math.pow(rand(), 0.82) * 0.44;
      const baseAngle = (armIndex / arms) * Math.PI * 2;
      const twist = 4.9 * Math.log(1 + r * 4.2);
      const scatter = (rand() + rand() - 1) * (0.16 + r * 0.35);
      const angle = baseAngle + twist + scatter;

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = (rand() + rand() - 1) * 0.016 * (1.1 - r);
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const isHIIKnot = rand() < 0.075 && Math.abs(scatter) < 0.09;
      if (isHIIKnot) {
        // Pinkish-magenta H-alpha star-forming nebulae along spiral arms
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 0.35 + rand() * 0.2;
        colors[i * 3 + 2] = 0.68 + rand() * 0.25;
        sizes[i] = 1.45 + rand() * 0.9;
      } else {
        // Blue-white young OB stars in spiral arms blending with warm disk
        const blueMix = Math.max(0, 1 - Math.abs(scatter) * 2.5);
        colors[i * 3] = 0.55 + (1 - blueMix) * 0.42;
        colors[i * 3 + 1] = 0.75 + blueMix * 0.18;
        colors[i * 3 + 2] = 1.0;
        sizes[i] = 0.55 + rand() * 0.95;
      }
    }
  }

  return { positions, colors, sizes };
}

function generateCosmicWeb(count: number, seed: number): Omit<WorkerResponse, 'id'> {
  const rand = mulberry32(seed);
  const nodeCount = 58;
  const nodes: [number, number, number][] = [];

  for (let n = 0; n < nodeCount; n++) {
    // Distribute inside sphere of radius 0.48
    const u = rand();
    const cosT = rand() * 2 - 1;
    const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
    const phi = rand() * Math.PI * 2;
    const r = 0.08 + Math.cbrt(u) * 0.40;
    nodes.push([r * sinT * Math.cos(phi), r * cosT, r * sinT * Math.sin(phi)]);
  }

  // Connect nearby nodes to form filaments around empty cosmic voids
  const edges: [number, number][] = [];
  for (let a = 0; a < nodeCount; a++) {
    for (let b = a + 1; b < nodeCount; b++) {
      const dx = nodes[a][0] - nodes[b][0];
      const dy = nodes[a][1] - nodes[b][1];
      const dz = nodes[a][2] - nodes[b][2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 0.245) {
        edges.push([a, b]);
      }
    }
  }

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    if (edges.length > 0 && rand() < 0.82) {
      const edge = edges[Math.floor(rand() * edges.length)];
      const na = nodes[edge[0]];
      const nb = nodes[edge[1]];
      // Bias slightly toward supercluster nodes at ends
      const rawT = rand();
      const t = rawT < 0.5 ? 0.5 * Math.pow(rawT * 2, 0.72) : 1 - 0.5 * Math.pow((1 - rawT) * 2, 0.72);
      const jitter = 0.018 * (0.35 + Math.sin(t * Math.PI));

      positions[i * 3] = na[0] + (nb[0] - na[0]) * t + (rand() - 0.5) * jitter;
      positions[i * 3 + 1] = na[1] + (nb[1] - na[1]) * t + (rand() - 0.5) * jitter;
      positions[i * 3 + 2] = na[2] + (nb[2] - na[2]) * t + (rand() - 0.5) * jitter;

      const endGlow = Math.abs(t - 0.5) * 2;
      colors[i * 3] = 0.48 + endGlow * 0.5;
      colors[i * 3 + 1] = 0.62 + endGlow * 0.28;
      colors[i * 3 + 2] = 1.0;
      sizes[i] = 0.6 + endGlow * 1.1;
    } else {
      // Dense supercluster node halo
      const node = nodes[Math.floor(rand() * nodes.length)];
      const r = Math.pow(rand(), 1.8) * 0.032;
      const theta = rand() * Math.PI * 2;
      const cosP = rand() * 2 - 1;
      const sinP = Math.sqrt(Math.max(0, 1 - cosP * cosP));

      positions[i * 3] = node[0] + r * sinP * Math.cos(theta);
      positions[i * 3 + 1] = node[1] + r * cosP;
      positions[i * 3 + 2] = node[2] + r * sinP * Math.sin(theta);

      colors[i * 3] = 1.0;
      colors[i * 3 + 1] = 0.82 + rand() * 0.15;
      colors[i * 3 + 2] = 0.55 + rand() * 0.35;
      sizes[i] = 1.15 + rand() * 1.1;
    }
  }

  const extraLines = new Float32Array(edges.length * 6);
  for (let e = 0; e < edges.length; e++) {
    const na = nodes[edges[e][0]];
    const nb = nodes[edges[e][1]];
    extraLines[e * 6] = na[0];
    extraLines[e * 6 + 1] = na[1];
    extraLines[e * 6 + 2] = na[2];
    extraLines[e * 6 + 3] = nb[0];
    extraLines[e * 6 + 4] = nb[1];
    extraLines[e * 6 + 5] = nb[2];
  }

  return { positions, colors, sizes, extraLines };
}

function generateStarCluster(count: number, seed: number): Omit<WorkerResponse, 'id'> {
  const rand = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    // King-like centrally concentrated profile
    const r = Math.pow(rand(), 2.35) * 0.48;
    const cosT = rand() * 2 - 1;
    const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
    const phi = rand() * Math.PI * 2;

    positions[i * 3] = r * sinT * Math.cos(phi);
    positions[i * 3 + 1] = r * cosT;
    positions[i * 3 + 2] = r * sinT * Math.sin(phi);

    const isBlueStraggler = rand() < 0.14;
    if (isBlueStraggler) {
      colors[i * 3] = 0.58;
      colors[i * 3 + 1] = 0.82;
      colors[i * 3 + 2] = 1.0;
    } else {
      colors[i * 3] = 1.0;
      colors[i * 3 + 1] = 0.82 + rand() * 0.14;
      colors[i * 3 + 2] = 0.56 + rand() * 0.28;
    }
    sizes[i] = 0.65 + rand() * 1.15;
  }

  return { positions, colors, sizes };
}

self.onmessage = (ev: MessageEvent<WorkerRequest>) => {
  const { id, task, count, orbitalType = '1s', seed = 42 } = ev.data;
  let result: Omit<WorkerResponse, 'id'>;

  switch (task) {
    case 'orbital':
      result = generateOrbitalCloud(count, orbitalType, seed);
      break;
    case 'spiral-galaxy':
      result = generateSpiralGalaxy(count, seed);
      break;
    case 'cosmic-web':
      result = generateCosmicWeb(count, seed);
      break;
    case 'star-cluster':
    default:
      result = generateStarCluster(count, seed);
      break;
  }

  const transferables: Transferable[] = [
    result.positions.buffer,
    result.colors.buffer,
    result.sizes.buffer,
  ];
  if (result.extraLines) {
    transferables.push(result.extraLines.buffer);
  }

  const response: WorkerResponse = { id, ...result };
  (self as unknown as Worker).postMessage(response, transferables);
};
