import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const result = await build({
  entryPoints: [path.join(rootDir, 'src/data/scienceDatabase.ts')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'neutral',
});

const code = result.outputFiles[0].text;
const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const mod = await import(dataUrl);

const payload = {
  project: '尺度之旅 — Scale of Everything',
  version: '1.0.0',
  generatedAt: new Date().toISOString().slice(0, 10),
  scaleCoverageMeters: {
    min: '1.616255e-35 m (Planck Length)',
    max: '8.80e26 m (Observable Universe Comoving Diameter)',
    ordersOfMagnitude: 62,
  },
  totalExhibits: mod.ALL_ENTITIES.length,
  exhibits: mod.ALL_ENTITIES,
};

const outPath = path.join(rootDir, 'public', 'data', 'science-database.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
console.log(`Exported ${mod.ALL_ENTITIES.length} exhibits to public/data/science-database.json`);
