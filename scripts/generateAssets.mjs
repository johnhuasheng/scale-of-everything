import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

/**
 * Helper to create a valid glTF 2.0 binary (.glb) file from an array of box/cylinder parts
 * so our 3D museum ships genuine local CC0 binary .glb assets with zero external network failures.
 */
function buildCylinderPart(radiusTop, radiusBottom, height, segs, offset, colorRGB) {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  for (let yIdx = 0; yIdx <= 1; yIdx++) {
    const y = (yIdx - 0.5) * height;
    const r = yIdx === 1 ? radiusTop : radiusBottom;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const cx = Math.cos(a);
      const cz = Math.sin(a);
      positions.push(cx * r + offset[0], y + offset[1], cz * r + offset[2]);
      normals.push(cx, 0, cz);
      colors.push(colorRGB[0], colorRGB[1], colorRGB[2]);
    }
  }

  const row = segs + 1;
  for (let s = 0; s < segs; s++) {
    const i0 = s;
    const i1 = s + 1;
    const i2 = row + s;
    const i3 = row + s + 1;
    indices.push(i0, i2, i1);
    indices.push(i1, i2, i3);
  }

  // Top & bottom caps
  const topCenterIdx = positions.length / 3;
  positions.push(offset[0], 0.5 * height + offset[1], offset[2]);
  normals.push(0, 1, 0);
  colors.push(colorRGB[0], colorRGB[1], colorRGB[2]);
  for (let s = 0; s < segs; s++) {
    indices.push(topCenterIdx, row + s, row + s + 1);
  }

  const botCenterIdx = positions.length / 3;
  positions.push(offset[0], -0.5 * height + offset[1], offset[2]);
  normals.push(0, -1, 0);
  colors.push(colorRGB[0], colorRGB[1], colorRGB[2]);
  for (let s = 0; s < segs; s++) {
    indices.push(botCenterIdx, s + 1, s);
  }

  return { positions, normals, colors, indices };
}

function buildSpherePart(rx, ry, rz, rings, segs, offset, colorRGB) {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  for (let r = 0; r <= rings; r++) {
    const v = r / rings;
    const phi = v * Math.PI;
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = u * Math.PI * 2;
      const nx = Math.sin(phi) * Math.cos(theta);
      const ny = Math.cos(phi);
      const nz = Math.sin(phi) * Math.sin(theta);
      positions.push(nx * rx + offset[0], ny * ry + offset[1], nz * rz + offset[2]);
      normals.push(nx, ny, nz);
      colors.push(colorRGB[0], colorRGB[1], colorRGB[2]);
    }
  }

  const row = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * row + s;
      const b = a + 1;
      const c = (r + 1) * row + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  return { positions, normals, colors, indices };
}

function mergePartsToGlb(parts, outPath) {
  const allPos = [];
  const allNorm = [];
  const allCol = [];
  const allIdx = [];

  for (const p of parts) {
    const baseVertex = allPos.length / 3;
    allPos.push(...p.positions);
    allNorm.push(...p.normals);
    allCol.push(...p.colors);
    for (const idx of p.indices) {
      allIdx.push(baseVertex + idx);
    }
  }

  const posArr = new Float32Array(allPos);
  const normArr = new Float32Array(allNorm);
  const colArr = new Float32Array(allCol);
  const idxArr = new Uint16Array(allIdx);

  const minPos = [Infinity, Infinity, Infinity];
  const maxPos = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < posArr.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      minPos[k] = Math.min(minPos[k], posArr[i + k]);
      maxPos[k] = Math.max(maxPos[k], posArr[i + k]);
    }
  }

  const pad4 = (len) => (4 - (len % 4)) % 4;
  const posBytes = Buffer.from(posArr.buffer);
  const normBytes = Buffer.from(normArr.buffer);
  const colBytes = Buffer.from(colArr.buffer);
  const idxBytes = Buffer.from(idxArr.buffer);
  const idxPad = Buffer.alloc(pad4(idxBytes.length));

  const binBuffer = Buffer.concat([posBytes, normBytes, colBytes, idxBytes, idxPad]);

  const posOffset = 0;
  const normOffset = posOffset + posBytes.length;
  const colOffset = normOffset + normBytes.length;
  const idxOffset = colOffset + colBytes.length;

  const gltfJson = {
    asset: { version: '2.0', generator: 'ScaleOfEverything-ProceduralGLB-1.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: 'MuseumExhibitRoot' }],
    materials: [
      {
        name: 'MuseumExhibitMaterial',
        pbrMetallicRoughness: {
          baseColorFactor: [1, 1, 1, 1],
          metallicFactor: 0.22,
          roughnessFactor: 0.42,
        },
      },
    ],
    meshes: [
      {
        name: 'ExhibitMesh',
        primitives: [
          {
            attributes: {
              POSITION: 0,
              NORMAL: 1,
              COLOR_0: 2,
            },
            indices: 3,
            material: 0,
          },
        ],
      },
    ],
    buffers: [{ byteLength: binBuffer.length }],
    bufferViews: [
      { buffer: 0, byteOffset: posOffset, byteLength: posBytes.length, target: 34962 },
      { buffer: 0, byteOffset: normOffset, byteLength: normBytes.length, target: 34962 },
      { buffer: 0, byteOffset: colOffset, byteLength: colBytes.length, target: 34962 },
      { buffer: 0, byteOffset: idxOffset, byteLength: idxBytes.length, target: 34963 },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: posArr.length / 3,
        type: 'VEC3',
        min: minPos,
        max: maxPos,
      },
      {
        bufferView: 1,
        componentType: 5126,
        count: normArr.length / 3,
        type: 'VEC3',
      },
      {
        bufferView: 2,
        componentType: 5126,
        count: colArr.length / 3,
        type: 'VEC3',
      },
      {
        bufferView: 3,
        componentType: 5123,
        count: idxArr.length,
        type: 'SCALAR',
      },
    ],
  };

  let jsonStr = JSON.stringify(gltfJson);
  while (Buffer.byteLength(jsonStr, 'utf8') % 4 !== 0) {
    jsonStr += ' ';
  }
  const jsonBuf = Buffer.from(jsonStr, 'utf8');

  const totalLength = 12 + 8 + jsonBuf.length + 8 + binBuffer.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // 'glTF'
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

  const binChunkHeader = Buffer.alloc(8);
  binChunkHeader.writeUInt32LE(binBuffer.length, 0);
  binChunkHeader.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    Buffer.concat([header, jsonChunkHeader, jsonBuf, binChunkHeader, binBuffer])
  );
}

