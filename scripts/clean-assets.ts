/**
 * Removes the pink (magenta) fringe left on the art pack's edges and copies the
 * cleaned images into public/assets/game/.
 *
 *   npx tsx scripts/clean-assets.ts
 *
 * Input:  assets-incoming/individual/** and assets-incoming/animations_uniform/**
 * Output: public/assets/game/<group>/<kebab-name>.png  (tiles are skipped: they are top-down)
 */
import { PNG } from 'pngjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EDGE_RADIUS = 2;
const SOFT = 40; // pinkness above this, near an edge, gets removed
const HARD = 120; // pinkness above this is background anywhere

/** Pinkness: how far red and blue both rise above green. */
const pinkOf = (r: number, g: number, b: number) => Math.min(r, b) - g;

export function despill(src: PNG): PNG {
  const { width: w, height: h } = src;
  const out = new PNG({ width: w, height: h });
  src.data.copy(out.data);
  // Pass 1: strong magenta is background anywhere. Edges are found after this,
  // so a rim sitting next to an opaque magenta band still counts as an edge.
  for (let i = 0; i < out.data.length; i += 4)
    if (pinkOf(out.data[i], out.data[i + 1], out.data[i + 2]) > HARD) out.data[i + 3] = 0;
  const alpha = Uint8Array.from({ length: w * h }, (_, p) => out.data[p * 4 + 3]);
  const a = (x: number, y: number) => alpha[y * w + x];

  const nearEdge = (x: number, y: number) => {
    for (let dy = -EDGE_RADIUS; dy <= EDGE_RADIUS; dy++)
      for (let dx = -EDGE_RADIUS; dx <= EDGE_RADIUS; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) return true;
        if (a(nx, ny) < 16) return true;
      }
    return false;
  };

  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (out.data[i + 3] === 0) continue;
      const r = src.data[i];
      const g = src.data[i + 1];
      const b = src.data[i + 2];
      const m = pinkOf(r, g, b);
      if (m > SOFT && nearEdge(x, y)) {
        out.data[i] = Math.max(0, r - m);
        out.data[i + 2] = Math.max(0, b - m);
        out.data[i + 3] = Math.round(src.data[i + 3] * Math.max(0, 1 - (m - SOFT) / 80));
      }
    }
  return out;
}

const kebab = (s: string) => s.toLowerCase().replace(/[_\s]+/g, '-');

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.toLowerCase().endsWith('.png') ? [p] : [];
  });
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const inRoot = path.join(root, 'assets-incoming');
  const outRoot = path.join(root, 'public', 'assets', 'game');
  let n = 0;
  for (const top of ['individual', 'animations_uniform']) {
    const base = path.join(inRoot, top);
    for (const file of walk(base)) {
      const rel = path.relative(base, file).split(path.sep);
      if (rel[0] === 'tiles') continue;
      const group = top === 'animations_uniform' ? `anim/${kebab(rel[0])}` : kebab(rel[0]);
      const dest = path.join(outRoot, group, kebab(rel[rel.length - 1]));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, PNG.sync.write(despill(PNG.sync.read(fs.readFileSync(file)))));
      n++;
    }
  }
  console.log(`cleaned ${n} images into ${path.relative(root, outRoot)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