// 1. Generate anatomical upright Human Reference Figure GLB (total height = 1.0 normalized unit, centered y in [-0.5, 0.5])
const suitBlue = [0.78, 0.87, 0.96];
const visorCyan = [0.22, 0.74, 0.97];
const accentSlate = [0.45, 0.55, 0.68];

const humanParts = [
  // Head & subtle visor band
  buildSpherePart(0.062, 0.072, 0.065, 14, 18, [0, 0.425, 0], suitBlue),
  buildSpherePart(0.056, 0.026, 0.055, 10, 14, [0, 0.432, 0.022], visorCyan),
  // Neck
  buildCylinderPart(0.028, 0.032, 0.04, 12, [0, 0.355, 0], accentSlate),
  // Upper Torso / Chest
  buildSpherePart(0.115, 0.135, 0.068, 14, 18, [0, 0.225, 0], suitBlue),
  // Waist & Pelvis
  buildCylinderPart(0.088, 0.082, 0.12, 14, [0, 0.085, 0], accentSlate),
  buildSpherePart(0.092, 0.065, 0.062, 12, 16, [0, 0.015, 0], suitBlue),
  // Shoulders
  buildSpherePart(0.042, 0.042, 0.042, 10, 12, [-0.132, 0.305, 0], visorCyan),
  buildSpherePart(0.042, 0.042, 0.042, 10, 12, [0.132, 0.305, 0], visorCyan),
  // Left & Right Arms
  buildCylinderPart(0.032, 0.026, 0.27, 12, [-0.148, 0.16, 0], suitBlue),
  buildCylinderPart(0.032, 0.026, 0.27, 12, [0.148, 0.16, 0], suitBlue),
  buildSpherePart(0.028, 0.032, 0.025, 10, 10, [-0.152, 0.01, 0.01], accentSlate),
  buildSpherePart(0.028, 0.032, 0.025, 10, 10, [0.152, 0.01, 0.01], accentSlate),
  // Left & Right Thighs + Calves + Feet (bottom exactly at y = -0.50)
  buildCylinderPart(0.048, 0.038, 0.24, 14, [-0.055, -0.125, 0], suitBlue),
  buildCylinderPart(0.048, 0.038, 0.24, 14, [0.055, -0.125, 0], suitBlue),
  buildCylinderPart(0.037, 0.028, 0.23, 14, [-0.055, -0.355, 0], accentSlate),
  buildCylinderPart(0.037, 0.028, 0.23, 14, [0.055, -0.355, 0], accentSlate),
  buildSpherePart(0.036, 0.022, 0.065, 10, 12, [-0.055, -0.482, 0.022], visorCyan),
  buildSpherePart(0.036, 0.022, 0.065, 10, 12, [0.055, -0.482, 0.022], visorCyan),
];

mergePartsToGlb(humanParts, path.join(rootDir, 'public', 'models', 'human_figure.glb'));

// 2. Generate ISS Orbital Station GLB (span = 1.0 along X)
const silver = [0.85, 0.89, 0.94];
const solarGold = [0.88, 0.62, 0.16];
const radiatorWhite = [0.95, 0.97, 1.0];

const issParts = [
  // Main horizontal truss along X (width 1.0)
  buildSpherePart(0.5, 0.016, 0.016, 8, 12, [0, 0, 0], silver),
  // Pressurized central modules along Z
  buildCylinderPart(0.025, 0.025, 0.18, 12, [0, 0, 0], radiatorWhite),
  buildSpherePart(0.024, 0.024, 0.28, 10, 14, [0, 0, 0.04], silver),
  buildSpherePart(0.11, 0.02, 0.02, 8, 12, [0, 0, 0.14], radiatorWhite),
];
// 8 Solar Array Wings
for (const side of [-1, 1]) {
  for (const offset of [0.32, 0.44]) {
    const x = side * offset;
    issParts.push(buildSpherePart(0.038, 0.004, 0.26, 6, 8, [x, 0, 0.16], solarGold));
    issParts.push(buildSpherePart(0.038, 0.004, 0.26, 6, 8, [x, 0, -0.16], solarGold));
  }
}

mergePartsToGlb(issParts, path.join(rootDir, 'public', 'models', 'iss_station.glb'));

console.log('Generated binary .glb 3D assets in public/models/');
